// State Management
let tasks = JSON.parse(localStorage.getItem('smartTasks')) || [];
let currentFilter = 'all';
let editingTaskId = null;

// DOM Elements
const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clearCompleted');
const progressValue = document.getElementById('progressValue');
const progressPercent = document.getElementById('progressPercent');
const completedCount = document.getElementById('completedCount');
const totalCount = document.getElementById('totalCount');

// Priority Selectors
const mainPriorityButtons = document.querySelectorAll('#mainPrioritySelector .priority-toggle');
const modalPriorityButtons = document.querySelectorAll('#modalPrioritySelector .priority-toggle');

// Bootstrap Modal Instance
const editModalEl = document.getElementById('editModal');
const bootstrapEditModal = new bootstrap.Modal(editModalEl);
const editTaskInput = document.getElementById('editTaskInput');
const saveEditBtn = document.getElementById('saveEdit');

// Theme Management
const themeToggle = document.getElementById('themeToggle');
const body = document.body;
const themeIcon = themeToggle.querySelector('i');

function initTheme() {
    const savedTheme = localStorage.getItem('smartTaskTheme') || 'light';
    applyTheme(savedTheme);
}

function applyTheme(theme) {
    if (theme === 'dark') {
        body.setAttribute('data-theme', 'dark');
        themeIcon.className = 'fas fa-sun';
    } else {
        body.removeAttribute('data-theme');
        themeIcon.className = 'fas fa-moon';
    }
    localStorage.setItem('smartTaskTheme', theme);
}

function toggleTheme() {
    const currentTheme = body.hasAttribute('data-theme') ? 'dark' : 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    applyTheme(newTheme);
}

// Initialize
function init() {
    initTheme();
    renderTasks();
    updateStats();
    setupEventListeners();
}

function setupEventListeners() {
    // Theme Toggle
    themeToggle.addEventListener('click', toggleTheme);
    // Add task
    addTaskBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    // Priority Selection (Main)
    mainPriorityButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            mainPriorityButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    // Priority Selection (Modal)
    modalPriorityButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            modalPriorityButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    // Filter switching
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    // Clear completed tasks
    clearCompletedBtn.addEventListener('click', clearCompleted);

    // Save edited task
    saveEditBtn.addEventListener('click', saveEdit);
}

// Helper to get selected priority
function getSelectedPriority(buttons) {
    const activeBtn = Array.from(buttons).find(btn => btn.classList.contains('active'));
    return activeBtn ? activeBtn.dataset.priority : 'medium';
}

function setSelectedPriority(buttons, priority) {
    buttons.forEach(btn => {
        if (btn.dataset.priority === priority) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

// CRUD Operations
function addTask() {
    const text = taskInput.value.trim();
    const priority = getSelectedPriority(mainPriorityButtons);

    if (!text) {
        taskInput.classList.add('is-invalid');
        setTimeout(() => taskInput.classList.remove('is-invalid'), 2000);
        return;
    }

    const newTask = {
        id: Date.now(),
        text: text,
        priority: priority,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask);
    saveToLocalStorage();
    taskInput.value = '';
    
    // Reset priority to medium
    setSelectedPriority(mainPriorityButtons, 'medium');
    
    renderTasks();
    updateStats();
}

// Global functions for inline onclick handlers
window.toggleTask = function(id) {
    tasks = tasks.map(task => 
        task.id === id ? { ...task, completed: !task.completed } : task
    );
    saveToLocalStorage();
    renderTasks();
    updateStats();
};

window.deleteTask = function(id) {
    const taskElement = document.querySelector(`[data-id="${id}"]`);
    if (taskElement) {
        taskElement.style.transform = 'scale(0.8)';
        taskElement.style.opacity = '0';
    }
    
    setTimeout(() => {
        tasks = tasks.filter(task => task.id !== id);
        saveToLocalStorage();
        renderTasks();
        updateStats();
    }, 300);
};

window.openEditModal = function(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editingTaskId = id;
    editTaskInput.value = task.text;
    setSelectedPriority(modalPriorityButtons, task.priority);
    bootstrapEditModal.show();
    
    editModalEl.addEventListener('shown.bs.modal', () => {
        editTaskInput.focus();
    }, { once: true });
};

function saveEdit() {
    const newText = editTaskInput.value.trim();
    const newPriority = getSelectedPriority(modalPriorityButtons);

    if (!newText) return;

    tasks = tasks.map(task => 
        task.id === editingTaskId 
            ? { ...task, text: newText, priority: newPriority } 
            : task
    );

    saveToLocalStorage();
    renderTasks();
    bootstrapEditModal.hide();
    editingTaskId = null;
}

function clearCompleted() {
    if (tasks.some(t => t.completed)) {
        tasks = tasks.filter(task => !task.completed);
        saveToLocalStorage();
        renderTasks();
        updateStats();
    }
}

// Helpers
function saveToLocalStorage() {
    localStorage.setItem('smartTasks', JSON.stringify(tasks));
}

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    
    totalCount.textContent = total;
    completedCount.textContent = completed;

    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    progressPercent.textContent = `${percentage}%`;

    // Update SVG Circle
    const offset = 138 - (138 * percentage) / 100;
    progressValue.style.strokeDashoffset = offset;
}

function renderTasks() {
    let filteredTasks = tasks;
    if (currentFilter === 'active') filteredTasks = tasks.filter(t => !t.completed);
    if (currentFilter === 'completed') filteredTasks = tasks.filter(t => t.completed);

    if (filteredTasks.length === 0) {
        taskList.innerHTML = '';
        emptyState.classList.remove('d-none');
        return;
    }

    emptyState.classList.add('d-none');
    taskList.innerHTML = filteredTasks.map(task => `
        <li class="task-item animate-in ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <div class="checkbox-wrapper me-3" onclick="toggleTask(${task.id})">
                <div class="custom-checkbox">
                    <i class="fas fa-check"></i>
                </div>
            </div>
            <div class="task-content">
                <span class="task-text d-block mb-1">${task.text}</span>
                <span class="tag tag-${task.priority}">${task.priority}</span>
            </div>
            <div class="task-actions d-flex gap-1">
                <button class="action-btn btn-edit" onclick="openEditModal(${task.id})" title="Edit Task">
                    <i class="fas fa-pen-to-square"></i>
                </button>
                <button class="action-btn btn-delete" onclick="deleteTask(${task.id})" title="Delete Task">
                    <i class="fas fa-trash-can"></i>
                </button>
            </div>
        </li>
    `).join('');
}

// Boot
init();
