# HabitHub - Habit Tracker

## Overview

HabitHub is a client-side habit tracking application that allows users to create, manage, and track their daily habits. The application features user authentication, habit streak tracking, filtering capabilities, dark mode support, and comprehensive statistics. All data is persisted using browser localStorage, making this a fully functional frontend application without backend dependencies.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack**
- Pure vanilla JavaScript (ES6+) for application logic
- HTML5 for structure
- CSS3 with CSS custom properties for theming
- Tailwind CSS (CDN) for utility-first styling
- Lucide icons for UI iconography
- Inter font family from Google Fonts

**Component Structure**
The application follows a single-page application (SPA) pattern with two main views:
1. Authentication view (login/register)
2. Main application view (habit management dashboard)

View switching is handled through DOM manipulation (show/hide) rather than routing, keeping the architecture simple and suitable for a client-side only application.

**State Management**
Global application state is managed through module-level variables:
- `currentUserId`: Tracks the authenticated user
- `currentUserEmail`: Stores user's email for display
- `currentFilter`: Active habit filter ('all', 'completed', 'pending', 'streak')
- `searchQuery`: Current search text
- `editingHabitId`: Tracks which habit is being edited

This simple state management approach is appropriate for the application's scope and avoids the complexity of state management libraries.

### Data Storage Solution

**LocalStorage Architecture**
The application uses browser localStorage as its sole data persistence layer with a structured key-value approach:

- `habithub_users`: JSON object storing all user accounts (email, hashed passwords, habits)
- `habithub_current_user`: JSON object with current session info (userId, email)
- `habithub_dark_mode`: Boolean for theme preference
- `habithub_password_migrated`: Migration flag for password security updates

**Data Structure**
Users object format:
```javascript
{
  [userId]: {
    email: string,
    passwordHash: string (SHA-256 hashed),
    habits: [
      {
        id: string,
        name: string,
        createdAt: ISO timestamp,
        lastCompleted: ISO date string | null,
        currentStreak: number,
        longestStreak: number
      }
    ]
  }
}
```

**Design Rationale**
- LocalStorage chosen for zero-backend deployment and instant persistence
- JSON serialization provides structured data with complex nesting support
- User-keyed data structure enables multi-user support in single browser
- Migration flag pattern allows for future data structure updates

**Limitations & Tradeoffs**
- Data scoped to single browser (no cross-device sync)
- Storage limit typically ~5-10MB across all localStorage
- No server-side validation or backup
- Data visible in browser dev tools (security consideration)

### Authentication & Security

**Authentication Mechanism**
Email/password authentication implemented entirely client-side:
- Email serves as unique identifier
- Passwords hashed using SHA-256 via Web Crypto API before storage
- Session persists via `habithub_current_user` localStorage entry
- Logout clears session data
- Automatic migration of legacy plaintext passwords on first login

**Security Approach**
- SHA-256 one-way hashing prevents password recovery from localStorage
- Migration flag (`habithub_password_migrated`) prevents repeated migration operations
- No plaintext passwords ever persisted to storage
- Session-based authentication (no tokens required for client-side app)

**Tradeoffs**
- Client-side only (no server validation or session management)
- No password reset mechanism (would require email integration)
- localStorage visible in dev tools (acceptable for personal habit tracker)
- No per-user salt for hashes (could be added for additional security)

### UI/UX Architecture

**Theming System**
CSS custom properties (variables) enable dynamic theming:
- Light/dark mode toggle
- Consistent color palette across components
- `.dark-mode` class on HTML element switches entire theme
- Theme preference persisted in localStorage

**Responsive Design**
- Mobile-first approach with Tailwind utilities
- Flexible layouts using flexbox
- Max-width containers (max-w-md for auth, max-w-4xl for app)
- Responsive spacing and typography

**User Feedback Patterns**
- Loading spinner for async operations simulation
- Toast messages for action confirmation
- Modal dialogs for destructive actions (delete confirmations)
- Visual state indicators (streak counts, completion status)

### Feature Architecture

**Habit Management**
- CRUD operations: Create, Read, Update, Delete habits
- Inline editing mode with toggle UI
- Habit completion tracking with date stamps
- Automatic streak calculation (current and longest)

**Filtering & Search**
- Filter by status: all, completed today, pending today, streak > 5
- Real-time text search across habit names
- Combined filtering (search + status filter)
- Instant UI updates on filter changes

**Statistics Dashboard**
- Total habits count
- Completed today count
- Longest streak across all habits
- Completion percentage (today)
- Rendered as live-updating statistics cards

**Streak Logic**
- Current streak: consecutive days from today backwards
- Longest streak: maximum consecutive days in habit history
- Completion counts only once per calendar day (timezone-safe with YYYY-MM-DD format)
- Streak breaks if a day is missed
- Visual milestone highlights for 5, 10, 30, and 100-day streaks

**Edit Functionality**
- Modal-based habit name editing
- Preserves all habit data (streaks, completion history)
- Clean UX with cancel/save options

**Animations & Visual Polish**
- Smooth add/complete/delete animations
- Streak milestone badges with glow effect
- Dark mode with seamless transitions
- Hover effects on interactive elements
- Reduced motion support for accessibility

## External Dependencies

### CDN Resources

**Tailwind CSS** (`https://cdn.tailwindcss.com`)
- Utility-first CSS framework
- Used for rapid UI development and consistent styling
- JIT (Just-In-Time) compilation via CDN
- No build process required

**Lucide Icons** (`https://unpkg.com/lucide@latest/dist/lucide.min.js`)
- Icon library for UI elements
- Loaded via unpkg CDN
- SVG-based icons for crisp rendering at any size
- Initialized via `lucide.createIcons()` after DOM load

**Google Fonts** (`https://fonts.googleapis.com/css2?family=Inter`)
- Inter typeface for clean, modern typography
- Weights: 400, 500, 600, 700
- Preconnect optimization for faster font loading

### Browser APIs

**localStorage API**
- Primary data persistence mechanism
- Synchronous key-value storage
- Automatic string serialization (JSON.stringify/parse for objects)

**Date API**
- Habit completion timestamps
- Streak calculations
- ISO 8601 format for consistency

### No Backend Services
This application is entirely client-side with no server communication, API integrations, or database connections. All functionality is self-contained within the browser environment.
