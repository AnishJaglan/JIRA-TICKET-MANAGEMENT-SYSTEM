import { sendEmail } from "@/lib/email";
import { generateSummary } from "@/lib/ai";
import { NextResponse } from 'next/server'

// Fallback summary generation without AI
function generateFallbackSummary(pendingTickets) {
  if (pendingTickets.length === 0) {
    return "You have no pending tasks. Great job! 🎉";
  }

  const highPriority = pendingTickets.filter(t => t.priority === "High" || t.ticketColor === "lightpink");
  const mediumPriority = pendingTickets.filter(t => t.priority === "Medium" || t.ticketColor === "lightblue");
  const lowPriority = pendingTickets.filter(t => t.priority === "Low" || t.ticketColor === "lightgreen");

  let summary = `You have ${pendingTickets.length} pending task${pendingTickets.length !== 1 ? 's' : ''}:\n\n`;
  
  if (highPriority.length > 0) {
    summary += `HIGH PRIORITY (${highPriority.length}):\n`;
    highPriority.forEach((t, i) => {
      summary += `  ${i + 1}. ${t.ticketTask || t.title || 'Untitled Task'}\n`;
    });
    summary += '\n';
  }
  
  if (mediumPriority.length > 0) {
    summary += `MEDIUM PRIORITY (${mediumPriority.length}):\n`;
    mediumPriority.forEach((t, i) => {
      summary += `  ${i + 1}. ${t.ticketTask || t.title || 'Untitled Task'}\n`;
    });
    summary += '\n';
  }
  
  if (lowPriority.length > 0) {
    summary += `LOW PRIORITY (${lowPriority.length}):\n`;
    lowPriority.forEach((t, i) => {
      summary += `  ${i + 1}. ${t.ticketTask || t.title || 'Untitled Task'}\n`;
    });
  }

  return summary;
}

export async function GET(request) {
  try {
    // Get email from query parameter or environment variable, fallback to default
    const { searchParams } = new URL(request.url);
    const emailAddress = searchParams.get('email') || process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER || "anishjaglan9@gmail.com";
    
    // Since tickets are stored in localStorage (client-side), we need to get them from the request body
    // For GET requests, we'll accept tickets as a query parameter (base64 encoded JSON) or fetch from API
    // For now, let's try to get tickets from the tickets API endpoint if it's available
    let allTickets = [];
    
    try {
      // Try to fetch tickets from the internal API
      const baseUrl = request.headers.get('host') 
        ? `${request.headers.get('x-forwarded-proto') || 'http'}://${request.headers.get('host')}`
        : 'http://localhost:3000';
      
      const ticketsResponse = await fetch(`${baseUrl}/api/tickets`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (ticketsResponse.ok) {
        const ticketsData = await ticketsResponse.json();
        allTickets = ticketsData.tickets || [];
      }
    } catch (apiError) {
      console.warn('Could not fetch tickets from API, tickets might need to be passed manually:', apiError.message);
    }
    
    // Filter pending tickets - note: tickets might not have status field, so we'll use all tickets
    // Since tickets are client-side only, if we can't get them from API, return helpful error
    if (allTickets.length === 0) {
      return NextResponse.json(
        { 
          error: 'No tickets found',
          message: 'Tickets are stored in your browser. Please use the POST method with tickets in the request body, or ensure the /api/tickets endpoint is accessible.',
          hint: 'Try calling this endpoint from the browser where tickets are stored, or sync tickets to server-side storage first.'
        },
        { status: 404 }
      );
    }
    
    const pending = allTickets.filter(t => !t.status || t.status === "Pending" || t.status === "pending");

    let summary;
    let usedAI = false;

    // Try to generate AI summary, fallback to manual summary if AI is unavailable
    try {
      summary = await generateSummary(pending);
      usedAI = true;
    } catch (error) {
      console.warn('AI summary generation failed, using fallback:', error.message);
      summary = generateFallbackSummary(pending);
      usedAI = false;
    }

    const html = `
      <h2>Good Morning, Anish ☀️</h2>
      <p>Here's your task summary for today:</p>
      <pre>${summary}</pre>
      ${!usedAI ? '<p><em>Note: AI summary unavailable. Showing basic task list.</em></p>' : ''}
      <p>Let's stay productive! 💪</p>
    `;

    await sendEmail(emailAddress, "Daily Ticket Summary", html);

    return NextResponse.json({ 
      message: "Email sent successfully!",
      aiUsed: usedAI,
      taskCount: pending.length,
      totalTickets: allTickets.length,
      emailSentTo: emailAddress
    });
  } catch (error) {
    console.error('Error sending summary email:', error);
    
    // Check if it's an email configuration error
    if (error.message?.includes('EMAIL') || error.message?.includes('auth')) {
      return NextResponse.json(
        { 
          error: 'Email configuration error',
          message: 'Please check your EMAIL_USER and EMAIL_PASS environment variables.'
        },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to send summary email',
        message: error.message || 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// POST method to accept tickets directly from client
export async function POST(request) {
  try {
    const body = await request.json();
    const { tickets: ticketsFromBody, email } = body;
    
    const emailAddress = email || process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER || "anishjaglan9@gmail.com";
    
    if (!ticketsFromBody || !Array.isArray(ticketsFromBody)) {
      return NextResponse.json(
        { error: 'Invalid request', message: 'Please provide an array of tickets in the request body' },
        { status: 400 }
      );
    }
    
    const allTickets = ticketsFromBody;
    const pending = allTickets.filter(t => !t.status || t.status === "Pending" || t.status === "pending");

    let summary;
    let usedAI = false;

    // Try to generate AI summary, fallback to manual summary if AI is unavailable
    try {
      summary = await generateSummary(pending);
      usedAI = true;
    } catch (error) {
      console.warn('AI summary generation failed, using fallback:', error.message);
      summary = generateFallbackSummary(pending);
      usedAI = false;
    }

    const html = `
      <h2>Good Morning, Anish ☀️</h2>
      <p>Here's your task summary for today:</p>
      <pre>${summary}</pre>
      ${!usedAI ? '<p><em>Note: AI summary unavailable. Showing basic task list.</em></p>' : ''}
      <p>Let's stay productive! 💪</p>
    `;

    await sendEmail(emailAddress, "Daily Ticket Summary", html);

    return NextResponse.json({ 
      message: "Email sent successfully!",
      aiUsed: usedAI,
      taskCount: pending.length,
      totalTickets: allTickets.length,
      emailSentTo: emailAddress
    });
  } catch (error) {
    console.error('Error sending summary email:', error);
    
    if (error.message?.includes('EMAIL') || error.message?.includes('auth')) {
      return NextResponse.json(
        { 
          error: 'Email configuration error',
          message: 'Please check your EMAIL_USER and EMAIL_PASS environment variables.'
        },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to send summary email',
        message: error.message || 'Unknown error'
      },
      { status: 500 }
    );
  }
}


