'use client'

import { useState, useRef, useEffect } from 'react'

export default function TicketForm({ 
  showModal, 
  setShowModal, 
  onCreateTicket, 
  onAISuggest, 
  aiLoading, 
  aiSuggestion, 
  onApplySuggestion,
  aiAvailable = true,
  aiErrorMessage = null,
  editingTicket = null,
  onUpdateTicket = null
}) {
  const [taskText, setTaskText] = useState('')
  const [deadline, setDeadline] = useState('')
  const [selectedPriority, setSelectedPriority] = useState('black')
  const textareaRef = useRef(null)

  // Load ticket data when editing
  useEffect(() => {
    if (editingTicket) {
      setTaskText(editingTicket.ticketTask || '')
      setSelectedPriority(editingTicket.ticketColor || 'black')
      // Convert ISO string to datetime-local format if deadline exists
      if (editingTicket.deadline) {
        const date = new Date(editingTicket.deadline)
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear()
          const month = String(date.getMonth() + 1).padStart(2, '0')
          const day = String(date.getDate()).padStart(2, '0')
          const hours = String(date.getHours()).padStart(2, '0')
          const minutes = String(date.getMinutes()).padStart(2, '0')
          setDeadline(`${year}-${month}-${day}T${hours}:${minutes}`)
        }
      } else {
        setDeadline('')
      }
    } else {
      // Reset form for new ticket
      setTaskText('')
      setDeadline('')
      setSelectedPriority('black')
    }
  }, [editingTicket, showModal])
  
  const colors = ['lightpink', 'lightblue', 'lightgreen', 'black']

  // Convert ISO string to datetime-local format (YYYY-MM-DDTHH:mm)
  const isoToDateTimeLocal = (isoString) => {
    if (!isoString) return ''
    try {
      const date = new Date(isoString)
      if (isNaN(date.getTime())) return ''
      // Convert to local time and format as datetime-local expects
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      return `${year}-${month}-${day}T${hours}:${minutes}`
    } catch (error) {
      return ''
    }
  }

  const handleCreate = () => {
    // Validate deadline is required
    if (!deadline || !deadline.trim()) {
      alert('Please select a due date and time!')
      return
    }

    // Validate deadline is valid
    const deadlineDate = new Date(deadline)
    if (isNaN(deadlineDate.getTime())) {
      alert('Invalid deadline date/time. Please enter a valid date and time.')
      return
    }

    if (editingTicket && onUpdateTicket) {
      // Update existing ticket
      onUpdateTicket(editingTicket.ticketID, taskText, selectedPriority, deadline)
    } else {
      // Create new ticket
      onCreateTicket(taskText, selectedPriority, deadline)
    }
    
    setTaskText('')
    setDeadline('')
    setSelectedPriority('black')
  }

  const handleClose = () => {
    setShowModal(false)
    setTaskText('')
    setDeadline('')
    setSelectedPriority('black')
  }

  // Focus textarea when modal opens
  useEffect(() => {
    if (showModal && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [showModal])

  if (!showModal) return null

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        zIndex: 99,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
      onClick={handleClose}
    >
      <div
        className="modal-cont"
        style={{ display: 'flex', position: 'relative', zIndex: 100 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{editingTicket ? 'Edit Ticket' : 'Create New Ticket'}</h3>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              className="ai-suggest-btn"
              onClick={() => onAISuggest(taskText)}
              disabled={aiLoading || !aiAvailable}
              style={{
                opacity: !aiAvailable ? 0.6 : 1,
                cursor: !aiAvailable ? 'not-allowed' : 'pointer',
                position: 'relative'
              }}
              title={!aiAvailable ? (aiErrorMessage || 'AI features are currently unavailable') : 'Get AI suggestions for your ticket'}
            >
              {aiLoading ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i> Loading...
                </>
              ) : !aiAvailable ? (
                <>
                  <i className="fas fa-magic" style={{ opacity: 0.5 }}></i> ✨ Suggest <span style={{ fontSize: '0.8rem', marginLeft: '0.5rem' }}>(Unavailable)</span>
                </>
              ) : (
                <>
                  <i className="fas fa-magic"></i> ✨ Suggest
                </>
              )}
            </button>
            <button
              onClick={handleClose}
              style={{
                padding: '0.5rem',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-tertiary)',
                cursor: 'pointer',
                fontSize: '1.2rem'
              }}
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        </div>
        {!aiAvailable && aiErrorMessage && (
          <div style={{
            padding: '1rem 2rem',
            background: 'rgba(254, 202, 87, 0.1)',
            borderTop: '1px solid rgba(254, 202, 87, 0.3)',
            borderBottom: '1px solid rgba(254, 202, 87, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <i className="fas fa-exclamation-triangle" style={{ color: '#feca57', fontSize: '1.2rem' }}></i>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                AI Features Unavailable
              </div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {aiErrorMessage.includes('quota') || aiErrorMessage.includes('billing') 
                  ? 'Your OpenAI API quota has been exceeded. Please add credits to your OpenAI account. You can still create tickets manually below.'
                  : aiErrorMessage.includes('API key') || aiErrorMessage.includes('not configured')
                  ? 'OpenAI API key is not configured. Please set OPENAI_API_KEY in your environment variables. You can still create tickets manually below.'
                  : 'AI features are temporarily unavailable. You can still create tickets manually below.'}
              </div>
            </div>
          </div>
        )}
        <textarea
          ref={textareaRef}
          spellCheck="false"
          className="textarea-cont"
          placeholder={!aiAvailable ? "Enter your ticket task... (AI suggestions unavailable)" : "Enter your ticket task.."}
          value={taskText}
          onChange={(e) => setTaskText(e.target.value)}
        />
        {aiSuggestion && (
          <div style={{
            padding: '1rem 2rem',
            background: 'rgba(102, 126, 234, 0.1)',
            borderTop: '1px solid rgba(102, 126, 234, 0.2)',
            borderBottom: '1px solid rgba(102, 126, 234, 0.2)'
          }}>
            <div style={{ marginBottom: '0.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              AI Suggestion:
            </div>
            <div style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
              <strong>Title:</strong> {aiSuggestion.title}
            </div>
            <div style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
              <strong>Priority:</strong> {aiSuggestion.priority}
            </div>
            {aiSuggestion.reasoning && (
              <div style={{ marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <strong>Reason:</strong> {aiSuggestion.reasoning}
              </div>
            )}
            <button
              onClick={() => {
                onApplySuggestion(aiSuggestion)
                setTaskText(aiSuggestion.title || taskText)
                const priorityMap = {
                  high: 'lightpink',
                  medium: 'lightblue',
                  low: 'lightgreen',
                  none: 'black'
                }
                if (aiSuggestion.priority) {
                  const priority = aiSuggestion.priority.toLowerCase()
                  setSelectedPriority(priorityMap[priority] || 'black')
                }
              }}
              style={{
                padding: '0.5rem 1rem',
                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 500,
                marginRight: '0.5rem'
              }}
            >
              Apply Suggestion
            </button>
            <button
              onClick={() => onApplySuggestion(null)}
              style={{
                padding: '0.5rem 1rem',
                background: 'var(--bg-tertiary)',
                color: 'var(--text-tertiary)',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 500
              }}
            >
              Dismiss
            </button>
          </div>
        )}
        <div className="modal-footer">
          <div className="deadline-cont">
            <label htmlFor="deadline-input">Due Date & Time: <span style={{ color: '#ff6b6b' }}>*</span></label>
            <input
              type="datetime-local"
              id="deadline-input"
              className="deadline-input"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              required
            />
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div className="priority-colors-cont">
              {colors.map((color) => (
                <div
                  key={color}
                  className={`priority-color ${color} ${selectedPriority === color ? 'border' : ''}`}
                  onClick={() => setSelectedPriority(color)}
                />
              ))}
            </div>
            <button
              onClick={handleCreate}
              style={{
                padding: '0.6rem 1.5rem',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: 600,
                transition: 'all 0.3s ease',
                boxShadow: '0 2px 8px rgba(102, 126, 234, 0.3)'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-2px)'
                e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.5)'
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)'
                e.target.style.boxShadow = '0 2px 8px rgba(102, 126, 234, 0.3)'
              }}
            >
              {editingTicket ? 'Update Ticket' : 'Create Ticket'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

