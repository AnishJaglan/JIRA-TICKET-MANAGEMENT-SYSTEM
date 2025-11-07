import { sendEmail } from "@/lib/email";
import { NextResponse } from 'next/server'

export async function GET(request) {
  try {
    // Get email from query parameter or environment variable
    const { searchParams } = new URL(request.url);
    const emailAddress = searchParams.get('email') || process.env.EMAIL_RECIPIENT || process.env.EMAIL_USER || "anishjaglan9@gmail.com";
    
    // Since tickets are stored in localStorage (client-side), we need to get them from the request
    // For GET requests, we'll try to fetch from tickets API, but this won't work for localStorage-based tickets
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
      console.warn('Could not fetch tickets from API:', apiError.message);
    }
    
    if (allTickets.length === 0) {
      return NextResponse.json(
        { 
          error: 'No tickets found',
          message: 'Tickets are stored in your browser. Please use the POST method with tickets in the request body.',
          hint: 'Use POST /api/reminder with tickets array in the request body'
        },
        { status: 404 }
      );
    }
    
    const now = new Date();
    const upcoming = allTickets.filter(t => {
      if (!t.deadline) return false;
      const due = new Date(t.deadline);
      if (isNaN(due.getTime())) return false; // Invalid date
      const diff = (due - now) / (1000 * 60); // minutes
      // Send reminder if due within 1 hour (60 minutes) and not overdue
      return diff <= 60 && diff > 0;
    });

    for (const t of upcoming) {
      const taskTitle = t.ticketTask || t.title || 'Untitled Task';
      const priority = t.ticketColor === 'lightpink' ? 'High' : 
                      t.ticketColor === 'lightblue' ? 'Medium' : 
                      t.ticketColor === 'lightgreen' ? 'Low' : 
                      t.priority || 'None';
      
      await sendEmail(
        emailAddress,
        `Reminder: ${taskTitle} due soon`,
        `<p>Hey Anish Jaglan, your task <b>${taskTitle}</b> (priority: ${priority}) is due in less than 1 hour! ⚠️</p>
         <p>Due date: ${new Date(t.deadline).toLocaleString()}</p>`
      );
    }

    return NextResponse.json({ 
      message: `${upcoming.length} reminders sent.`,
      remindersSent: upcoming.length,
      emailSentTo: emailAddress
    });
  } catch (error) {
    console.error('Error sending reminder emails:', error);
    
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
        error: 'Failed to send reminder emails',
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
    const now = new Date();
    
    // Filter tickets due within 1 hour
    const upcoming = allTickets.filter(t => {
      if (!t.deadline) return false;
      const due = new Date(t.deadline);
      if (isNaN(due.getTime())) return false; // Invalid date
      const diff = (due - now) / (1000 * 60); // minutes
      // Send reminder if due within 1 hour (60 minutes) and not overdue
      return diff <= 60 && diff > 0;
    });

    // Track which tickets already got reminders (to avoid duplicates)
    const sentReminders = [];
    
    for (const t of upcoming) {
      const taskTitle = t.ticketTask || t.title || 'Untitled Task';
      const priority = t.ticketColor === 'lightpink' ? 'High' : 
                      t.ticketColor === 'lightblue' ? 'Medium' : 
                      t.ticketColor === 'lightgreen' ? 'Low' : 
                      t.priority || 'None';
      
      try {
        await sendEmail(
          emailAddress,
          `Reminder: ${taskTitle} due soon`,
          `<p>Hey Anish Jaglan, your task <b>${taskTitle}</b> (priority: ${priority}) is due in less than 1 hour! ⚠️</p>
           <p>Due date: ${new Date(t.deadline).toLocaleString()}</p>`
        );
        sentReminders.push(t.ticketID);
      } catch (emailError) {
        console.error(`Failed to send reminder for ticket ${t.ticketID}:`, emailError);
      }
    }

    return NextResponse.json({ 
      message: `${sentReminders.length} reminders sent.`,
      remindersSent: sentReminders.length,
      emailSentTo: emailAddress,
      ticketIds: sentReminders
    });
  } catch (error) {
    console.error('Error sending reminder emails:', error);
    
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
        error: 'Failed to send reminder emails',
        message: error.message || 'Unknown error'
      },
      { status: 500 }
    );
  }
}


