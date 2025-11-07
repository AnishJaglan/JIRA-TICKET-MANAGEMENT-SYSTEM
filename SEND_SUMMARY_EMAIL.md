# How to Send Summary Email

## Problem
Tickets are stored in your browser's localStorage, but the API routes run server-side and can't access them directly.

## Solution: Use POST Method with Tickets

### Method 1: Browser Console (Easiest)

1. Open your browser console (F12 or Cmd+Option+I)
2. Paste and run this code:

```javascript
async function sendSummaryEmail() {
  // Get tickets from localStorage
  const ticketsJson = localStorage.getItem('jira_tickets');
  const tickets = ticketsJson ? JSON.parse(ticketsJson) : [];
  
  console.log('Found', tickets.length, 'tickets');
  console.log('Tickets:', tickets);
  
  if (tickets.length === 0) {
    console.error('No tickets found in localStorage');
    return;
  }
  
  try {
    const response = await fetch('/api/summary', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tickets: tickets,
        email: 'anishjaglan9@gmail.com' // Change to your email
      })
    });
    
    const result = await response.json();
    console.log('Email result:', result);
    
    if (result.message) {
      alert(`✅ ${result.message}\n\nTotal Tickets: ${result.totalTickets}\nTask Count: ${result.taskCount}\nEmail Sent To: ${result.emailSentTo}`);
    } else {
      alert(`❌ Error: ${result.error}\n\n${result.message}`);
    }
    
    return result;
  } catch (error) {
    console.error('Error sending email:', error);
    alert(`❌ Error: ${error.message}`);
    return { error: error.message };
  }
}

// Call it
sendSummaryEmail();
```

### Method 2: Using curl

First, get your tickets from localStorage, then:

```bash
curl -X POST http://localhost:3002/api/summary \
  -H "Content-Type: application/json" \
  -d '{
    "tickets": [
      {
        "ticketID": "ticket-1",
        "ticketTask": "Task 1",
        "ticketColor": "lightpink",
        "deadline": null
      },
      {
        "ticketID": "ticket-2", 
        "ticketTask": "Task 2",
        "ticketColor": "lightblue",
        "deadline": null
      },
      {
        "ticketID": "ticket-3",
        "ticketTask": "Task 3", 
        "ticketColor": "lightgreen",
        "deadline": null
      }
    ],
    "email": "anishjaglan9@gmail.com"
  }'
```

### Method 3: Check Email Configuration

Make sure your `.env.local` has:

```env
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_RECIPIENT=anishjaglan9@gmail.com  # Optional: default recipient
```

## Troubleshooting

### Email not received?
1. Check spam folder
2. Verify EMAIL_USER and EMAIL_PASS in `.env.local`
3. Check server logs for errors
4. Verify the email address is correct

### Task count wrong?
- Make sure you're sending all tickets in the POST request
- Check browser console for the actual ticket count
- Verify tickets are saved in localStorage

## Note
The GET method will only work if you have server-side ticket storage (database). For localStorage-based tickets, always use the POST method.

