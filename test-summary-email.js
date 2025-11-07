// Test script to send summary email with tickets
// Run this from browser console or create a UI button

async function sendSummaryEmail() {
  // Get tickets from localStorage
  const ticketsJson = localStorage.getItem('jira_tickets');
  const tickets = ticketsJson ? JSON.parse(ticketsJson) : [];
  
  console.log('Sending email for', tickets.length, 'tickets');
  console.log('Tickets:', tickets);
  
  try {
    const response = await fetch('/api/summary', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tickets: tickets,
        email: 'anishjaglan9@gmail.com' // Change this to your email
      })
    });
    
    const result = await response.json();
    console.log('Email result:', result);
    return result;
  } catch (error) {
    console.error('Error sending email:', error);
    return { error: error.message };
  }
}

// Call it
sendSummaryEmail();
