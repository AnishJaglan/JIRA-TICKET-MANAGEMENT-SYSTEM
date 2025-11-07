'use client'

import { useState } from 'react'

export default function TicketCard({ ticket, onDelete, onToggleLock, onUpdateTask, onChangeColor, removeMode, getDeadlineText, onEdit }) {
  const [isLocked, setIsLocked] = useState(true)
  const [taskContent, setTaskContent] = useState(ticket.ticketTask)

  const handleLockClick = (e) => {
    e.stopPropagation()
    setIsLocked(!isLocked)
    onToggleLock(ticket.ticketID)
  }

  const handleTaskBlur = () => {
    onUpdateTask(ticket.ticketID, taskContent)
  }

  const handleColorClick = (e) => {
    e.stopPropagation()
    onChangeColor(ticket.ticketID)
  }

  const handleTicketClick = () => {
    if (removeMode) {
      onDelete(ticket.ticketID)
    }
  }

  const handleEditClick = (e) => {
    e.stopPropagation()
    if (onEdit) {
      onEdit(ticket)
    }
  }

  const deadlineInfo = getDeadlineText(ticket.deadline)

  return (
    <div className="ticket-cont" onClick={handleTicketClick}>
      <div className={`ticket-color ${ticket.ticketColor}`} onClick={handleColorClick}></div>
      {/* Ticket ID hidden from user as requested */}
      <div
        className="task-area"
        contentEditable={!isLocked}
        suppressContentEditableWarning
        onBlur={handleTaskBlur}
        onInput={(e) => setTaskContent(e.target.innerText)}
      >
        {ticket.ticketTask}
      </div>
      {deadlineInfo && (
        <div className={`ticket-deadline ${deadlineInfo.class}`}>
          <i className="fas fa-calendar-alt"></i>
          <span>{deadlineInfo.text}</span>
        </div>
      )}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        padding: '0.5rem 1rem',
        borderTop: '1px solid var(--bg-primary)'
      }}>
        <div className="ticket-lock" onClick={handleLockClick}>
          <i className={`fas ${isLocked ? 'fa-lock' : 'fa-lock-open'}`}></i>
        </div>
        {onEdit && (
          <div className="ticket-edit" onClick={handleEditClick} title="Edit ticket">
            <i className="fas fa-edit"></i>
          </div>
        )}
      </div>
    </div>
  )
}

