import { NextResponse } from 'next/server'
import { getTickets, createTicket, updateTicket, deleteTicket } from '../../../lib/db'

// GET /api/tickets - Get all tickets
export async function GET() {
  try {
    const tickets = getTickets()
    return NextResponse.json({ tickets })
  } catch (error) {
    console.error('Error fetching tickets:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tickets' },
      { status: 500 }
    )
  }
}

// POST /api/tickets - Create a new ticket
export async function POST(request) {
  try {
    const body = await request.json()
    const { ticketTask, ticketColor, deadline } = body

    // Validate required fields
    if (!ticketTask || !ticketColor) {
      return NextResponse.json(
        { error: 'ticketTask and ticketColor are required' },
        { status: 400 }
      )
    }

    // Generate ticket ID
    const ticketID = `ticket-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

    const ticket = {
      ticketID,
      ticketTask: ticketTask.trim(),
      ticketColor,
      deadline: deadline || null,
    }

    const createdTicket = createTicket(ticket)
    return NextResponse.json({ ticket: createdTicket }, { status: 201 })
  } catch (error) {
    console.error('Error creating ticket:', error)
    return NextResponse.json(
      { error: 'Failed to create ticket', message: error.message },
      { status: 500 }
    )
  }
}

// PUT /api/tickets - Update a ticket
export async function PUT(request) {
  try {
    const body = await request.json()
    const { ticketID, updates } = body

    if (!ticketID) {
      return NextResponse.json(
        { error: 'ticketID is required' },
        { status: 400 }
      )
    }

    const updatedTicket = updateTicket(ticketID, updates)
    return NextResponse.json({ ticket: updatedTicket })
  } catch (error) {
    console.error('Error updating ticket:', error)
    return NextResponse.json(
      { error: 'Failed to update ticket', message: error.message },
      { status: 500 }
    )
  }
}

// DELETE /api/tickets - Delete a ticket
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url)
    const ticketID = searchParams.get('ticketID')

    if (!ticketID) {
      return NextResponse.json(
        { error: 'ticketID is required' },
        { status: 400 }
      )
    }

    deleteTicket(ticketID)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting ticket:', error)
    return NextResponse.json(
      { error: 'Failed to delete ticket', message: error.message },
      { status: 500 }
    )
  }
}

