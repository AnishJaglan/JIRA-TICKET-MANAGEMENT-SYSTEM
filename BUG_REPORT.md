# Bug Report - JIRA Ticket Management System

## Critical Bugs

### 1. **Typo in Function Name** (`script.js`)
- **Location**: Lines 389, 409, 434, 456
- **Issue**: Function is named `getTikcetIdx` instead of `getTicketIdx` (typo: "Tikcet" instead of "Ticket")
- **Impact**: Code works but is confusing and unprofessional
- **Severity**: Low (functional but poor code quality)

### 2. **Missing Modal Close on Ticket Creation** (`script.js`)
- **Location**: Line 208
- **Issue**: When creating a ticket via Shift key, the modal is not explicitly closed
- **Impact**: Modal might remain visible after ticket creation
- **Severity**: Medium

### 3. **Inefficient String Manipulation** (`script.js`)
- **Location**: Lines 273-274
- **Issue**: 
```javascript
suggestedTitle = importantWords.slice(0, 8).join(" ").charAt(0).toUpperCase() + 
                importantWords.slice(0, 8).join(" ").slice(1);
```
- **Problem**: `join(" ")` is called twice unnecessarily, and if the string is empty, `charAt(0)` will be undefined
- **Impact**: Potential runtime error if `importantWords` is empty
- **Severity**: Medium

### 4. **Date Calculation Bug** (`script.js`)
- **Location**: Line 311
- **Issue**: Using `Math.ceil` for date differences can give incorrect results
- **Problem**: `Math.ceil(-0.5)` = 0, which might show "Due today" when it's actually overdue
- **Impact**: Incorrect deadline display
- **Severity**: Medium

### 5. **Ticket Flickering on Creation** (`script.js`)
- **Location**: Lines 354-356
- **Issue**: Ticket is created, added to DOM, then immediately removed and re-filtered
- **Impact**: Visual flickering, poor UX
- **Severity**: Low-Medium

### 6. **Stale Closure in React State Updates** (`pages/index.js`)
- **Location**: Lines 115, 120, 130, 140, 152, 164
- **Issue**: Multiple functions use stale `tickets` state instead of functional updates
- **Example**:
```javascript
const deleteTicket = (id) => {
  if (!removeMode) return;
  setTickets(tickets.filter(t => t.ticketID !== id)); // Uses stale tickets
};
```
- **Impact**: Race conditions, incorrect state updates in rapid operations
- **Severity**: High

### 7. **localStorage Overwrite Risk** (`pages/index.js`)
- **Location**: Lines 44-48
- **Issue**: 
```javascript
useEffect(() => {
  if (tickets.length > 0 || localStorage.getItem('jira_tickets')) {
    localStorage.setItem('jira_tickets', JSON.stringify(tickets));
  }
}, [tickets]);
```
- **Problem**: On initial load, if `tickets` is empty but localStorage has data, it will overwrite with empty array
- **Impact**: Data loss on page refresh
- **Severity**: Critical

### 8. **Race Condition with shortid** (`pages/index.js`)
- **Location**: Line 98
- **Issue**: `window.shortid` might not be available immediately when component mounts
- **Impact**: Ticket creation might fail or use fallback ID generation
- **Severity**: Medium

### 9. **No Error Handling for localStorage** (`script.js`, `pages/index.js`)
- **Location**: Multiple locations
- **Issue**: No try-catch blocks around localStorage operations
- **Impact**: 
  - QuotaExceededError not handled
  - localStorage disabled in private browsing
  - Corrupted data in localStorage
- **Severity**: High

### 10. **No Error Handling for JSON.parse** (`script.js`, `pages/index.js`)
- **Location**: Lines 68 (`script.js`), Line 39 (`pages/index.js`)
- **Issue**: `JSON.parse` can throw if localStorage contains corrupted data
- **Impact**: Application crash on page load
- **Severity**: High

### 11. **Unsafe innerText Usage** (`script.js`)
- **Location**: Line 422
- **Issue**: `ticketTaskArea.innerText` might not preserve all formatting
- **Impact**: Data loss when editing tickets
- **Severity**: Low-Medium

### 12. **Event Listener Cleanup Issue** (`pages/index.js`)
- **Location**: Lines 260-270
- **Issue**: Event listener cleanup might not work correctly due to dependency array
- **Impact**: Memory leaks, multiple event listeners
- **Severity**: Medium

### 13. **No Input Validation for Deadline** (`script.js`, `pages/index.js`)
- **Location**: Multiple locations
- **Issue**: No validation that deadline date is valid or in the future
- **Impact**: Invalid dates can be saved, causing display issues
- **Severity**: Low-Medium

### 14. **Regex JSON Parsing Issue** (`pages/api/suggest.js`)
- **Location**: Line 47
- **Issue**: `/\{[\s\S]*\}/` might match nested objects incorrectly
- **Impact**: Incorrect JSON parsing from AI response
- **Severity**: Medium

### 15. **No Rate Limiting** (`pages/api/suggest.js`)
- **Location**: Entire file
- **Issue**: API endpoint has no rate limiting
- **Impact**: Potential abuse, high API costs
- **Severity**: Medium-High

### 16. **No Input Sanitization** (`pages/api/suggest.js`)
- **Location**: Line 12
- **Issue**: User input is directly inserted into prompt without sanitization
- **Impact**: Potential prompt injection attacks
- **Severity**: Medium

### 17. **Error Messages Expose Details** (`pages/api/suggest.js`)
- **Location**: Lines 68-71
- **Issue**: Error messages might expose sensitive information
- **Impact**: Information disclosure
- **Severity**: Low-Medium

### 18. **Architecture Conflict**
- **Issue**: Two implementations exist:
  - Vanilla JS: `index.html` + `script.js`
  - Next.js React: `pages/index.js`
- **Impact**: Confusion about which version is active, potential conflicts
- **Severity**: High (architectural)

### 19. **Missing Error Boundaries** (`pages/index.js`)
- **Issue**: No React error boundaries to catch component errors
- **Impact**: Entire app crashes on component error
- **Severity**: Medium

### 20. **No Validation for Ticket Data Structure**
- **Issue**: No validation that tickets have required fields (`ticketID`, `ticketTask`, `ticketColor`)
- **Impact**: Corrupted data can break the application
- **Severity**: Medium

## Recommendations

1. **Fix all stale closure issues** in React components by using functional state updates
2. **Add comprehensive error handling** for localStorage and JSON operations
3. **Add input validation** for all user inputs
4. **Implement rate limiting** for API endpoints
5. **Add error boundaries** in React app
6. **Consolidate architecture** - choose either vanilla JS or Next.js, not both
7. **Add data validation** for ticket structure
8. **Fix date calculation** logic
9. **Add proper error messages** for users
10. **Implement proper cleanup** for event listeners and effects

## Priority Fixes

1. **Critical**: Fix localStorage overwrite bug (#7)
2. **High**: Fix stale closure bugs (#6)
3. **High**: Add error handling for localStorage (#9)
4. **High**: Add error handling for JSON.parse (#10)
5. **Medium**: Fix date calculation (#4)
6. **Medium**: Add rate limiting (#15)
7. **Medium**: Fix architecture conflict (#18)

