import OpenAI from "openai";

// Lazy initialization of OpenAI client to ensure environment variables are loaded
let openai = null;

function getOpenAIClient() {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OpenAI API key is not configured. Please set OPENAI_API_KEY in your .env.local file.');
    }
    openai = new OpenAI({
      apiKey: apiKey,
    });
  }
  return openai;
}

export async function generateSummary(tickets) {
  const client = getOpenAIClient();

  const text = tickets.map(
    (t, i) => `${i + 1}. ${t.title} (${t.priority}) - ${t.status}`
  ).join("\n");

  const completion = await client.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [
      { role: "system", content: "You summarize daily task updates briefly." },
      { role: "user", content: `Summarize these tasks:\n${text}` },
    ],
  });

  return completion.choices[0].message.content;
}

// Simple in-memory rate limiting
const rateLimitMap = new Map()
const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10 // 10 requests per minute per IP

function checkRateLimit(ip) {
  const now = Date.now()
  const userRequests = rateLimitMap.get(ip) || []
  
  // Remove old requests outside the window
  const recentRequests = userRequests.filter(timestamp => now - timestamp < RATE_LIMIT_WINDOW)
  
  if (recentRequests.length >= MAX_REQUESTS_PER_WINDOW) {
    return false
  }
  
  // Add current request
  recentRequests.push(now)
  rateLimitMap.set(ip, recentRequests)
  
  return true
}

// Sanitize input to prevent prompt injection
export function sanitizeInput(text) {
  if (!text || typeof text !== 'string') {
    return ''
  }
  
  // Limit length
  const maxLength = 1000
  let sanitized = text.trim().substring(0, maxLength)
  
  // Remove potentially dangerous patterns
  sanitized = sanitized.replace(/ignore\s+(previous|above|all)\s+(instructions?|prompts?)/gi, '')
  sanitized = sanitized.replace(/system\s*:/gi, '')
  sanitized = sanitized.replace(/assistant\s*:/gi, '')
  
  // Escape special characters that could break JSON
  sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '') // Remove control characters
  
  return sanitized
}

// Better JSON parsing with nested object support
function parseJSONResponse(response) {
  try {
    // Try direct parse first
    return JSON.parse(response)
  } catch (e) {
    // Try to find JSON object in the response
    let depth = 0
    let start = -1
    let end = -1
    
    for (let i = 0; i < response.length; i++) {
      if (response[i] === '{') {
        if (start === -1) start = i
        depth++
      } else if (response[i] === '}') {
        depth--
        if (depth === 0 && start !== -1) {
          end = i
          break
        }
      }
    }
    
    if (start !== -1 && end !== -1) {
      try {
        return JSON.parse(response.substring(start, end + 1))
      } catch (e2) {
        throw new Error('Failed to parse JSON')
      }
    }
    
    throw new Error('No valid JSON found')
  }
}

// Get AI suggestion for ticket title and priority
export async function getAISuggestion(text, clientIP = 'unknown') {
  // Rate limiting
  if (!checkRateLimit(clientIP)) {
    throw new Error('Too many requests. Please try again later.')
  }

  // Validate and sanitize input
  if (!text || typeof text !== 'string') {
    throw new Error('Text is required and must be a string')
  }

  const sanitizedText = sanitizeInput(text)
  
  if (!sanitizedText || sanitizedText.length < 3) {
    throw new Error('Text must be at least 3 characters long')
  }

  // Get OpenAI client (will throw if API key is not configured)
  const client = getOpenAIClient();

  try {
    const prompt = `Analyze this task description and respond with ONLY a JSON object in this exact format:
{
  "title": "A refined, concise task title (max 60 characters)",
  "priority": "High" or "Medium" or "Low" or "None",
  "reasoning": "Brief explanation for the priority suggestion (1 sentence)"
}

Task description: ${sanitizedText}

Respond with ONLY the JSON object, no additional text.`

    const completion = await client.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 150,
    })

    const response = completion.choices[0].message.content.trim()
    
    // Try to parse JSON response
    let suggestion
    try {
      suggestion = parseJSONResponse(response)
      
      // Validate suggestion structure
      if (!suggestion || typeof suggestion !== 'object') {
        throw new Error('Invalid suggestion format')
      }
      
      // Ensure required fields exist with defaults
      suggestion = {
        title: (suggestion.title || sanitizedText.substring(0, 60)).trim(),
        priority: suggestion.priority || 'None',
        reasoning: suggestion.reasoning || 'Priority determined based on task description.'
      }
      
      // Validate priority value
      const validPriorities = ['High', 'Medium', 'Low', 'None']
      if (!validPriorities.includes(suggestion.priority)) {
        suggestion.priority = 'None'
      }
      
      // Limit title length
      if (suggestion.title.length > 60) {
        suggestion.title = suggestion.title.substring(0, 60).trim()
      }
      
    } catch (parseError) {
      // Fallback: extract priority and title from text
      const priorityMatch = response.match(/priority[:\s]+(high|medium|low|none)/i)
      const priority = priorityMatch ? priorityMatch[1].toLowerCase() : "none"
      
      suggestion = {
        title: sanitizedText.substring(0, 60).trim(),
        priority: priority.charAt(0).toUpperCase() + priority.slice(1),
        reasoning: "Unable to parse AI response, using fallback priority detection.",
      }
    }

    return suggestion
  } catch (error) {
    console.error("OpenAI API Error:", error)
    console.error("Error type:", error.constructor.name)
    console.error("Error response:", error.response)
    
    // Extract error message
    const errorMessage = error.message || ''
    const errorStatus = error.response?.status || error.status
    
    // Provide more specific error messages
    if (errorStatus === 401) {
      throw new Error('OpenAI API authentication failed. Please check your API key is valid.')
    } else if (errorStatus === 429) {
      // Check if it's a quota issue or rate limit issue
      if (errorMessage.includes('quota') || errorMessage.includes('billing') || errorMessage.includes('plan')) {
        throw new Error('OpenAI API quota exceeded. Please check your OpenAI account billing and plan details. You may need to add credits to your account.')
      } else {
        throw new Error('OpenAI API rate limit exceeded. Please try again in a few moments.')
      }
    } else if (errorStatus === 500 || errorStatus === 502 || errorStatus === 503) {
      throw new Error('OpenAI API server error. Please try again later.')
    } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      throw new Error('Unable to connect to OpenAI API. Please check your internet connection.')
    }
    
    throw new Error("Failed to get AI suggestion: " + errorMessage)
  }
}
