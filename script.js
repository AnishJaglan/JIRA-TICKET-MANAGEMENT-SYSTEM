// DOM Elements
let addBtn = document.querySelector(".add-btn");
let removeBtn = document.querySelector(".remove-btn");
let modalCont = document.querySelector(".modal-cont");
let mainCont = document.querySelector(".main-cont");
let textareaCont = document.getElementById("textarea-cont");
let allPriorityColors = document.querySelectorAll(".priority-color");
let priorityFilterBtns = document.querySelectorAll(".priority-filter-btn");
let darkModeToggle = document.querySelector(".dark-mode-toggle");
let darkModeIcon = document.querySelector(".dark-mode-icon");
let aiSuggestBtn = document.getElementById("ai-suggest-btn");
let deadlineInput = document.getElementById("deadline-input");
let sortDeadlineBtn = document.getElementById("sort-deadline");
let sortPriorityBtn = document.getElementById("sort-priority");
let searchInput = document.getElementById("search-input");

// Priority mapping
let colors = ["lightpink", "lightblue", "lightgreen", "black"];
let priorityMap = {
    "lightpink": "high",
    "lightblue": "medium",
    "lightgreen": "low",
    "black": "none"
};

let modalPriorityColor = colors[colors.length - 1];
let addFlag = false;
let removeFlag = false;
let lockClass = "fa-lock";
let unlockClass = "fa-lock-open";

let ticketsArr = [];
let currentFilter = "all";

// Initialize Dark Mode
function initDarkMode() {
    const isDarkMode = localStorage.getItem("darkMode") === "true";
    if (isDarkMode) {
        document.body.classList.add("dark-mode");
        if (darkModeIcon) {
            darkModeIcon.classList.remove("fa-moon");
            darkModeIcon.classList.add("fa-sun");
        }
    }
}

initDarkMode();

// Dark Mode Toggle
if (darkModeToggle && darkModeIcon) {
    darkModeToggle.addEventListener("click", () => {
        document.body.classList.toggle("dark-mode");
        const isDarkMode = document.body.classList.contains("dark-mode");
        localStorage.setItem("darkMode", isDarkMode);
        
        if (isDarkMode) {
            darkModeIcon.classList.remove("fa-moon");
            darkModeIcon.classList.add("fa-sun");
        } else {
            darkModeIcon.classList.remove("fa-sun");
            darkModeIcon.classList.add("fa-moon");
        }
    });
}

// Helper function to safely access localStorage
function safeLocalStorageGet(key) {
    try {
        return localStorage.getItem(key);
    } catch (error) {
        console.error("localStorage getItem error:", error);
        return null;
    }
}

function safeLocalStorageSet(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (error) {
        console.error("localStorage setItem error:", error);
        if (error.name === "QuotaExceededError") {
            alert("Storage quota exceeded. Please clear some space and try again.");
        }
    }
}

// Load tickets from localStorage with error handling
try {
    const savedTickets = safeLocalStorageGet("jira_tickets");
    if (savedTickets) {
        ticketsArr = JSON.parse(savedTickets);
        // Validate tickets array
        if (!Array.isArray(ticketsArr)) {
            ticketsArr = [];
        }
        updateDashboard();
        filterAndDisplayTickets();
    } else {
        updateDashboard();
    }
} catch (error) {
    console.error("Error loading tickets from localStorage:", error);
    ticketsArr = [];
    updateDashboard();
}

// Priority filter buttons
if (priorityFilterBtns.length > 0) {
    priorityFilterBtns.forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const priority = btn.getAttribute("data-priority");
            
            // Remove active class from all buttons
            priorityFilterBtns.forEach(b => b.classList.remove("active"));
            
            if (currentFilter === priority) {
                // Double click behavior - show all
                currentFilter = "all";
                btn.classList.remove("active");
            } else {
                // Single click - filter by priority
                currentFilter = priority;
                btn.classList.add("active");
            }
            
            filterAndDisplayTickets();
        });
    });
}

// Filter and display tickets based on current filter and search
function filterAndDisplayTickets() {
    if (!mainCont) return;
    
    // Remove all tickets
    let allTicketsCont = document.querySelectorAll(".ticket-cont");
    for (let i = 0; i < allTicketsCont.length; i++) {
        allTicketsCont[i].remove();
    }
    
    // Get search term
    const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : "";
    
    // Filter tickets
    let filteredTickets = [...ticketsArr];
    
    // Filter by priority
    if (currentFilter !== "all") {
        const colorMap = {
            "high": "lightpink",
            "medium": "lightblue",
            "low": "lightgreen"
        };
        const filterColor = colorMap[currentFilter];
        if (filterColor) {
            filteredTickets = filteredTickets.filter(ticket => ticket.ticketColor === filterColor);
        }
    }
    
    // Filter by search term
    if (searchTerm) {
        filteredTickets = filteredTickets.filter(ticket => 
            ticket.ticketTask.toLowerCase().includes(searchTerm)
        );
    }
    
    // Display filtered tickets
    filteredTickets.forEach((ticketObj) => {
        createTicket(
            ticketObj.ticketColor,
            ticketObj.ticketTask,
            ticketObj.ticketID,
            ticketObj.deadline
        );
    });
}

// Search input event listener
if (searchInput) {
    searchInput.addEventListener("input", () => {
        filterAndDisplayTickets();
    });
}

// Modal priority color selection
if (allPriorityColors.length > 0) {
    allPriorityColors.forEach((colorElem) => {
        colorElem.addEventListener("click", (e) => {
            allPriorityColors.forEach((priorityColorElem) => {
                priorityColorElem.classList.remove("border");
            });
            colorElem.classList.add("border");
            modalPriorityColor = colorElem.classList[0];
        });
    });
}

// Add button - show/hide modal
if (addBtn && modalCont) {
    addBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        addFlag = !addFlag;
        if (addFlag) {
            modalCont.style.display = "flex";
            if (deadlineInput) {
                deadlineInput.value = "";
            }
            if (textareaCont) {
                textareaCont.focus();
            }
        } else {
            modalCont.style.display = "none";
            setModalToDefault();
        }
    });
}

// Remove button
if (removeBtn) {
    removeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        removeFlag = !removeFlag;
        // Visual feedback for remove mode
        if (removeFlag) {
            removeBtn.style.backgroundColor = "#ff6b6b";
            removeBtn.style.color = "white";
        } else {
            removeBtn.style.backgroundColor = "";
            removeBtn.style.color = "";
        }
    });
}

// Modal keydown - Shift to create ticket - fixed modal close
if (modalCont) {
    modalCont.addEventListener("keydown", (e) => {
        let key = e.key;
        if (key === "Shift") {
            const deadline = deadlineInput ? (deadlineInput.value || null) : null;
            createTicket(modalPriorityColor, textareaCont.value, null, deadline);
            // Modal will be closed in createTicket function
        }
    });
}

// AI Suggest Functionality
if (aiSuggestBtn && textareaCont) {
    aiSuggestBtn.addEventListener("click", () => {
        const text = textareaCont.value.toLowerCase();
        if (!text.trim()) {
            alert("Please enter some text first!");
            return;
        }

        // Keyword-based priority detection
        const urgentKeywords = ["urgent", "bug", "fix", "critical", "error", "broken", "crash", "emergency"];
        const mediumKeywords = ["add", "update", "improve", "enhance", "modify", "change"];
        const lowKeywords = ["nice to have", "optional", "future", "maybe"];

        let suggestedPriority = "none";
        let suggestedTitle = textareaCont.value;

        // Check for urgent keywords
        if (urgentKeywords.some(keyword => text.includes(keyword))) {
            suggestedPriority = "high";
            // Auto-select high priority color
            allPriorityColors.forEach((colorElem) => {
                colorElem.classList.remove("border");
                if (colorElem.classList.contains("lightpink")) {
                    colorElem.classList.add("border");
                    modalPriorityColor = "lightpink";
                }
            });
        } else if (mediumKeywords.some(keyword => text.includes(keyword))) {
            suggestedPriority = "medium";
            // Auto-select medium priority color
            allPriorityColors.forEach((colorElem) => {
                colorElem.classList.remove("border");
                if (colorElem.classList.contains("lightblue")) {
                    colorElem.classList.add("border");
                    modalPriorityColor = "lightblue";
                }
            });
        } else if (lowKeywords.some(keyword => text.includes(keyword))) {
            suggestedPriority = "low";
            // Auto-select low priority color
            allPriorityColors.forEach((colorElem) => {
                colorElem.classList.remove("border");
                if (colorElem.classList.contains("lightgreen")) {
                    colorElem.classList.add("border");
                    modalPriorityColor = "lightgreen";
                }
            });
        }

        // Suggest a refined title (simple keyword extraction) - fixed string manipulation
        const words = textareaCont.value.split(/\s+/);
        if (words.length > 10) {
            // Extract key phrases
            const importantWords = words.filter(word => 
                word.length > 4 && 
                !["the", "and", "for", "with", "that", "this"].includes(word.toLowerCase())
            );
            if (importantWords.length > 0) {
                const joinedWords = importantWords.slice(0, 8).join(" ");
                if (joinedWords.length > 0) {
                    suggestedTitle = joinedWords.charAt(0).toUpperCase() + joinedWords.slice(1);
                }
            }
        }

        // Apply suggestions
        textareaCont.value = suggestedTitle;
        
        // Show feedback
        const originalText = aiSuggestBtn.innerHTML;
        aiSuggestBtn.innerHTML = '<i class="fas fa-check"></i> Suggested!';
        aiSuggestBtn.style.background = "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)";
        
        setTimeout(() => {
            aiSuggestBtn.innerHTML = originalText;
            aiSuggestBtn.style.background = "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
        }, 2000);
    });
}

// Create Ticket Function
function createTicket(ticketColor, ticketTask, ticketID, deadline = null) {
    if (!ticketTask || !ticketTask.trim()) {
        alert("Please enter a task description!");
        return;
    }

    if (!mainCont) return;

    let id = ticketID || shortid();
    let ticketCont = document.createElement("div");
    ticketCont.setAttribute("class", "ticket-cont");
    
    // Calculate days remaining if deadline exists - fixed date calculation
    let deadlineHTML = "";
    if (deadline) {
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0); // Normalize to start of day
            const dueDate = new Date(deadline);
            dueDate.setHours(0, 0, 0, 0); // Normalize to start of day
            
            if (isNaN(dueDate.getTime())) {
                // Invalid date, skip deadline display
                deadlineHTML = "";
            } else {
                const diffTime = dueDate - today;
                const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); // Use Math.round instead of Math.ceil
        
                let deadlineClass = "";
                let deadlineText = "";
                
                if (diffDays < 0) {
                    deadlineText = `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''}`;
                    deadlineClass = "urgent";
                } else if (diffDays === 0) {
                    deadlineText = "Due today";
                    deadlineClass = "urgent";
                } else if (diffDays <= 3) {
                    deadlineText = `Due in ${diffDays} day${diffDays !== 1 ? 's' : ''}`;
                    deadlineClass = "due-soon";
                } else {
                    deadlineText = `Due in ${diffDays} days`;
                    deadlineClass = "";
                }
                
                deadlineHTML = `
                    <div class="ticket-deadline ${deadlineClass}">
                        <i class="fas fa-calendar-alt"></i>
                        <span>${deadlineText}</span>
                    </div>
                `;
            }
        } catch (error) {
            console.error("Error calculating deadline:", error);
            deadlineHTML = "";
        }
    }
    
    ticketCont.innerHTML = `
        <div class="ticket-color ${ticketColor}"></div>
        <div class="ticket-id">#${id}</div>
        <div class="task-area">${ticketTask}</div>
        ${deadlineHTML}
        <div class="ticket-lock">
            <i class="fas fa-lock"></i>
        </div>
    `;
    mainCont.appendChild(ticketCont);

    // Create object of ticket and add to array
    if (!ticketID) {
        ticketsArr.push({ ticketColor, ticketTask, ticketID: id, deadline });
        safeLocalStorageSet("jira_tickets", JSON.stringify(ticketsArr));
        updateDashboard();
        // Close modal properly
        if (modalCont) {
            modalCont.style.display = "none";
        }
        addFlag = false;
        setModalToDefault();
        // Remove the ticket we just created and re-filter to show all tickets properly
        ticketCont.remove();
        filterAndDisplayTickets();
        return;
    }
    
    handleRemoval(ticketCont, id);
    handleLock(ticketCont, id);
    handleColor(ticketCont, id);
}

// Update Dashboard
function updateDashboard() {
    const highCount = ticketsArr.filter(t => t.ticketColor === "lightpink").length;
    const mediumCount = ticketsArr.filter(t => t.ticketColor === "lightblue").length;
    const lowCount = ticketsArr.filter(t => t.ticketColor === "lightgreen").length;
    const totalCount = ticketsArr.length;

    const highCountEl = document.getElementById("high-count");
    const mediumCountEl = document.getElementById("medium-count");
    const lowCountEl = document.getElementById("low-count");
    const totalCountEl = document.getElementById("total-count");

    if (highCountEl) highCountEl.textContent = highCount;
    if (mediumCountEl) mediumCountEl.textContent = mediumCount;
    if (lowCountEl) lowCountEl.textContent = lowCount;
    if (totalCountEl) totalCountEl.textContent = totalCount;
}

// Handle Ticket Removal
function handleRemoval(ticket, id) {
    ticket.addEventListener("click", (e) => {
        if (!removeFlag) return;
        if (e.target.closest(".ticket-lock") || e.target.closest(".ticket-color")) return;

        let idx = getTicketIdx(id);
        if (idx === -1) return; // Ticket not found
        ticketsArr.splice(idx, 1);
        safeLocalStorageSet("jira_tickets", JSON.stringify(ticketsArr));
        
        ticket.remove();
        updateDashboard();
        filterAndDisplayTickets();
    });
}

// Handle Ticket Lock
function handleLock(ticket, id) {
    let ticketLockElem = ticket.querySelector(".ticket-lock");
    if (!ticketLockElem) return;
    
    let ticketLock = ticketLockElem.children[0];
    let ticketTaskArea = ticket.querySelector(".task-area");
    
    ticketLock.addEventListener("click", (e) => {
        e.stopPropagation();
        let ticketIdx = getTicketIdx(id);
        if (ticketIdx === -1) return; // Ticket not found

        if (ticketLock.classList.contains(lockClass)) {
            ticketLock.classList.remove(lockClass);
            ticketLock.classList.add(unlockClass);
            ticketTaskArea.setAttribute("contenteditable", "true");
            ticketTaskArea.focus();
        } else {
            ticketLock.classList.remove(unlockClass);
            ticketLock.classList.add(lockClass);
            ticketTaskArea.setAttribute("contenteditable", "false");
        }

        // Use textContent instead of innerText for better compatibility
        const updatedTask = ticketTaskArea.textContent || ticketTaskArea.innerText;
        if (ticketsArr[ticketIdx]) {
            ticketsArr[ticketIdx].ticketTask = updatedTask.trim();
            safeLocalStorageSet("jira_tickets", JSON.stringify(ticketsArr));
        }
    });
}

// Handle Ticket Color Change
function handleColor(ticket, id) {
    let ticketColor = ticket.querySelector(".ticket-color");
    if (!ticketColor) return;
    
    ticketColor.addEventListener("click", (e) => {
        e.stopPropagation();
        let ticketIdx = getTicketIdx(id);
        if (ticketIdx === -1) return; // Ticket not found

        let currentTicketColor = ticketColor.classList[1];
        let currentTicketColorIdx = colors.findIndex((color) => {
            return currentTicketColor === color;
        });
        
        currentTicketColorIdx++;
        let newTicketColorIdx = currentTicketColorIdx % colors.length;
        let newTicketColor = colors[newTicketColorIdx];
        
        ticketColor.classList.remove(currentTicketColor);
        ticketColor.classList.add(newTicketColor);

        if (ticketsArr[ticketIdx]) {
            ticketsArr[ticketIdx].ticketColor = newTicketColor;
            safeLocalStorageSet("jira_tickets", JSON.stringify(ticketsArr));
            updateDashboard();
            filterAndDisplayTickets();
        }
    });
}

// Get Ticket Index - fixed typo
function getTicketIdx(id) {
    let ticketIdx = ticketsArr.findIndex((ticketObj) => {
        return ticketObj.ticketID === id;
    });
    return ticketIdx;
}

// Set Modal to Default
function setModalToDefault() {
    if (!modalCont || !textareaCont || !deadlineInput) return;
    
    modalCont.style.display = "none";
    textareaCont.value = "";
    deadlineInput.value = "";
    modalPriorityColor = colors[colors.length - 1];
    if (allPriorityColors.length > 0) {
        allPriorityColors.forEach((priorityColorElem) => {
            priorityColorElem.classList.remove("border");
        });
        allPriorityColors[allPriorityColors.length - 1].classList.add("border");
    }
}

// Sort by Deadline
if (sortDeadlineBtn) {
    sortDeadlineBtn.addEventListener("click", () => {
        // Sort tickets by deadline
        ticketsArr.sort((a, b) => {
            if (!a.deadline && !b.deadline) return 0;
            if (!a.deadline) return 1;
            if (!b.deadline) return -1;
            return new Date(a.deadline) - new Date(b.deadline);
        });
        
        safeLocalStorageSet("jira_tickets", JSON.stringify(ticketsArr));
        filterAndDisplayTickets();
    });
}

// Sort by Priority
if (sortPriorityBtn) {
    sortPriorityBtn.addEventListener("click", () => {
        // Priority order: high (lightpink) > medium (lightblue) > low (lightgreen) > none (black)
        const priorityOrder = { "lightpink": 0, "lightblue": 1, "lightgreen": 2, "black": 3 };
        
        // Sort tickets by priority
        ticketsArr.sort((a, b) => {
            return (priorityOrder[a.ticketColor] ?? 3) - (priorityOrder[b.ticketColor] ?? 3);
        });
        
        safeLocalStorageSet("jira_tickets", JSON.stringify(ticketsArr));
        filterAndDisplayTickets();
    });
}
