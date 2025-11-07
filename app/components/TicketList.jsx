'use client'

import TicketCard from './TicketCard'

export default function TicketList({ 
  tickets, 
  onDelete, 
  onToggleLock, 
  onUpdateTask, 
  onChangeColor, 
  removeMode, 
  getDeadlineText,
  onEdit
}) {
  return (
    <div className="main-cont">
      {tickets.map((ticket) => (
        <TicketCard
          key={ticket.ticketID}
          ticket={ticket}
          onDelete={onDelete}
          onToggleLock={onToggleLock}
          onUpdateTask={onUpdateTask}
          onChangeColor={onChangeColor}
          removeMode={removeMode}
          getDeadlineText={getDeadlineText}
          onEdit={onEdit}
        />
      ))}
    </div>
  )
}

