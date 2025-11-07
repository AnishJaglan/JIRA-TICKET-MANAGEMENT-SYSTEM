// Improved script to send summary email with better error handling
// Copy and paste this into your browser console

async function sendSummaryEmail() {
  // Get tickets from localStorage
  const ticketsJson = localStorage.getItem('jira_tickets');
  const tickets = ticketsJson ? JSON.parse(ticketsJson) : [];
  
  console.log('📊 Found', tickets.length, 'tickets');
  console.log('📋 Tickets:', tickets);
  
  if (tickets.length === 0) {
    console.error('❌ No tickets found in localStorage');
    alert('No tickets found! Please create some tickets first.');
    return;
  }
  
  try {
    console.log('📧 Sending email request...');
    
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
    
    console.log('📬 Response status:', response.status);
    
    const result = await response.json();
    console.log('📨 Response data:', result);
    
    if (response.ok && result.message) {
      console.log('✅ Success!');
      console.log(`   Message: ${result.message}`);
      console.log(`   Total Tickets: ${result.totalTickets}`);
      console.log(`   Task Count: ${result.taskCount}`);
      console.log(`   Email Sent To: ${result.emailSentTo}`);
      console.log(`   AI Used: ${result.aiUsed ? 'Yes' : 'No (Fallback)'}`);
      
      alert(`✅ ${result.message}\n\n📊 Total Tickets: ${result.totalTickets}\n📝 Task Count: ${result.taskCount}\n📧 Email Sent To: ${result.emailSentTo}\n🤖 AI Used: ${result.aiUsed ? 'Yes' : 'No (Fallback)'}`);
    } else {
      console.error('❌ Error:', result.error);
      console.error('   Message:', result.message);
      alert(`❌ Error: ${result.error || 'Unknown error'}\n\n${result.message || ''}`);
    }
    
    return result;
  } catch (error) {
    console.error('❌ Network/Request Error:', error);
    alert(`❌ Error sending request: ${error.message}\n\nCheck your network connection and server logs.`);
    return { error: error.message };
  }
}

// Call the function
sendSummaryEmail();

