import { NextResponse } from 'next/server'
import { getAISuggestion } from '../../../lib/ai'

// POST /api/ai - Get AI suggestion for ticket
export async function POST(request) {
  try {
    const body = await request.json()
    const { text } = body

    // Validate input
    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Text is required and must be a string' },
        { status: 400 }
      )
    }

    // Get client IP for rate limiting
    const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0] || 
                     request.headers.get('x-real-ip') || 
                     'unknown'

    const suggestion = await getAISuggestion(text, clientIP)

    return NextResponse.json({ suggestion })
  } catch (error) {
    console.error('AI API Error:', error)
    console.error('Error stack:', error.stack)
    console.error('Error message:', error.message)
    
    // Handle rate limiting
    if (error.message.includes('Too many requests')) {
      return NextResponse.json(
        { 
          error: 'Too many requests. Please try again later.',
          retryAfter: 60
        },
        { status: 429 }
      )
    }

    // Handle missing API key
    if (error.message.includes('API key') || error.message.includes('not configured')) {
      return NextResponse.json(
        { 
          error: 'OpenAI API key is not configured',
          message: 'Please set OPENAI_API_KEY in your environment variables.'
        },
        { status: 500 }
      )
    }

    // Handle quota exceeded error specifically
    if (error.message.includes('quota') || error.message.includes('billing') || error.message.includes('plan')) {
      return NextResponse.json(
        { 
          error: 'OpenAI API quota exceeded',
          message: 'You have exceeded your OpenAI API quota. Please check your OpenAI account billing and plan details. You may need to add credits to your account.',
          details: process.env.NODE_ENV === 'development' ? error.message : undefined
        },
        { status: 429 }
      )
    }

    // Handle rate limiting
    if (error.message.includes('rate limit')) {
      return NextResponse.json(
        { 
          error: 'Rate limit exceeded',
          message: 'Too many requests. Please try again in a few moments.',
          retryAfter: 60
        },
        { status: 429 }
      )
    }

    // Don't expose internal error details in production, but log them
    const errorMessage = error.message || 'Unknown error'
    const isOpenAIError = errorMessage.includes('OpenAI') || errorMessage.includes('API') || errorMessage.includes('401') || errorMessage.includes('429')
    
    return NextResponse.json(
      { 
        error: 'Failed to get AI suggestion',
        message: isOpenAIError 
          ? 'AI service error. Please check your API key and account status.' 
          : `An error occurred: ${errorMessage}`,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    )
  }
}

