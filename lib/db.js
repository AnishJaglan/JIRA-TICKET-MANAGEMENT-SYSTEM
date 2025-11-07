// Database placeholder - replace with MongoDB or your preferred database
export let tickets = [
  {
    id: 1,
    title: "Fix login bug",
    priority: "High",
    deadline: "2025-11-04T22:00:00Z",
    status: "Pending",
  },
  {
    id: 2,
    title: "Add dashboard filters",
    priority: "Medium",
    deadline: "2025-11-05T15:00:00Z",
    status: "Pending",
  },
];

// Helper functions for compatibility with existing client-side code
const STORAGE_KEY = 'jira_tickets'

// Validate ticket structure
function validateTicket(ticket) {
  return ticket &&
    typeof ticket === 'object' &&
    ticket.ticketID &&
    ticket.ticketTask &&
    ticket.ticketColor &&
    typeof ticket.ticketID === 'string' &&
    typeof ticket.ticketTask === 'string' &&
    typeof ticket.ticketColor === 'string'
}

// Get all tickets (works client-side only)
export function getTickets() {
  if (typeof window === 'undefined') {
    // Server-side: return mock data or implement file-based storage
    return tickets.map(t => ({
      ticketID: t.id.toString(),
      ticketTask: t.title,
      ticketColor: t.priority === 'High' ? 'lightpink' : t.priority === 'Medium' ? 'lightblue' : 'lightgreen',
      deadline: t.deadline,
      status: t.status
    }))
  }
  
  try {
    const savedTickets = localStorage.getItem(STORAGE_KEY)
    if (savedTickets) {
      const parsed = JSON.parse(savedTickets)
      if (Array.isArray(parsed)) {
        return parsed.filter(validateTicket)
      }
    }
    return []
  } catch (error) {
    console.error('Error loading tickets:', error)
    return []
  }
}

// Save tickets (works client-side only)
export function saveTickets(tickets) {
  if (typeof window === 'undefined') {
    // Server-side: implement file-based storage or database
    console.warn('saveTickets called server-side - not implemented')
    return
  }
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets))
  } catch (error) {
    console.error('Error saving tickets:', error)
    if (error.name === 'QuotaExceededError') {
      throw new Error('Storage quota exceeded. Please clear some space and try again.')
    }
  }
}

// Create a new ticket
export function createTicket(ticket) {
  if (!validateTicket(ticket)) {
    throw new Error('Invalid ticket data')
  }
  
  const tickets = getTickets()
  tickets.push(ticket)
  saveTickets(tickets)
  return ticket
}

// Update a ticket
export function updateTicket(ticketID, updates) {
  const tickets = getTickets()
  const index = tickets.findIndex(t => t.ticketID === ticketID)
  
  if (index === -1) {
    throw new Error('Ticket not found')
  }
  
  tickets[index] = { ...tickets[index], ...updates }
  saveTickets(tickets)
  return tickets[index]
}

// Delete a ticket
export function deleteTicket(ticketID) {
  const tickets = getTickets()
  const filtered = tickets.filter(t => t.ticketID !== ticketID)
  saveTickets(filtered)
  return true
}

// Get ticket by ID
export function getTicketById(ticketID) {
  const tickets = getTickets()
  return tickets.find(t => t.ticketID === ticketID)
}
