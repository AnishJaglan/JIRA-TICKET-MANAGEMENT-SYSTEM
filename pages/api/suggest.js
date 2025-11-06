import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Simple in-memory rate limiting (for production, use Redis or similar)
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10; // 10 requests per minute per IP

function checkRateLimit(ip) {
  const now = Date.now();
  const userRequests = rateLimitMap.get(ip) || [];
  
  // Remove old requests outside the window
  const recentRequests = userRequests.filter(timestamp => now - timestamp < RATE_LIMIT_WINDOW);
  
  if (recentRequests.length >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  
  // Add current request
  recentRequests.push(now);
  rateLimitMap.set(ip, recentRequests);
  
  return true;
}

// Sanitize input to prevent prompt injection
function sanitizeInput(text) {
  if (!text || typeof text !== 'string') {
    return '';
  }
  
  // Limit length
  const maxLength = 1000;
  let sanitized = text.trim().substring(0, maxLength);
  
  // Remove potentially dangerous patterns
  // Remove any attempt to inject system prompts
  sanitized = sanitized.replace(/ignore\s+(previous|above|all)\s+(instructions?|prompts?)/gi, '');
  sanitized = sanitized.replace(/system\s*:/gi, '');
  sanitized = sanitized.replace(/assistant\s*:/gi, '');
  
  // Escape special characters that could break JSON
  sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, ''); // Remove control characters
  
  return sanitized;
}

// Better JSON parsing with nested object support
function parseJSONResponse(response) {
  try {
    // Try direct parse first
    return JSON.parse(response);
  } catch (e) {
    // Try to find JSON object in the response
    // Match balanced braces for nested objects
    let depth = 0;
    let start = -1;
    let end = -1;
    
    for (let i = 0; i < response.length; i++) {
      if (response[i] === '{') {
        if (start === -1) start = i;
        depth++;
      } else if (response[i] === '}') {
        depth--;
        if (depth === 0 && start !== -1) {
          end = i;
          break;
        }
      }
    }
    
    if (start !== -1 && end !== -1) {
      try {
        return JSON.parse(response.substring(start, end + 1));
      } catch (e2) {
        // Fallback parsing
        throw new Error('Failed to parse JSON');
      }
    }
    
    throw new Error('No valid JSON found');
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Rate limiting
  const clientIP = req.headers['x-forwarded-for']?.split(',')[0] || 
                   req.headers['x-real-ip'] || 
                   req.socket.remoteAddress || 
                   'unknown';
  
  if (!checkRateLimit(clientIP)) {
    return res.status(429).json({ 
      error: "Too many requests. Please try again later.",
      retryAfter: 60
    });
  }

  const { text } = req.body;

  // Validate and sanitize input
  if (!text || typeof text !== 'string') {
    return res.status(400).json({ error: "Text is required and must be a string" });
  }

  const sanitizedText = sanitizeInput(text);
  
  if (!sanitizedText || sanitizedText.length < 3) {
    return res.status(400).json({ error: "Text must be at least 3 characters long" });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({ error: "OpenAI API key is not configured" });
  }

  try {
    // Use sanitized text in prompt
    const prompt = `Analyze this task description and respond with ONLY a JSON object in this exact format:
{
  "title": "A refined, concise task title (max 60 characters)",
  "priority": "High" or "Medium" or "Low" or "None",
  "reasoning": "Brief explanation for the priority suggestion (1 sentence)"
}

Task description: ${sanitizedText}

Respond with ONLY the JSON object, no additional text.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 150,
    });

    const response = completion.choices[0].message.content.trim();
    
    // Try to parse JSON response with improved parser
    let suggestion;
    try {
      suggestion = parseJSONResponse(response);
      
      // Validate suggestion structure
      if (!suggestion || typeof suggestion !== 'object') {
        throw new Error('Invalid suggestion format');
      }
      
      // Ensure required fields exist with defaults
      suggestion = {
        title: (suggestion.title || sanitizedText.substring(0, 60)).trim(),
        priority: suggestion.priority || 'None',
        reasoning: suggestion.reasoning || 'Priority determined based on task description.'
      };
      
      // Validate priority value
      const validPriorities = ['High', 'Medium', 'Low', 'None'];
      if (!validPriorities.includes(suggestion.priority)) {
        suggestion.priority = 'None';
      }
      
      // Limit title length
      if (suggestion.title.length > 60) {
        suggestion.title = suggestion.title.substring(0, 60).trim();
      }
      
    } catch (parseError) {
      // Fallback: extract priority and title from text
      const priorityMatch = response.match(/priority[:\s]+(high|medium|low|none)/i);
      const priority = priorityMatch ? priorityMatch[1].toLowerCase() : "none";
      
      suggestion = {
        title: sanitizedText.substring(0, 60).trim(),
        priority: priority.charAt(0).toUpperCase() + priority.slice(1),
        reasoning: "Unable to parse AI response, using fallback priority detection.",
      };
    }

    res.status(200).json({ suggestion });
  } catch (error) {
    console.error("OpenAI API Error:", error);
    
    // Don't expose internal error details
    const errorMessage = error.message || 'Unknown error';
    const isOpenAIError = errorMessage.includes('OpenAI') || errorMessage.includes('API');
    
    res.status(500).json({ 
      error: "Failed to get AI suggestion",
      message: isOpenAIError ? "AI service temporarily unavailable. Please try again later." : "An error occurred. Please try again."
    });
  }
}

