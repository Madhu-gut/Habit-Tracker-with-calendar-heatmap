// Habit Tracker with Calendar Heatmap - JavaScript

// Data storage
let habits = JSON.parse(localStorage.getItem('habits')) || [];
let completions = JSON.parse(localStorage.getItem('completions')) || {};

// DOM Elements
const habitForm = document.getElementById('habitForm');
const habitInput = document.getElementById('habitInput');
const habitsList = document.getElementById('habitsList');
const heatmapContainer = document.getElementById('heatmap');
const heatmapMonths = document.getElementById('heatmapMonths');

// Stats elements
const totalHabitsEl = document.getElementById('totalHabits');
const currentStreakEl = document.getElementById('currentStreak');
const longestStreakEl = document.getElementById('longestStreak');
const completionRateEl = document.getElementById('completionRate');

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    renderHabits();
    renderHeatmap();
    updateStats();
});

// Add new habit
habitForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const habitName = habitInput.value.trim();
    if (!habitName) return;
    
    const newHabit = {
        id: Date.now(),
        name: habitName,
        createdAt: new Date().toISOString()
    };
    
    habits.push(newHabit);
    saveData();
    renderHabits();
    renderHeatmap();
    updateStats();
    
    habitInput.value = '';
});

// Delete habit
function deleteHabit(habitId) {
    habits = habits.filter(habit => habit.id !== habitId);
    
    // Remove completions for this habit
    Object.keys(completions).forEach(date => {
        if (completions[date]) {
            completions[date] = completions[date].filter(id => id !== habitId);
            if (completions[date].length === 0) {
                delete completions[date];
            }
        }
    });
    
    saveData();
    renderHabits();
    renderHeatmap();
    updateStats();
}

// Toggle habit completion for today
function toggleHabitCompletion(habitId) {
    const today = getTodayDate();
    
    if (!completions[today]) {
        completions[today] = [];
    }
    
    const index = completions[today].indexOf(habitId);
    
    if (index === -1) {
        completions[today].push(habitId);
    } else {
        completions[today].splice(index, 1);
    }
    
    saveData();
    renderHabits();
    renderHeatmap();
    updateStats();
}

// Render habits list
function renderHabits() {
    if (habits.length === 0) {
        habitsList.innerHTML = `
            <div class="empty-habits">
                <p>No habits yet. Add your first habit above!</p>
            </div>
        `;
        return;
    }
    
    const today = getTodayDate();
    const todayCompletions = completions[today] || [];
    
    habitsList.innerHTML = habits.map(habit => {
        const isCompleted = todayCompletions.includes(habit.id);
        const streak = calculateStreak(habit.id);
        
        return `
            <div class="habit-item">
                <div class="habit-info">
                    <input 
                        type="checkbox" 
                        class="habit-checkbox"
                        ${isCompleted ? 'checked' : ''}
                        onchange="toggleHabitCompletion(${habit.id})"
                    >
                    <span class="habit-name ${isCompleted ? 'completed' : ''}">${escapeHtml(habit.name)}</span>
                </div>
                <div class="habit-right">
                    ${streak > 0 ? `
                        <div class="habit-streak">
                            <span class="streak-fire">🔥</span>
                            <span>${streak} day${streak > 1 ? 's' : ''}</span>
                        </div>
                    ` : ''}
                    <button class="delete-btn" onclick="deleteHabit(${habit.id})">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

// Render calendar heatmap
function renderHeatmap() {
    const days = getLast365Days();
    const tooltip = createTooltip();
    
    heatmapContainer.innerHTML = days.map(day => {
        const dateStr = formatDate(day);
        const completedCount = getCompletionCountForDate(dateStr);
        const level = getHeatmapLevel(completedCount);
        
        return `
            <div 
                class="heatmap-day ${level}"
                data-date="${dateStr}"
                data-count="${completedCount}"
                onmouseenter="showTooltip(event, '${dateStr}', ${completedCount})"
                onmouseleave="hideTooltip()"
            ></div>
        `;
    }).join('');
    
    renderMonthLabels(days);
}

// Render month labels
function renderMonthLabels(days) {
    const months = {};
    
    days.forEach(day => {
        const month = day.toLocaleString('default', { month: 'short' });
        if (!months[month]) {
            months[month] = true;
        }
    });
    
    heatmapMonths.innerHTML = Object.keys(months).map(month => 
        `<span class="month-label">${month}</span>`
    ).join('');
}

// Get completion count for a specific date
function getCompletionCountForDate(dateStr) {
    if (!completions[dateStr]) return 0;
    return completions[dateStr].length;
}

// Get heatmap level based on completion count
function getHeatmapLevel(count) {
    if (count === 0) return 'empty';
    if (habits.length === 0) return 'empty';
    
    const percentage = count / habits.length;
    
    if (percentage <= 0.25) return 'level-1';
    if (percentage <= 0.5) return 'level-2';
    if (percentage <= 0.75) return 'level-3';
    return 'level-4';
}

// Calculate streak for a habit
function calculateStreak(habitId) {
    let streak = 0;
    const today = new Date();
    
    for (let i = 0; i < 365; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = formatDate(date);
        
        if (completions[dateStr] && completions[dateStr].includes(habitId)) {
            streak++;
        } else if (i > 0) {
            break;
        }
    }
    
    return streak;
}

// Calculate current streak (all habits completed)
function calculateCurrentStreak() {
    let streak = 0;
    const today = new Date();
    
    for (let i = 0; i < 365; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = formatDate(date);
        
        const completedCount = completions[dateStr] ? completions[dateStr].length : 0;
        
        if (completedCount > 0 && completedCount >= habits.length && habits.length > 0) {
            streak++;
        } else if (i > 0) {
            break;
        }
    }
    
    return streak;
}

// Calculate longest streak
function calculateLongestStreak() {
    let longestStreak = 0;
    let currentStreak = 0;
    const days = getLast365Days();
    
    days.forEach(day => {
        const dateStr = formatDate(day);
        const completedCount = completions[dateStr] ? completions[dateStr].length : 0;
        
        if (completedCount > 0 && completedCount >= habits.length && habits.length > 0) {
            currentStreak++;
            longestStreak = Math.max(longestStreak, currentStreak);
        } else {
            currentStreak = 0;
        }
    });
    
    return longestStreak;
}

// Calculate completion rate
function calculateCompletionRate() {
    if (habits.length === 0) return 0;
    
    let totalPossible = 0;
    let totalCompleted = 0;
    const days = getLast365Days();
    
    days.forEach(day => {
        const dateStr = formatDate(day);
        totalPossible += habits.length;
        
        if (completions[dateStr]) {
            totalCompleted += completions[dateStr].length;
        }
    });
    
    if (totalPossible === 0) return 0;
    return Math.round((totalCompleted / totalPossible) * 100);
}

// Update statistics
function updateStats() {
    totalHabitsEl.textContent = habits.length;
    currentStreakEl.textContent = calculateCurrentStreak();
    longestStreakEl.textContent = calculateLongestStreak();
    completionRateEl.textContent = calculateCompletionRate() + '%';
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('habits', JSON.stringify(habits));
    localStorage.setItem('completions', JSON.stringify(completions));
}

// Helper functions
function getTodayDate() {
    return formatDate(new Date());
}

function formatDate(date) {
    return date.toISOString().split('T')[0];
}

function getLast365Days() {
    const days = [];
    const today = new Date();
    
    for (let i = 364; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        days.push(date);
    }
    
    return days;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function createTooltip() {
    let tooltip = document.querySelector('.heatmap-tooltip');
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.className = 'heatmap-tooltip';
        tooltip.style.display = 'none';
        document.body.appendChild(tooltip);
    }
    return tooltip;
}

function showTooltip(event, date, count) {
    const tooltip = createTooltip();
    const dateObj = new Date(date);
    const formattedDate = dateObj.toLocaleDateString('en-US', { 
        weekday: 'short',
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
    
    tooltip.textContent = `${count} completion${count !== 1 ? 's' : ''} on ${formattedDate}`;
    tooltip.style.display = 'block';
    
    const rect = event.target.getBoundingClientRect();
    tooltip.style.left = rect.left + 'px';
    tooltip.style.top = (rect.top - 40) + 'px';
}

function hideTooltip() {
    const tooltip = document.querySelector('.heatmap-tooltip');
    if (tooltip) {
        tooltip.style.display = 'none';
    }
}

// Make functions globally available
window.toggleHabitCompletion = toggleHabitCompletion;
window.deleteHabit = deleteHabit;
window.showTooltip = showTooltip;
window.hideTooltip = hideTooltip;
