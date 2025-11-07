'use client'

import { useState, useEffect, useCallback } from 'react'
import TicketForm from './components/TicketForm'
import TicketList from './components/TicketList'
import DashboardSummary from './components/DashboardSummary'

// Helper function to safely access localStorage
const safeLocalStorage = {
  getItem: (key) => {
    try {
      if (typeof window === 'undefined') return null
      return localStorage.getItem(key)
    } catch (error) {
      console.error('localStorage getItem error:', error)
      return null
    }
  },
  setItem: (key, value) => {
    try {
      if (typeof window === 'undefined') return
      localStorage.setItem(key, value)
    } catch (error) {
      console.error('localStorage setItem error:', error)
      if (error.name === 'QuotaExceededError') {
        alert('Storage quota exceeded. Please clear some space and try again.')
      }
    }
  }
}

// Validate ticket structure
const validateTicket = (ticket) => {
  return ticket &&
    typeof ticket === 'object' &&
    ticket.ticketID &&
    ticket.ticketTask &&
    ticket.ticketColor &&
    typeof ticket.ticketID === 'string' &&
    typeof ticket.ticketTask === 'string' &&
    typeof ticket.ticketColor === 'string'
}

export default function Home() {
  const [tickets, setTickets] = useState([])
  const [currentFilter, setCurrentFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [darkMode, setDarkMode] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [removeMode, setRemoveMode] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSuggestion, setAiSuggestion] = useState(null)
  const [isInitialized, setIsInitialized] = useState(false)
  const [aiAvailable, setAiAvailable] = useState(true) // Track AI availability
  const [aiErrorMessage, setAiErrorMessage] = useState(null) // Store AI error message
  const [notification, setNotification] = useState(null) // For user-friendly notifications
  const [editingTicket, setEditingTicket] = useState(null) // Track which ticket is being edited
  const [lastReminderCheck, setLastReminderCheck] = useState(Date.now()) // Track last reminder check
  const [sentReminders, setSentReminders] = useState(new Set()) // Track which tickets already got reminders

  const colors = ['lightpink', 'lightblue', 'lightgreen', 'black']
  const priorityMap = {
    lightpink: 'high',
    lightblue: 'medium',
    lightgreen: 'low',
    black: 'none'
  }

  // Initialize dark mode
  useEffect(() => {
    try {
      const isDarkMode = safeLocalStorage.getItem('darkMode') === 'true'
      setDarkMode(isDarkMode)
      if (typeof document !== 'undefined' && isDarkMode) {
        document.body.classList.add('dark-mode')
      }
    } catch (error) {
      console.error('Error initializing dark mode:', error)
    }
  }, [])

  // Load tickets from localStorage (only once on mount)
  useEffect(() => {
    try {
      const savedTickets = safeLocalStorage.getItem('jira_tickets')
      if (savedTickets) {
        const parsed = JSON.parse(savedTickets)
        // Validate and filter out invalid tickets
        if (Array.isArray(parsed)) {
          const validTickets = parsed.filter(validateTicket)
          setTickets(validTickets)
        }
      }
      setIsInitialized(true)
    } catch (error) {
      console.error('Error loading tickets from localStorage:', error)
      setIsInitialized(true)
    }
  }, [])

  // Save tickets to localStorage whenever tickets change (but only after initialization)
  useEffect(() => {
    if (!isInitialized) return
    
    try {
      safeLocalStorage.setItem('jira_tickets', JSON.stringify(tickets))
    } catch (error) {
      console.error('Error saving tickets to localStorage:', error)
    }
  }, [tickets, isInitialized])

  // Toggle dark mode
  const toggleDarkMode = () => {
    setDarkMode(prev => {
      const newDarkMode = !prev
      safeLocalStorage.setItem('darkMode', newDarkMode.toString())
      if (typeof document !== 'undefined') {
        if (newDarkMode) {
          document.body.classList.add('dark-mode')
        } else {
          document.body.classList.remove('dark-mode')
        }
      }
      return newDarkMode
    })
  }

  // Filter tickets
  const filteredTickets = tickets.filter(ticket => {
    // Filter by priority
    if (currentFilter !== 'all') {
      const colorMap = {
        high: 'lightpink',
        medium: 'lightblue',
        low: 'lightgreen'
      }
      if (ticket.ticketColor !== colorMap[currentFilter]) {
        return false
      }
    }
    // Filter by search term
    if (searchTerm) {
      return ticket.ticketTask.toLowerCase().includes(searchTerm.toLowerCase())
    }
    return true
  })

  // Get counts
  const counts = {
    high: tickets.filter(t => t.ticketColor === 'lightpink').length,
    medium: tickets.filter(t => t.ticketColor === 'lightblue').length,
    low: tickets.filter(t => t.ticketColor === 'lightgreen').length,
    total: tickets.length
  }

  // Create ticket
  const createTicket = useCallback((taskText, selectedPriority, deadline) => {
    const trimmedTask = taskText.trim()
    if (!trimmedTask) {
      alert('Please enter a task description!')
      return
    }

    // Validate deadline is required
    if (!deadline || !deadline.trim()) {
      alert('Please select a due date and time!')
      return
    }

    // Validate deadline (supports datetime-local format)
    const deadlineDate = new Date(deadline)
    if (isNaN(deadlineDate.getTime())) {
      alert('Invalid deadline date/time. Please enter a valid date and time.')
      return
    }
    // Store as ISO string for consistent format
    const validDeadline = deadlineDate.toISOString()

    // Generate ID safely
    let ticketID
    if (typeof window !== 'undefined' && window.shortid) {
      try {
        ticketID = window.shortid()
      } catch (error) {
        console.error('Error generating shortid:', error)
        ticketID = `ticket-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      }
    } else {
      ticketID = `ticket-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    }

    const newTicket = {
      ticketID,
      ticketTask: trimmedTask,
      ticketColor: selectedPriority,
      deadline: validDeadline
    }

    // Validate ticket before adding
    if (!validateTicket(newTicket)) {
      alert('Error creating ticket. Please try again.')
      return
    }

    setTickets(prev => [...prev, newTicket])
    setShowModal(false)
    setAiSuggestion(null)
    setEditingTicket(null)
  }, [])

  // Update ticket
  const updateTicket = useCallback((ticketID, taskText, selectedPriority, deadline) => {
    const trimmedTask = taskText.trim()
    if (!trimmedTask) {
      alert('Please enter a task description!')
      return
    }

    // Validate deadline is required
    if (!deadline || !deadline.trim()) {
      alert('Please select a due date and time!')
      return
    }

    // Validate deadline
    const deadlineDate = new Date(deadline)
    if (isNaN(deadlineDate.getTime())) {
      alert('Invalid deadline date/time. Please enter a valid date and time.')
      return
    }
    const validDeadline = deadlineDate.toISOString()

    setTickets(prev => prev.map(ticket => {
      if (ticket.ticketID === ticketID) {
        return {
          ...ticket,
          ticketTask: trimmedTask,
          ticketColor: selectedPriority,
          deadline: validDeadline
        }
      }
      return ticket
    }))
    
    setShowModal(false)
    setEditingTicket(null)
    setAiSuggestion(null)
  }, [])

  // Handle edit ticket
  const handleEditTicket = useCallback((ticket) => {
    setEditingTicket(ticket)
    setShowModal(true)
  }, [])

  // Show notification helper
  const showNotification = useCallback((message, type = 'error', duration = 5000) => {
    setNotification({ message, type })
    setTimeout(() => setNotification(null), duration)
  }, [])

  // Check for reminders automatically
  const checkReminders = useCallback(async () => {
    try {
      const now = new Date()
      const upcomingTickets = tickets.filter(t => {
        if (!t.deadline) return false
        if (sentReminders.has(t.ticketID)) return false // Already sent reminder
        
        const due = new Date(t.deadline)
        if (isNaN(due.getTime())) return false
        
        const diff = (due - now) / (1000 * 60) // minutes
        // Check if due within 1 hour (60 minutes) and not overdue
        return diff <= 60 && diff > 0
      })

      if (upcomingTickets.length > 0) {
        // Send reminders via API
        const response = await fetch('/api/reminder', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tickets: tickets,
            email: "anishjaglan9@gmail.com"
          })
        })

        if (response.ok) {
          const result = await response.json()
          
          // Mark these tickets as having reminders sent
          if (result.ticketIds && Array.isArray(result.ticketIds)) {
            setSentReminders(prev => {
              const newSet = new Set(prev)
              result.ticketIds.forEach(id => newSet.add(id))
              return newSet
            })
          }
          
          // Show notification
          if (result.remindersSent > 0) {
            showNotification(
              `📧 ${result.remindersSent} reminder${result.remindersSent !== 1 ? 's' : ''} sent for upcoming deadlines!`,
              'info',
              5000
            )
          }
        }
      }
    } catch (error) {
      console.error('Error checking reminders:', error)
      // Don't show error to user for background checks
    }
  }, [tickets, sentReminders, showNotification])

  // Set up automatic reminder checking every 1 minute
  useEffect(() => {
    if (!isInitialized) return
    
    // Check immediately on mount and when tickets/deadlines change
    if (tickets.length > 0) {
      // Small delay to ensure tickets are loaded
      const immediateCheck = setTimeout(() => {
        checkReminders()
      }, 1000)
      
      // Set up interval to check every 1 minute for upcoming deadlines
      const interval = setInterval(() => {
        checkReminders()
      }, 60 * 1000) // 1 minute

      return () => {
        clearTimeout(immediateCheck)
        clearInterval(interval)
      }
    }
  }, [isInitialized, tickets.length, checkReminders])

  // Reset sent reminders when tickets change significantly (to allow re-sending after updates)
  useEffect(() => {
    // Clear sent reminders if tickets are deleted or significantly changed
    const currentTicketIds = new Set(tickets.map(t => t.ticketID))
    setSentReminders(prev => {
      const filtered = Array.from(prev).filter(id => currentTicketIds.has(id))
      return new Set(filtered)
    })
  }, [tickets.length]) // Only reset when ticket count changes

  // Delete ticket - using functional update to avoid stale closure
  const deleteTicket = useCallback((id) => {
    if (!removeMode) return
    setTickets(prev => prev.filter(t => t.ticketID !== id))
  }, [removeMode])

  // Toggle lock - using functional update
  const toggleLock = useCallback((id) => {
    setTickets(prev => prev.map(ticket => {
      if (ticket.ticketID === id) {
        return { ...ticket, locked: !ticket.locked }
      }
      return ticket
    }))
  }, [])

  // Update ticket task - using functional update
  const updateTicketTask = useCallback((id, newTask) => {
    if (!newTask || !newTask.trim()) return // Validate input
    setTickets(prev => prev.map(ticket => {
      if (ticket.ticketID === id) {
        return { ...ticket, ticketTask: newTask.trim() }
      }
      return ticket
    }))
  }, [])

  // Change ticket color - using functional update
  const changeTicketColor = useCallback((id) => {
    setTickets(prev => prev.map(ticket => {
      if (ticket.ticketID === id) {
        const currentIdx = colors.indexOf(ticket.ticketColor)
        const newIdx = (currentIdx + 1) % colors.length
        return { ...ticket, ticketColor: colors[newIdx] }
      }
      return ticket
    }))
  }, [])

  // Sort by deadline - using functional update
  const sortByDeadline = useCallback(() => {
    setTickets(prev => {
      const sorted = [...prev].sort((a, b) => {
        if (!a.deadline && !b.deadline) return 0
        if (!a.deadline) return 1
        if (!b.deadline) return -1
        return new Date(a.deadline) - new Date(b.deadline)
      })
      return sorted
    })
  }, [])

  // Sort by priority - using functional update
  const sortByPriority = useCallback(() => {
    setTickets(prev => {
      const priorityOrder = { lightpink: 0, lightblue: 1, lightgreen: 2, black: 3 }
      const sorted = [...prev].sort((a, b) => {
        return (priorityOrder[a.ticketColor] ?? 3) - (priorityOrder[b.ticketColor] ?? 3)
      })
      return sorted
    })
  }, [])

  // AI Suggest - with input sanitization and fallback mode
  const handleAISuggest = async (taskText) => {
    const trimmedText = taskText.trim()
    if (!trimmedText) {
      showNotification('Please enter some text first!', 'info', 3000)
      return
    }

    // Sanitize input - limit length to prevent abuse
    if (trimmedText.length > 1000) {
      showNotification('Task description is too long. Please keep it under 1000 characters.', 'warning', 3000)
      return
    }

    setAiLoading(true)
    setAiSuggestion(null)
    setAiErrorMessage(null)

    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmedText }),
      })

      const data = await response.json()

      if (!response.ok) {
        // Check for different error types
        const errorMessage = data.message || data.error || 'Failed to get suggestion'
        
        // Check if it's a permanent error (quota, API key, etc.)
        if (data.error?.includes('quota') || 
            data.error?.includes('billing') || 
            data.error?.includes('API key') ||
            data.error?.includes('not configured') ||
            response.status === 401) {
          setAiAvailable(false)
          setAiErrorMessage(errorMessage)
          showNotification(
            'AI features are currently unavailable. You can still create tickets manually.',
            'warning',
            6000
          )
        } else if (response.status === 429 && !data.error?.includes('quota')) {
          // Temporary rate limit - keep AI available but show message
          showNotification('AI service is busy. Please try again in a moment.', 'warning', 4000)
        } else {
          // Other errors - show message but keep AI available
          showNotification(errorMessage, 'error', 5000)
        }
        return
      }

      if (!data.suggestion) {
        throw new Error('Invalid response from server')
      }

      const suggestion = data.suggestion
      
      // Validate suggestion structure
      if (typeof suggestion !== 'object') {
        throw new Error('Invalid suggestion format')
      }

      // Success - AI is available
      setAiAvailable(true)
      setAiErrorMessage(null)
      setAiSuggestion(suggestion)
    } catch (error) {
      console.error('AI Suggest Error:', error)
      
      // Network errors or other issues
      if (error.message.includes('fetch') || error.message.includes('network')) {
        setAiAvailable(false)
        setAiErrorMessage('Unable to connect to AI service. Please check your internet connection.')
        showNotification(
          'AI features are temporarily unavailable. You can still create tickets manually.',
          'warning',
          6000
        )
      } else {
        showNotification('Failed to get AI suggestion: ' + (error.message || 'Unknown error'), 'error', 5000)
      }
    } finally {
      setAiLoading(false)
    }
  }

  // Apply AI suggestion
  const applySuggestion = (suggestion) => {
    setAiSuggestion(suggestion)
  }

  // Calculate deadline text with timestamp support
  const getDeadlineText = (deadlineDate) => {
    if (!deadlineDate) return null
    
    try {
      const now = new Date()
      const dueDate = new Date(deadlineDate)
      
      if (isNaN(dueDate.getTime())) {
        return null // Invalid date
      }
      
      // Calculate time difference in milliseconds
      const diffTime = dueDate - now
      const diffMinutes = Math.floor(diffTime / (1000 * 60))
      const diffHours = Math.floor(diffTime / (1000 * 60 * 60))
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
      
      // Format date and time for display
      const formatDateTime = (date) => {
        const options = { 
          month: 'short', 
          day: 'numeric', 
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        }
        return date.toLocaleDateString('en-US', options)
      }

      // If overdue
      if (diffTime < 0) {
        const overdueHours = Math.abs(Math.floor(diffTime / (1000 * 60 * 60)))
        const overdueDays = Math.abs(diffDays)
        
        if (overdueDays > 0) {
          return { 
            text: `Overdue by ${overdueDays} day${overdueDays !== 1 ? 's' : ''} (${formatDateTime(dueDate)})`, 
            class: 'urgent' 
          }
        } else if (overdueHours > 0) {
          return { 
            text: `Overdue by ${overdueHours} hour${overdueHours !== 1 ? 's' : ''} (${formatDateTime(dueDate)})`, 
            class: 'urgent' 
          }
        } else {
          return { 
            text: `Overdue (${formatDateTime(dueDate)})`, 
            class: 'urgent' 
          }
        }
      }
      
      // If due within 1 hour
      if (diffMinutes < 60) {
        return { 
          text: `Due in ${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} (${formatDateTime(dueDate)})`, 
          class: 'urgent' 
        }
      }
      
      // If due within 24 hours
      if (diffHours < 24) {
        return { 
          text: `Due in ${diffHours} hour${diffHours !== 1 ? 's' : ''} (${formatDateTime(dueDate)})`, 
          class: 'urgent' 
        }
      }
      
      // If due today (but more than 1 hour away)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const dueToday = new Date(dueDate)
      dueToday.setHours(0, 0, 0, 0)
      
      if (dueToday.getTime() === today.getTime()) {
        return { 
          text: `Due today at ${dueDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })} (${formatDateTime(dueDate)})`, 
          class: 'urgent' 
        }
      }
      
      // If due within 3 days
      if (diffDays <= 3) {
        return { 
          text: `Due in ${diffDays} day${diffDays !== 1 ? 's' : ''} (${formatDateTime(dueDate)})`, 
          class: 'due-soon' 
        }
      }
      
      // Future date
      return { 
        text: `Due ${formatDateTime(dueDate)}`, 
        class: '' 
      }
    } catch (error) {
      console.error('Error calculating deadline:', error)
      return null
    }
  }

  return (
    <>
      {/* Unified Toolbar */}
      <div className="unified-toolbar">
        {/* Left Section: Theme Toggle */}
        <div className="toolbar-section">
          <div className="dark-mode-toggle" onClick={toggleDarkMode}>
            <i className={`fas ${darkMode ? 'fa-sun' : 'fa-moon'} dark-mode-icon`}></i>
          </div>
        </div>

        {/* Priority Filters */}
        <DashboardSummary 
          counts={counts} 
          currentFilter={currentFilter} 
          onFilterChange={setCurrentFilter}
        />

        {/* Center Section: Search Input */}
        <div className="toolbar-section search-section">
          <div className="search-cont">
            <i className="fas fa-search search-icon"></i>
            <input
              type="text"
              className="search-input"
              placeholder="Search tickets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Right Section: Sort and Action Buttons */}
        <div className="toolbar-section">
          <button className="toolbar-btn sort-btn" onClick={sortByDeadline}>
            <i className="fas fa-calendar-alt"></i>
            <span>Sort by Deadline</span>
          </button>
          <button className="toolbar-btn sort-btn" onClick={sortByPriority}>
            <i className="fas fa-sort"></i>
            <span>Sort by Priority</span>
          </button>
          <div className="toolbar-btn add-btn" onClick={() => setShowModal(true)}>
            <i className="fas fa-plus"></i>
          </div>
          <div
            className="toolbar-btn remove-btn"
            onClick={() => setRemoveMode(!removeMode)}
            style={{
              backgroundColor: removeMode ? '#ff6b6b' : '',
              color: removeMode ? 'white' : ''
            }}
          >
            <i className="fas fa-times"></i>
          </div>
        </div>
      </div>

      {/* Ticket List */}
      <TicketList
        tickets={filteredTickets}
        onDelete={deleteTicket}
        onToggleLock={toggleLock}
        onUpdateTask={updateTicketTask}
        onChangeColor={changeTicketColor}
        removeMode={removeMode}
        getDeadlineText={getDeadlineText}
        onEdit={handleEditTicket}
      />

      {/* Modal */}
      <TicketForm
        showModal={showModal}
        setShowModal={(show) => {
          setShowModal(show)
          if (!show) {
            setEditingTicket(null)
          }
        }}
        onCreateTicket={createTicket}
        onAISuggest={handleAISuggest}
        aiLoading={aiLoading}
        aiSuggestion={aiSuggestion}
        onApplySuggestion={applySuggestion}
        aiAvailable={aiAvailable}
        aiErrorMessage={aiErrorMessage}
        editingTicket={editingTicket}
        onUpdateTicket={updateTicket}
      />

      {/* Notification Toast */}
      {notification && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '1rem 1.5rem',
            background: notification.type === 'error' 
              ? '#ff6b6b' 
              : notification.type === 'warning' 
              ? '#feca57' 
              : '#4ecdc4',
            color: 'white',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            maxWidth: '400px',
            animation: 'slideIn 0.3s ease-out',
            transition: 'all 0.3s ease'
          }}
        >
          <i className={`fas ${
            notification.type === 'error' 
              ? 'fa-exclamation-circle' 
              : notification.type === 'warning' 
              ? 'fa-exclamation-triangle' 
              : 'fa-info-circle'
          }`}></i>
          <span>{notification.message}</span>
          <button
            onClick={() => setNotification(null)}
            style={{
              marginLeft: '0.5rem',
              background: 'transparent',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              fontSize: '1.2rem',
              padding: '0 0.5rem'
            }}
          >
            ×
          </button>
        </div>
      )}
    </>
  )
}

