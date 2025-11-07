'use client'

export default function DashboardSummary({ counts, currentFilter, onFilterChange }) {
  return (
    <div className="toolbar-section priority-filters">
      <div
        className={`priority-filter-btn lightpink ${currentFilter === 'high' ? 'active' : ''}`}
        onClick={() => onFilterChange(currentFilter === 'high' ? 'all' : 'high')}
      >
        <i className="fas fa-arrow-up"></i>
        <span className="priority-text">High</span>
        <span className="priority-count">{counts.high}</span>
      </div>
      <div
        className={`priority-filter-btn lightblue ${currentFilter === 'medium' ? 'active' : ''}`}
        onClick={() => onFilterChange(currentFilter === 'medium' ? 'all' : 'medium')}
      >
        <i className="fas fa-minus"></i>
        <span className="priority-text">Medium</span>
        <span className="priority-count">{counts.medium}</span>
      </div>
      <div
        className={`priority-filter-btn lightgreen ${currentFilter === 'low' ? 'active' : ''}`}
        onClick={() => onFilterChange(currentFilter === 'low' ? 'all' : 'low')}
      >
        <i className="fas fa-arrow-down"></i>
        <span className="priority-text">Low</span>
        <span className="priority-count">{counts.low}</span>
      </div>
      <div
        className={`priority-filter-btn total ${currentFilter === 'all' ? 'active' : ''}`}
        onClick={() => onFilterChange('all')}
      >
        <i className="fas fa-list"></i>
        <span className="priority-text">Total</span>
        <span className="priority-count">{counts.total}</span>
      </div>
    </div>
  )
}

