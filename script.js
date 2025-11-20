// ============================================
// HabitHub - Enhanced Habit Tracker
// Features: localStorage persistence, auth, edit, filters, stats, dark mode
// ============================================

// ============================================
// STATE & STORAGE MANAGEMENT
// ============================================

let currentUserId = null;
let currentUserEmail = null;
let currentFilter = 'all';
let searchQuery = '';
let editingHabitId = null;

// LocalStorage keys
const STORAGE_KEYS = {
    USERS: 'habithub_users',
    CURRENT_USER: 'habithub_current_user',
    DARK_MODE: 'habithub_dark_mode',
    MIGRATED: 'habithub_password_migrated'
};

// ============================================
// LOCALSTORAGE UTILITIES
// ============================================

function saveUsers(users) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

function getUsers() {
    const users = localStorage.getItem(STORAGE_KEYS.USERS);
    return users ? JSON.parse(users) : {};
}

function saveCurrentUser(userId, email) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify({ userId, email }));
}

function getCurrentUser() {
    const user = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return user ? JSON.parse(user) : null;
}

function clearCurrentUser() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
}

function getUserHabits(userId) {
    const users = getUsers();
    return users[userId]?.habits || [];
}

function saveUserHabits(userId, habits) {
    const users = getUsers();
    if (!users[userId]) {
        users[userId] = { habits: [] };
    }
    users[userId].habits = habits;
    saveUsers(users);
}

// ============================================
// PASSWORD HASHING (SHA-256)
// ============================================

async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
}

// ============================================
// DARK MODE MANAGEMENT
// ============================================

function initDarkMode() {
    const darkMode = localStorage.getItem(STORAGE_KEYS.DARK_MODE);
    if (darkMode === 'true') {
        document.documentElement.classList.add('dark-mode');
        updateDarkModeIcon(true);
    }
}

function toggleDarkMode() {
    const isDark = document.documentElement.classList.toggle('dark-mode');
    localStorage.setItem(STORAGE_KEYS.DARK_MODE, isDark);
    updateDarkModeIcon(isDark);
}

function updateDarkModeIcon(isDark) {
    const toggleBtn = document.getElementById('dark-mode-toggle');
    if (toggleBtn) {
        toggleBtn.innerHTML = isDark 
            ? '<svg data-lucide="sun" width="20" height="20"></svg>'
            : '<svg data-lucide="moon" width="20" height="20"></svg>';
        if (typeof lucide !== 'undefined' && lucide.createIcons) {
            lucide.createIcons();
        }
    }
}

// ============================================
// DOM ELEMENT REFERENCES
// ============================================

const loadingSpinner = document.getElementById('loading-spinner');
const authContainer = document.getElementById('auth-container');
const appContainer = document.getElementById('app-container');
const userEmailDisplay = document.getElementById('user-email-display');
const logoutButton = document.getElementById('logout-button');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const addHabitForm = document.getElementById('add-habit-form');
const newHabitName = document.getElementById('new-habit-name');
const habitList = document.getElementById('habit-list');
const noHabitsMessage = document.getElementById('no-habits-message');
const messageBox = document.getElementById('message-box');
const confirmModal = document.getElementById('confirm-modal');
const confirmTitle = document.getElementById('confirm-title');
const confirmMessage = document.getElementById('confirm-message');
const confirmCancel = document.getElementById('confirm-cancel');
const confirmOk = document.getElementById('confirm-ok');
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const editHabitName = document.getElementById('edit-habit-name');
const editCancel = document.getElementById('edit-cancel');
const searchInput = document.getElementById('search-input');
const filterAll = document.getElementById('filter-all');
const filterCompleted = document.getElementById('filter-completed');
const filterPending = document.getElementById('filter-pending');
const filterStreak = document.getElementById('filter-streak');

// Auth elements
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const registerEmail = document.getElementById('register-email');
const registerPassword = document.getElementById('register-password');

// Stats elements
const statTotal = document.getElementById('stat-total');
const statCompleted = document.getElementById('stat-completed');
const statLongest = document.getElementById('stat-longest');
const statCompletion = document.getElementById('stat-completion');

// ============================================
// UTILITY FUNCTIONS
// ============================================

function showMessage(message, isError = false) {
    messageBox.textContent = message;
    messageBox.className = 'message-box show';
    if (isError) {
        messageBox.classList.add('error');
    }
    setTimeout(() => {
        messageBox.classList.remove('show');
    }, 3000);
}

function showConfirm(title, message) {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmModal.classList.remove('hidden');
    setTimeout(() => confirmModal.classList.add('show'), 10);

    return new Promise((resolve) => {
        const handleCancel = () => {
            confirmModal.classList.remove('show');
            setTimeout(() => confirmModal.classList.add('hidden'), 300);
            resolve(false);
        };
        const handleOk = () => {
            confirmModal.classList.remove('show');
            setTimeout(() => confirmModal.classList.add('hidden'), 300);
            resolve(true);
        };
        
        confirmCancel.onclick = handleCancel;
        confirmOk.onclick = handleOk;
    });
}

function getYYYYMMDD(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function isConsecutive(dateStr1, dateStr2) {
    try {
        const date1 = new Date(dateStr1 + "T00:00:00");
        const date2 = new Date(dateStr2 + "T00:00:00");
        const diff = date2.getTime() - date1.getTime();
        return diff === 86400000;
    } catch (e) {
        return false;
    }
}

function getMilestoneClass(streak) {
    if (streak >= 100) return 'milestone-100';
    if (streak >= 30) return 'milestone-30';
    if (streak >= 10) return 'milestone-10';
    if (streak >= 5) return 'milestone-5';
    return '';
}

// ============================================
// AUTHENTICATION SYSTEM
// ============================================

function switchToLogin() {
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    tabLogin.classList.add('text-blue-600', 'border-b-2', 'border-blue-600');
    tabLogin.classList.remove('tab-inactive');
    tabRegister.classList.remove('text-blue-600', 'border-b-2', 'border-blue-600');
    tabRegister.classList.add('tab-inactive');
}

function switchToRegister() {
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    tabRegister.classList.add('text-blue-600', 'border-b-2', 'border-blue-600');
    tabRegister.classList.remove('tab-inactive');
    tabLogin.classList.remove('text-blue-600', 'border-b-2', 'border-blue-600');
    tabLogin.classList.add('tab-inactive');
}

async function handleLogin(e) {
    e.preventDefault();
    const email = loginEmail.value.trim().toLowerCase();
    const password = loginPassword.value;

    await migratePlaintextPasswords();

    const users = getUsers();
    const userEntry = Object.entries(users).find(([_, user]) => user.email === email);

    if (!userEntry) {
        showMessage('User not found. Please register.', true);
        return;
    }

    const [userId, userData] = userEntry;
    const hashedPassword = await hashPassword(password);
    
    if (userData.passwordHash !== hashedPassword) {
        showMessage('Incorrect password.', true);
        return;
    }

    currentUserId = userId;
    currentUserEmail = email;
    saveCurrentUser(userId, email);
    
    showApp();
    showMessage('Welcome back!', false);
}

async function handleRegister(e) {
    e.preventDefault();
    const email = registerEmail.value.trim().toLowerCase();
    const password = registerPassword.value;

    if (password.length < 6) {
        showMessage('Password must be at least 6 characters.', true);
        return;
    }

    const users = getUsers();
    const existingUser = Object.values(users).find(user => user.email === email);

    if (existingUser) {
        showMessage('Email already registered. Please login.', true);
        return;
    }

    const passwordHash = await hashPassword(password);
    const userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    users[userId] = {
        email: email,
        passwordHash: passwordHash,
        habits: []
    };
    saveUsers(users);

    currentUserId = userId;
    currentUserEmail = email;
    saveCurrentUser(userId, email);

    showApp();
    showMessage('Account created successfully!', false);
}

function handleLogout() {
    clearCurrentUser();
    currentUserId = null;
    currentUserEmail = null;
    
    authContainer.classList.remove('hidden');
    appContainer.classList.add('hidden');
    
    loginEmail.value = '';
    loginPassword.value = '';
    registerEmail.value = '';
    registerPassword.value = '';
    
    showMessage('Logged out successfully.', false);
}

function showApp() {
    authContainer.classList.add('hidden');
    appContainer.classList.remove('hidden');
    userEmailDisplay.textContent = currentUserEmail;
    
    loadHabits();
    updateStats();
}

async function migratePlaintextPasswords() {
    if (localStorage.getItem(STORAGE_KEYS.MIGRATED) === 'true') {
        return;
    }
    
    const users = getUsers();
    let migrated = false;
    
    for (const [userId, userData] of Object.entries(users)) {
        if (userData.password && !userData.passwordHash) {
            const hashedPassword = await hashPassword(userData.password);
            userData.passwordHash = hashedPassword;
            delete userData.password;
            migrated = true;
        }
    }
    
    if (migrated) {
        saveUsers(users);
    }
    
    localStorage.setItem(STORAGE_KEYS.MIGRATED, 'true');
}

async function checkAuth() {
    await migratePlaintextPasswords();
    
    const user = getCurrentUser();
    if (user) {
        currentUserId = user.userId;
        currentUserEmail = user.email;
        showApp();
    } else {
        authContainer.classList.remove('hidden');
        appContainer.classList.add('hidden');
    }
    loadingSpinner.classList.add('hidden');
}

// ============================================
// HABIT MANAGEMENT
// ============================================

function loadHabits() {
    if (!currentUserId) return;
    renderHabitList();
}

function getFilteredHabits() {
    const habits = getUserHabits(currentUserId);
    const todayStr = getYYYYMMDD(new Date());
    
    let filtered = habits;

    // Apply search filter
    if (searchQuery) {
        filtered = filtered.filter(habit => 
            habit.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }

    // Apply category filter
    switch (currentFilter) {
        case 'completed':
            filtered = filtered.filter(h => h.lastCompleted === todayStr);
            break;
        case 'pending':
            filtered = filtered.filter(h => h.lastCompleted !== todayStr);
            break;
        case 'streak':
            filtered = filtered.filter(h => h.currentStreak > 5);
            break;
        case 'all':
        default:
            break;
    }

    return filtered;
}

function renderHabitList() {
    habitList.innerHTML = '';
    const habits = getFilteredHabits();
    
    if (habits.length === 0) {
        noHabitsMessage.classList.remove('hidden');
        habitList.classList.add('hidden');
    } else {
        noHabitsMessage.classList.add('hidden');
        habitList.classList.remove('hidden');
        
        const sortedHabits = [...habits].sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );
        
        sortedHabits.forEach((habit) => {
            renderHabit(habit);
        });
    }
    
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
        lucide.createIcons();
    }
}

function renderHabit(habit) {
    const todayStr = getYYYYMMDD(new Date());
    const isCompletedToday = habit.lastCompleted === todayStr;
    const milestoneClass = getMilestoneClass(habit.currentStreak);

    const habitEl = document.createElement('div');
    habitEl.className = `habit-card bg-white p-5 rounded-xl card-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300 hover:shadow-lg ${milestoneClass}`;
    habitEl.dataset.id = habit.id;

    const infoEl = document.createElement('div');
    infoEl.className = 'flex-grow';
    
    const streakBadge = habit.currentStreak >= 5 
        ? `<span class="streak-badge ml-2 px-2 py-1 text-xs font-bold rounded-full">${habit.currentStreak} 🔥</span>` 
        : '';
    
    infoEl.innerHTML = `
        <h3 class="habit-title text-xl font-semibold">${escapeHtml(habit.name)}${streakBadge}</h3>
        <div class="flex items-center gap-6 mt-3 text-sm habit-stats">
            <div class="flex items-center gap-2">
                <svg data-lucide="flame" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${habit.currentStreak > 0 ? '#f97316' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path></svg>
                <span>Current: <strong class="text-lg font-bold ${habit.currentStreak > 0 ? 'text-orange-500' : ''}">${habit.currentStreak}</strong></span>
            </div>
            <div class="flex items-center gap-2">
                <svg data-lucide="trophy" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${habit.longestStreak > 0 ? '#eab308' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.87 18.77 7.01 19 6 19c-1.01 0-1.87-.23-2.97-.79-.5-.23-.97-.66-.97-1.21v-2.34"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.13 18.77 16.99 19 18 19c1.01 0 1.87-.23 2.97-.79.5-.23.97-.66.97-1.21v-2.34"></path><path d="M18 9H6v1.5c0 1.47 1.76 2.5 6 2.5s6-1.03 6-2.5V9Z"></path></svg>
                <span>Longest: <strong class="text-lg font-bold ${habit.longestStreak > 0 ? 'text-yellow-500' : ''}">${habit.longestStreak}</strong></span>
            </div>
        </div>
    `;

    const actionsEl = document.createElement('div');
    actionsEl.className = 'flex w-full sm:w-auto flex-shrink-0 gap-2';

    const completeBtn = document.createElement('button');
    completeBtn.innerHTML = isCompletedToday 
        ? `<svg data-lucide="check-check" width="18" height="18"></svg> <span>Done!</span>`
        : `<svg data-lucide="check" width="18" height="18"></svg> <span>Complete</span>`;
    
    completeBtn.className = isCompletedToday
        ? 'habit-btn-done flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium cursor-not-allowed'
        : 'habit-btn-complete flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium btn-hover transition duration-300';
    
    if (isCompletedToday) {
        completeBtn.disabled = true;
    } else {
        completeBtn.onclick = () => completeHabit(habit.id);
    }

    const editBtn = document.createElement('button');
    editBtn.innerHTML = `<svg data-lucide="edit" width="18" height="18"></svg>`;
    editBtn.className = 'habit-btn-edit flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium transition duration-300 btn-hover';
    editBtn.onclick = () => openEditModal(habit);

    const deleteBtn = document.createElement('button');
    deleteBtn.innerHTML = `<svg data-lucide="trash-2" width="18" height="18"></svg>`;
    deleteBtn.className = 'habit-btn-delete flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium transition duration-300 btn-hover';
    deleteBtn.onclick = () => deleteHabit(habit);

    actionsEl.appendChild(completeBtn);
    actionsEl.appendChild(editBtn);
    actionsEl.appendChild(deleteBtn);

    habitEl.appendChild(infoEl);
    habitEl.appendChild(actionsEl);

    habitList.appendChild(habitEl);
}

function addHabit(e) {
    e.preventDefault();
    const habitName = newHabitName.value.trim();

    if (!habitName || !currentUserId) return;

    const habits = getUserHabits(currentUserId);
    const newHabit = {
        id: crypto.randomUUID(),
        name: habitName,
        createdAt: new Date().toISOString(),
        lastCompleted: null,
        currentStreak: 0,
        longestStreak: 0
    };
    
    habits.push(newHabit);
    saveUserHabits(currentUserId, habits);
    
    renderHabitList();
    updateStats();
    
    const habitEl = document.querySelector(`[data-id="${newHabit.id}"]`);
    if (habitEl) {
        habitEl.classList.add('habit-add-animation');
    }
    
    showMessage('Habit added!', false);
    newHabitName.value = '';
}

function completeHabit(habitId) {
    if (!currentUserId) return;

    const todayStr = getYYYYMMDD(new Date());
    const habits = getUserHabits(currentUserId);
    const habit = habits.find(h => h.id === habitId);
    
    if (!habit) return;
    if (habit.lastCompleted === todayStr) return;

    let newCurrentStreak = habit.currentStreak;
    let newLongestStreak = habit.longestStreak;
    const lastCompletedStr = habit.lastCompleted;

    if (lastCompletedStr && isConsecutive(lastCompletedStr, todayStr)) {
        newCurrentStreak++;
    } else {
        newCurrentStreak = 1;
    }

    if (newCurrentStreak > newLongestStreak) {
        newLongestStreak = newCurrentStreak;
    }

    habit.lastCompleted = todayStr;
    habit.currentStreak = newCurrentStreak;
    habit.longestStreak = newLongestStreak;

    saveUserHabits(currentUserId, habits);
    
    const habitEl = document.querySelector(`[data-id="${habitId}"]`);
    if (habitEl) {
        habitEl.classList.add('habit-complete-animation');
        setTimeout(() => {
            renderHabitList();
            updateStats();
        }, 300);
    } else {
        renderHabitList();
        updateStats();
    }
    
    if (newCurrentStreak === 5 || newCurrentStreak === 10 || newCurrentStreak === 30 || newCurrentStreak === 100) {
        showMessage(`🎉 Milestone! ${newCurrentStreak}-day streak on '${habit.name}'!`, false);
    } else {
        showMessage(`Great job on '${habit.name}'!`, false);
    }
}

async function deleteHabit(habit) {
    if (!currentUserId) return;

    const confirmed = await showConfirm(
        'Delete Habit', 
        `Are you sure you want to delete "${habit.name}"? This cannot be undone.`
    );

    if (confirmed) {
        const habitEl = document.querySelector(`[data-id="${habit.id}"]`);
        if (habitEl) {
            habitEl.classList.add('habit-delete-animation');
            setTimeout(() => {
                const habits = getUserHabits(currentUserId);
                const updatedHabits = habits.filter(h => h.id !== habit.id);
                saveUserHabits(currentUserId, updatedHabits);
                renderHabitList();
                updateStats();
                showMessage('Habit deleted.', false);
            }, 300);
        } else {
            const habits = getUserHabits(currentUserId);
            const updatedHabits = habits.filter(h => h.id !== habit.id);
            saveUserHabits(currentUserId, updatedHabits);
            renderHabitList();
            updateStats();
            showMessage('Habit deleted.', false);
        }
    }
}

// ============================================
// EDIT FUNCTIONALITY
// ============================================

function openEditModal(habit) {
    editingHabitId = habit.id;
    editHabitName.value = habit.name;
    editModal.classList.remove('hidden');
    setTimeout(() => editModal.classList.add('show'), 10);
    editHabitName.focus();
}

function closeEditModal() {
    editModal.classList.remove('show');
    setTimeout(() => editModal.classList.add('hidden'), 300);
    editingHabitId = null;
    editHabitName.value = '';
}

function handleEdit(e) {
    e.preventDefault();
    if (!currentUserId || !editingHabitId) return;

    const newName = editHabitName.value.trim();
    if (!newName) return;

    const habits = getUserHabits(currentUserId);
    const habit = habits.find(h => h.id === editingHabitId);
    
    if (habit) {
        habit.name = newName;
        saveUserHabits(currentUserId, habits);
        renderHabitList();
        showMessage('Habit updated!', false);
    }
    
    closeEditModal();
}

// ============================================
// FILTER & SEARCH
// ============================================

function setFilter(filter) {
    currentFilter = filter;
    
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const activeBtn = {
        'all': filterAll,
        'completed': filterCompleted,
        'pending': filterPending,
        'streak': filterStreak
    }[filter];
    
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
    
    renderHabitList();
}

function handleSearch(e) {
    searchQuery = e.target.value.trim();
    renderHabitList();
}

// ============================================
// STATISTICS
// ============================================

function updateStats() {
    if (!currentUserId) return;

    const habits = getUserHabits(currentUserId);
    const todayStr = getYYYYMMDD(new Date());
    
    const totalHabits = habits.length;
    const completedToday = habits.filter(h => h.lastCompleted === todayStr).length;
    const longestStreak = habits.length > 0 
        ? Math.max(...habits.map(h => h.longestStreak)) 
        : 0;
    const completionRate = totalHabits > 0 
        ? Math.round((completedToday / totalHabits) * 100) 
        : 0;

    statTotal.textContent = totalHabits;
    statCompleted.textContent = completedToday;
    statLongest.textContent = longestStreak;
    statCompletion.textContent = completionRate + '%';
}

// ============================================
// UTILITY: HTML ESCAPE
// ============================================

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// EVENT LISTENERS
// ============================================

tabLogin.addEventListener('click', switchToLogin);
tabRegister.addEventListener('click', switchToRegister);
loginForm.addEventListener('submit', handleLogin);
registerForm.addEventListener('submit', handleRegister);
logoutButton.addEventListener('click', handleLogout);
darkModeToggle.addEventListener('click', toggleDarkMode);
addHabitForm.addEventListener('submit', addHabit);
editForm.addEventListener('submit', handleEdit);
editCancel.addEventListener('click', closeEditModal);
searchInput.addEventListener('input', handleSearch);
filterAll.addEventListener('click', () => setFilter('all'));
filterCompleted.addEventListener('click', () => setFilter('completed'));
filterPending.addEventListener('click', () => setFilter('pending'));
filterStreak.addEventListener('click', () => setFilter('streak'));

// ============================================
// INITIALIZATION
// ============================================

initDarkMode();
checkAuth();
