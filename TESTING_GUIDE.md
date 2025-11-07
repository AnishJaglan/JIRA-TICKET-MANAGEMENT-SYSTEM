# 🚀 Testing Guide: Discovering New Functionalities

## Step 1: Start the Development Server

```bash
npm run dev
```

The server will start at `http://localhost:3000`

---

## Step 2: Access the Application

Open your browser and navigate to:
```
http://localhost:3000
```

---

## Step 3: Test Core Features

### ✅ **Main Dashboard Features**

1. **Create a Ticket**
   - Click the **"+"** button in the toolbar
   - Enter a task description
   - Select priority (color)
   - Set a deadline (optional)
   - Click "Create Ticket"

2. **Filter Tickets**
   - Click priority filter buttons (High/Medium/Low/Total)
   - Watch the ticket count update
   - Tickets filter in real-time

3. **Search Tickets**
   - Type in the search box
   - Tickets filter by task description

4. **Sort Tickets**
   - Click "Sort by Deadline" - orders by due date
   - Click "Sort by Priority" - orders by priority level

5. **Edit Tickets**
   - Click the lock icon to unlock
   - Edit the task text directly
   - Click lock again to save

6. **Change Priority**
   - Click the colored bar at top of ticket
   - Cycles through: High → Medium → Low → None

7. **Delete Tickets**
   - Click the "×" button to enter remove mode
   - Click any ticket to delete it
   - Click "×" again to exit remove mode

8. **Dark Mode**
   - Click the moon/sun icon in top-left
   - Theme switches instantly

---

## Step 4: Test AI Features

### ✨ **AI Suggestion Feature**

1. Click the **"+"** button to create a ticket
2. Type a task description (e.g., "Fix critical bug in login system")
3. Click **"✨ Suggest"** button
4. Wait for AI response (shows loading spinner)
5. Review the suggestion:
   - **Title**: Refined task title
   - **Priority**: Suggested priority level
   - **Reasoning**: Why this priority was suggested
6. Click **"Apply Suggestion"** to use it, or **"Dismiss"** to ignore

**Test with different descriptions:**
- "Urgent: Server is down" → Should suggest High priority
- "Add new feature for dashboard" → Should suggest Medium priority
- "Maybe improve UI colors" → Should suggest Low priority

---

## Step 5: Test API Endpoints

Open browser DevTools (F12) → Console tab, then test:

### **1. Get All Tickets**
```javascript
fetch('/api/tickets')
  .then(r => r.json())
  .then(console.log)
```

### **2. Create Ticket via API**
```javascript
fetch('/api/tickets', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    ticketTask: 'Test ticket from API',
    ticketColor: 'lightpink',
    deadline: '2025-12-31'
  })
})
  .then(r => r.json())
  .then(console.log)
```

### **3. Test AI Suggestion API**
```javascript
fetch('/api/ai', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    text: 'Fix critical authentication bug'
  })
})
  .then(r => r.json())
  .then(console.log)
```

### **4. Test Daily Summary API**
```javascript
fetch('/api/summary')
  .then(r => r.json())
  .then(console.log)
```
*Note: Requires EMAIL_USER and EMAIL_PASS in .env.local*

### **5. Test Reminder API**
```javascript
fetch('/api/reminder')
  .then(r => r.json())
  .then(console.log)
```
*Note: Requires EMAIL_USER and EMAIL_PASS in .env.local*

---

## Step 6: Test Email Features (If Configured)

### **Prerequisites:**
1. Create `.env.local` file:
```env
EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=yourapppassword
OPENAI_API_KEY=sk-xxxx
```

2. Get Gmail App Password:
   - Google Account → Security → 2-Step Verification
   - Generate App Password for "Mail"

### **Test Daily Summary Email:**
1. Open browser console
2. Run:
```javascript
fetch('/api/summary')
  .then(r => r.json())
  .then(data => {
    console.log('Email sent!', data);
    alert('Check your email inbox!');
  })
```

### **Test Deadline Reminder:**
1. Create a ticket with deadline 1 hour from now
2. Run:
```javascript
fetch('/api/reminder')
  .then(r => r.json())
  .then(console.log)
```

---

## Step 7: Browser DevTools Inspection

### **Check Network Requests:**
1. Open DevTools (F12)
2. Go to **Network** tab
3. Filter by **Fetch/XHR**
4. Perform actions (create ticket, AI suggest, etc.)
5. See all API calls in real-time

### **Check Console Logs:**
1. Open **Console** tab
2. Look for:
   - Ticket creation logs
   - AI suggestion responses
   - Error messages (if any)

### **Check Local Storage:**
1. Open **Application** tab (Chrome) or **Storage** tab (Firefox)
2. Go to **Local Storage** → `http://localhost:3000`
3. See stored data:
   - `jira_tickets` - All your tickets
   - `darkMode` - Theme preference

---

## Step 8: Test Responsive Design

1. Open DevTools (F12)
2. Click **Toggle Device Toolbar** (Ctrl+Shift+M / Cmd+Shift+M)
3. Test different screen sizes:
   - Mobile (375px)
   - Tablet (768px)
   - Desktop (1920px)
4. Verify:
   - Toolbar adapts to screen size
   - Modal is responsive
   - Tickets wrap properly

---

## Step 9: Test Edge Cases

### **Test AI Rate Limiting:**
1. Click "✨ Suggest" button 10+ times quickly
2. Should see rate limit error after 10 requests

### **Test Empty States:**
1. Delete all tickets
2. Verify empty state displays correctly

### **Test Invalid Input:**
1. Try creating ticket with empty text
2. Should show alert: "Please enter a task description!"

### **Test Deadline Calculations:**
1. Create ticket with deadline:
   - Today → Shows "Due today" (urgent)
   - Tomorrow → Shows "Due in 1 day" (due-soon)
   - Next week → Shows "Due in X days"
   - Past date → Shows "Overdue by X days"

---

## Step 10: Verify Component Structure

### **Check React Components:**
1. Install React DevTools extension
2. Open DevTools → **Components** tab
3. Inspect component tree:
   - `Home` (main page)
   - `TicketForm` (modal)
   - `TicketList` (ticket container)
   - `TicketCard` (individual tickets)
   - `DashboardSummary` (priority filters)

---

## 🐛 Troubleshooting

### **If AI suggestions don't work:**
- Check `.env.local` has `OPENAI_API_KEY`
- Check browser console for errors
- Verify API key is valid

### **If emails don't send:**
- Verify `.env.local` has `EMAIL_USER` and `EMAIL_PASS`
- Check Gmail App Password is correct
- Check server console for error messages

### **If tickets don't save:**
- Check browser console for localStorage errors
- Verify browser allows localStorage
- Check if storage quota exceeded

---

## 📊 Quick Feature Checklist

- [ ] Create ticket
- [ ] Edit ticket (unlock → edit → lock)
- [ ] Delete ticket
- [ ] Filter by priority
- [ ] Search tickets
- [ ] Sort by deadline
- [ ] Sort by priority
- [ ] Change ticket priority (click color bar)
- [ ] Toggle dark mode
- [ ] AI suggestion works
- [ ] Apply AI suggestion
- [ ] Deadline display (due today/soon/overdue)
- [ ] API endpoints respond
- [ ] Responsive design works
- [ ] Local storage persists data

---

## 🎯 Next Steps

1. **Set up email** (if not done): Create `.env.local` with credentials
2. **Test in production**: Run `npm run build` then `npm start`
3. **Deploy to Vercel**: Push to GitHub and connect to Vercel
4. **Set up cron jobs**: Configure Vercel cron for daily emails

Happy testing! 🚀

