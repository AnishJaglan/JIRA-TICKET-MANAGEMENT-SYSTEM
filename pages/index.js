import { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';

// Helper function to safely access localStorage
const safeLocalStorage = {
  getItem: (key) => {
    try {
      if (typeof window === 'undefined') return null;
      return localStorage.getItem(key);
    } catch (error) {
      console.error('localStorage getItem error:', error);
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      if (typeof window === 'undefined') return;
      localStorage.setItem(key, value);
    } catch (error) {
      console.error('localStorage setItem error:', error);
      if (error.name === 'QuotaExceededError') {
        alert('Storage quota exceeded. Please clear some space and try again.');
      }
    }
  }
};

// Validate ticket structure
const validateTicket = (ticket) => {
  return ticket &&
    typeof ticket === 'object' &&
    ticket.ticketID &&
    ticket.ticketTask &&
    ticket.ticketColor &&
    typeof ticket.ticketID === 'string' &&
    typeof ticket.ticketTask === 'string' &&
    typeof ticket.ticketColor === 'string';
};

export default function Home() {
  const [tickets, setTickets] = useState([]);
  const [currentFilter, setCurrentFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [taskText, setTaskText] = useState('');
  const [deadline, setDeadline] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('black');
  const [removeMode, setRemoveMode] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const textareaRef = useRef(null);

  const colors = ['lightpink', 'lightblue', 'lightgreen', 'black'];
  const priorityMap = {
    lightpink: 'high',
    lightblue: 'medium',
    lightgreen: 'low',
    black: 'none'
  };

  // Initialize dark mode
  useEffect(() => {
    try {
      const isDarkMode = safeLocalStorage.getItem('darkMode') === 'true';
      setDarkMode(isDarkMode);
      if (typeof document !== 'undefined' && isDarkMode) {
        document.body.classList.add('dark-mode');
      }
    } catch (error) {
      console.error('Error initializing dark mode:', error);
    }
  }, []);

  // Load tickets from localStorage (only once on mount)
  useEffect(() => {
    try {
      const savedTickets = safeLocalStorage.getItem('jira_tickets');
      if (savedTickets) {
        const parsed = JSON.parse(savedTickets);
        // Validate and filter out invalid tickets
        if (Array.isArray(parsed)) {
          const validTickets = parsed.filter(validateTicket);
          setTickets(validTickets);
        }
      }
      setIsInitialized(true);
    } catch (error) {
      console.error('Error loading tickets from localStorage:', error);
      setIsInitialized(true);
    }
  }, []);

  // Save tickets to localStorage whenever tickets change (but only after initialization)
  useEffect(() => {
    if (!isInitialized) return;
    
    try {
      safeLocalStorage.setItem('jira_tickets', JSON.stringify(tickets));
    } catch (error) {
      console.error('Error saving tickets to localStorage:', error);
    }
  }, [tickets, isInitialized]);

  // Toggle dark mode
  const toggleDarkMode = () => {
    setDarkMode(prev => {
      const newDarkMode = !prev;
      safeLocalStorage.setItem('darkMode', newDarkMode.toString());
      if (typeof document !== 'undefined') {
        if (newDarkMode) {
          document.body.classList.add('dark-mode');
        } else {
          document.body.classList.remove('dark-mode');
        }
      }
      return newDarkMode;
    });
  };

  // Filter tickets
  const filteredTickets = tickets.filter(ticket => {
    // Filter by priority
    if (currentFilter !== 'all') {
      const colorMap = {
        high: 'lightpink',
        medium: 'lightblue',
        low: 'lightgreen'
      };
      if (ticket.ticketColor !== colorMap[currentFilter]) {
        return false;
      }
    }
    // Filter by search term
    if (searchTerm) {
      return ticket.ticketTask.toLowerCase().includes(searchTerm.toLowerCase());
    }
    return true;
  });

  // Get counts
  const counts = {
    high: tickets.filter(t => t.ticketColor === 'lightpink').length,
    medium: tickets.filter(t => t.ticketColor === 'lightblue').length,
    low: tickets.filter(t => t.ticketColor === 'lightgreen').length,
    total: tickets.length
  };

  // Create ticket
  const createTicket = useCallback(() => {
    const trimmedTask = taskText.trim();
    if (!trimmedTask) {
      alert('Please enter a task description!');
      return;
    }

    // Validate deadline if provided
    let validDeadline = null;
    if (deadline) {
      const deadlineDate = new Date(deadline);
      if (isNaN(deadlineDate.getTime())) {
        alert('Invalid deadline date. Please enter a valid date.');
        return;
      }
      validDeadline = deadline;
    }

    // Generate ID safely
    let ticketID;
    if (typeof window !== 'undefined' && window.shortid) {
      try {
        ticketID = window.shortid();
      } catch (error) {
        console.error('Error generating shortid:', error);
        ticketID = `ticket-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      }
    } else {
      ticketID = `ticket-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    const newTicket = {
      ticketID,
      ticketTask: trimmedTask,
      ticketColor: selectedPriority,
      deadline: validDeadline
    };

    // Validate ticket before adding
    if (!validateTicket(newTicket)) {
      alert('Error creating ticket. Please try again.');
      return;
    }

    setTickets(prev => [...prev, newTicket]);
    setTaskText('');
    setDeadline('');
    setSelectedPriority('black');
    setShowModal(false);
    setAiSuggestion(null);
  }, [taskText, selectedPriority, deadline]);

  // Delete ticket - using functional update to avoid stale closure
  const deleteTicket = useCallback((id) => {
    if (!removeMode) return;
    setTickets(prev => prev.filter(t => t.ticketID !== id));
  }, [removeMode]);

  // Toggle lock - using functional update
  const toggleLock = useCallback((id) => {
    setTickets(prev => prev.map(ticket => {
      if (ticket.ticketID === id) {
        return { ...ticket, locked: !ticket.locked };
      }
      return ticket;
    }));
  }, []);

  // Update ticket task - using functional update
  const updateTicketTask = useCallback((id, newTask) => {
    if (!newTask || !newTask.trim()) return; // Validate input
    setTickets(prev => prev.map(ticket => {
      if (ticket.ticketID === id) {
        return { ...ticket, ticketTask: newTask.trim() };
      }
      return ticket;
    }));
  }, []);

  // Change ticket color - using functional update
  const changeTicketColor = useCallback((id) => {
    setTickets(prev => prev.map(ticket => {
      if (ticket.ticketID === id) {
        const currentIdx = colors.indexOf(ticket.ticketColor);
        const newIdx = (currentIdx + 1) % colors.length;
        return { ...ticket, ticketColor: colors[newIdx] };
      }
      return ticket;
    }));
  }, []);

  // Sort by deadline - using functional update
  const sortByDeadline = useCallback(() => {
    setTickets(prev => {
      const sorted = [...prev].sort((a, b) => {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
      });
      return sorted;
    });
  }, []);

  // Sort by priority - using functional update
  const sortByPriority = useCallback(() => {
    setTickets(prev => {
      const priorityOrder = { lightpink: 0, lightblue: 1, lightgreen: 2, black: 3 };
      const sorted = [...prev].sort((a, b) => {
        return (priorityOrder[a.ticketColor] ?? 3) - (priorityOrder[b.ticketColor] ?? 3);
      });
      return sorted;
    });
  }, []);

  // AI Suggest - with input sanitization
  const handleAISuggest = async () => {
    const trimmedText = taskText.trim();
    if (!trimmedText) {
      alert('Please enter some text first!');
      return;
    }

    // Sanitize input - limit length to prevent abuse
    if (trimmedText.length > 1000) {
      alert('Task description is too long. Please keep it under 1000 characters.');
      return;
    }

    setAiLoading(true);
    setAiSuggestion(null);

    try {
      const response = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmedText }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to get suggestion');
      }

      const data = await response.json();

      if (!data.suggestion) {
        throw new Error('Invalid response from server');
      }

      const suggestion = data.suggestion;
      
      // Validate suggestion structure
      if (typeof suggestion !== 'object') {
        throw new Error('Invalid suggestion format');
      }

      setAiSuggestion(suggestion);

      // Apply suggestions only if user wants (don't auto-apply)
      // User can click "Apply Suggestion" button to apply
    } catch (error) {
      console.error('AI Suggest Error:', error);
      alert('Failed to get AI suggestion: ' + (error.message || 'Unknown error'));
    } finally {
      setAiLoading(false);
    }
  };

  // Apply AI suggestion
  const applySuggestion = () => {
    if (aiSuggestion) {
      if (aiSuggestion.title) {
        setTaskText(aiSuggestion.title);
      }
      const priorityMap = {
        high: 'lightpink',
        medium: 'lightblue',
        low: 'lightgreen',
        none: 'black'
      };
      if (aiSuggestion.priority) {
        const priority = aiSuggestion.priority.toLowerCase();
        setSelectedPriority(priorityMap[priority] || 'black');
      }
      setAiSuggestion(null);
    }
  };

  // Calculate deadline text - fixed date calculation
  const getDeadlineText = (deadlineDate) => {
    if (!deadlineDate) return null;
    
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Normalize to start of day
      const dueDate = new Date(deadlineDate);
      dueDate.setHours(0, 0, 0, 0); // Normalize to start of day
      
      if (isNaN(dueDate.getTime())) {
        return null; // Invalid date
      }
      
      const diffTime = dueDate - today;
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); // Use Math.round instead of Math.ceil

      if (diffDays < 0) {
        return { text: `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''}`, class: 'urgent' };
      } else if (diffDays === 0) {
        return { text: 'Due today', class: 'urgent' };
      } else if (diffDays <= 3) {
        return { text: `Due in ${diffDays} day${diffDays !== 1 ? 's' : ''}`, class: 'due-soon' };
      } else {
        return { text: `Due in ${diffDays} days`, class: '' };
      }
    } catch (error) {
      console.error('Error calculating deadline:', error);
      return null;
    }
  };

  // Handle modal keydown - fixed cleanup
  useEffect(() => {
    if (!showModal) return;
    
    const handleKeyDown = (e) => {
      if (e.key === 'Shift' && taskText.trim()) {
        createTicket();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showModal, taskText, createTicket]);

  // Focus textarea when modal opens
  useEffect(() => {
    if (showModal && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [showModal]);

  return (
    <>
      <Head>
        <title>Jira Ticket Management</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      {/* Unified Toolbar */}
      <div className="unified-toolbar">
        {/* Left Section: Theme Toggle */}
        <div className="toolbar-section">
          <div className="dark-mode-toggle" onClick={toggleDarkMode}>
            <i className={`fas ${darkMode ? 'fa-sun' : 'fa-moon'} dark-mode-icon`}></i>
          </div>
        </div>

        {/* Priority Filters */}
        <div className="toolbar-section priority-filters">
          <div
            className={`priority-filter-btn lightpink ${currentFilter === 'high' ? 'active' : ''}`}
            onClick={() => setCurrentFilter(currentFilter === 'high' ? 'all' : 'high')}
          >
            <i className="fas fa-arrow-up"></i>
            <span className="priority-text">High</span>
            <span className="priority-count">{counts.high}</span>
          </div>
          <div
            className={`priority-filter-btn lightblue ${currentFilter === 'medium' ? 'active' : ''}`}
            onClick={() => setCurrentFilter(currentFilter === 'medium' ? 'all' : 'medium')}
          >
            <i className="fas fa-minus"></i>
            <span className="priority-text">Medium</span>
            <span className="priority-count">{counts.medium}</span>
          </div>
          <div
            className={`priority-filter-btn lightgreen ${currentFilter === 'low' ? 'active' : ''}`}
            onClick={() => setCurrentFilter(currentFilter === 'low' ? 'all' : 'low')}
          >
            <i className="fas fa-arrow-down"></i>
            <span className="priority-text">Low</span>
            <span className="priority-count">{counts.low}</span>
          </div>
          <div
            className={`priority-filter-btn total ${currentFilter === 'all' ? 'active' : ''}`}
            onClick={() => setCurrentFilter('all')}
          >
            <i className="fas fa-list"></i>
            <span className="priority-text">Total</span>
            <span className="priority-count">{counts.total}</span>
          </div>
        </div>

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

      {/* Main container */}
      <div className="main-cont">
        {filteredTickets.map((ticket) => (
          <TicketCard
            key={ticket.ticketID}
            ticket={ticket}
            onDelete={deleteTicket}
            onToggleLock={toggleLock}
            onUpdateTask={updateTicketTask}
            onChangeColor={changeTicketColor}
            removeMode={removeMode}
            getDeadlineText={getDeadlineText}
          />
        ))}
      </div>

      {/* Modal Overlay */}
      {showModal && (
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
          onClick={() => {
            setShowModal(false);
            setTaskText('');
            setDeadline('');
            setSelectedPriority('black');
            setAiSuggestion(null);
          }}
        >
          <div
            className="modal-cont"
            style={{ display: 'flex', position: 'relative', zIndex: 100 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Create New Ticket</h3>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button
                  className="ai-suggest-btn"
                  onClick={handleAISuggest}
                  disabled={aiLoading}
                >
                  {aiLoading ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i> Loading...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-magic"></i> ✨ Suggest
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setTaskText('');
                    setDeadline('');
                    setSelectedPriority('black');
                    setAiSuggestion(null);
                  }}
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
          <textarea
            ref={textareaRef}
            spellCheck="false"
            className="textarea-cont"
            placeholder="Enter your ticket task.."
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
                onClick={applySuggestion}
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
                onClick={() => setAiSuggestion(null)}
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
              <label htmlFor="deadline-input">Due Date:</label>
              <input
                type="date"
                id="deadline-input"
                className="deadline-input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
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
                onClick={createTicket}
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
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.5)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 2px 8px rgba(102, 126, 234, 0.3)';
                }}
              >
                Create Ticket
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Ticket Card Component
function TicketCard({ ticket, onDelete, onToggleLock, onUpdateTask, onChangeColor, removeMode, getDeadlineText }) {
  const [isLocked, setIsLocked] = useState(true);
  const [taskContent, setTaskContent] = useState(ticket.ticketTask);

  const handleLockClick = (e) => {
    e.stopPropagation();
    setIsLocked(!isLocked);
    onToggleLock(ticket.ticketID);
  };

  const handleTaskBlur = () => {
    onUpdateTask(ticket.ticketID, taskContent);
  };

  const handleColorClick = (e) => {
    e.stopPropagation();
    onChangeColor(ticket.ticketID);
  };

  const handleTicketClick = () => {
    if (removeMode) {
      onDelete(ticket.ticketID);
    }
  };

  const deadlineInfo = getDeadlineText(ticket.deadline);

  return (
    <div className="ticket-cont" onClick={handleTicketClick}>
      <div className={`ticket-color ${ticket.ticketColor}`} onClick={handleColorClick}></div>
      <div className="ticket-id">#{ticket.ticketID}</div>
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
      <div className="ticket-lock" onClick={handleLockClick}>
        <i className={`fas ${isLocked ? 'fa-lock' : 'fa-lock-open'}`}></i>
      </div>
    </div>
  );
}

