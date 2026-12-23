/* ============================================================
   StudyFlow – University Student Planner
   script.js  |  Vanilla JS (ES6+)  |  No dependencies
   ============================================================ */

'use strict';

/* ============================================================
   SECTION 1 – STATE & LOCALSTORAGE
   ============================================================ */

const STORAGE_KEYS = {
  courses:       'sf_courses',
  timetable:     'sf_timetable',
  assignments:   'sf_assignments',
  examinations:  'sf_examinations',
  tasks:         'sf_tasks',
  calendarEvents:'sf_calendarEvents',
  goals:         'sf_goals',
  activities:    'sf_activities',
  settings:      'sf_settings',
};

const DEFAULT_SETTINGS = { displayName: '', theme: 'light' };

const AppState = {
  courses:        [],
  timetable:      [],
  assignments:    [],
  examinations:   [],
  tasks:          [],
  calendarEvents: [],
  goals:          [],
  activities:     [],
  settings:       { ...DEFAULT_SETTINGS },
};

function loadState() {
  const arrKeys = ['courses','timetable','assignments','examinations','tasks','calendarEvents','goals','activities'];
  arrKeys.forEach(key => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS[key]);
      AppState[key] = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(AppState[key])) AppState[key] = [];
    } catch {
      AppState[key] = [];
    }
  });
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    AppState.settings = raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    AppState.settings = { ...DEFAULT_SETTINGS };
  }
}

function saveState() {
  const arrKeys = ['courses','timetable','assignments','examinations','tasks','calendarEvents','goals','activities'];
  arrKeys.forEach(key => {
    try { localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(AppState[key])); } catch {}
  });
  try { localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(AppState.settings)); } catch {}
}

function initState() {
  loadState();
  applyTheme(AppState.settings.theme);
  renderDashboard();
}


/* ============================================================
   SECTION 2 – THEME
   ============================================================ */

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  AppState.settings.theme = theme;

  // Sidebar theme button text: show the action the user can take (opposite of current theme)
  const sidebarThemeLabel = document.querySelector('#theme-toggle-sidebar .nav-label');
  if (sidebarThemeLabel) sidebarThemeLabel.textContent = theme === 'dark' ? 'Light Mode' : 'Dark Mode';

  // Sidebar icon swap
  updateThemeIcon('theme-icon-sidebar', theme);
  updateThemeIcon('theme-icon-mobile',  theme);

  // Settings toggle
  const settingsToggle = document.getElementById('theme-toggle-settings');
  if (settingsToggle) settingsToggle.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
}

function updateThemeIcon(elementId, theme) {
  const el = document.getElementById(elementId);
  if (!el) return;
  if (theme === 'dark') {
    el.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  } else {
    el.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="5" stroke="currentColor" stroke-width="2"/>
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }
}

function toggleTheme() {
  const next = AppState.settings.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  saveState();
}


/* ============================================================
   SECTION 3 – NAVIGATION
   ============================================================ */

const PAGE_TITLES = {
  dashboard:    'Dashboard',
  courses:      'My Courses',
  timetable:    'Timetable',
  assignments:  'Assignments',
  examinations: 'Examinations',
  tasks:        'Study Tasks',
  calendar:     'Calendar',
  goals:        'Study Goals',
  progress:     'Progress',
  settings:     'Settings',
  gpa:          'GPA Calculator',
  tracker:      'Study Tracker',
};

const PAGE_RENDERERS = {
  dashboard:    renderDashboard,
  courses:      () => renderCourses(),
  timetable:    renderTimetable,
  assignments:  () => { populateAssignmentCourseFilter(); applyAssignmentFilters(); },
  examinations: () => { populateExamCourseFilter(); renderExaminations(); },
  tasks:        () => { renderTasks(); updateDailyProgress(); },
  calendar:     renderCalendar,
  goals:        () => renderGoals(),
  progress:     renderProgress,
  settings:     renderSettings,
  gpa:          () => { if (!gpaInitialized) { initGpaCalculator(); gpaInitialized = true; } renderGpaTable(); },
  tracker:      () => renderTrackerPage(),
};

function showPage(pageId) {
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(pageId);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-link').forEach(a => {
    const isActive = a.dataset.page === pageId;
    a.classList.toggle('active', isActive);
    a.setAttribute('aria-current', isActive ? 'page' : 'false');
  });

  const titleEl = document.getElementById('top-bar-title');
  if (titleEl) titleEl.textContent = PAGE_TITLES[pageId] || '';

  if (PAGE_RENDERERS[pageId]) PAGE_RENDERERS[pageId]();

  // Close mobile sidebar
  closeMobileSidebar();
}

function closeMobileSidebar() {
  const sidebar  = document.getElementById('sidebar');
  const overlay  = document.getElementById('sidebar-overlay');
  const hamburger = document.getElementById('hamburger-btn');
  if (sidebar)  sidebar.classList.remove('mobile-open');
  if (overlay)  overlay.classList.remove('active');
  if (hamburger) hamburger.setAttribute('aria-expanded', 'false');
}

function attachNavListeners() {
  // Nav links
  document.querySelectorAll('.nav-link, .card-link, [data-page]').forEach(el => {
    el.addEventListener('click', e => {
      const page = el.dataset.page;
      if (page) { e.preventDefault(); showPage(page); }
    });
  });

  // Hamburger
  const hamburger = document.getElementById('hamburger-btn');
  const sidebar   = document.getElementById('sidebar');
  const overlay   = document.getElementById('sidebar-overlay');
  if (hamburger) {
    hamburger.addEventListener('click', () => {
      const isOpen = sidebar.classList.toggle('mobile-open');
      overlay.classList.toggle('active', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
    });
  }
  if (overlay) overlay.addEventListener('click', closeMobileSidebar);

  // Sidebar collapse (desktop)
  const collapseBtn = document.getElementById('sidebar-collapse-btn');
  const mainWrapper = document.getElementById('main-wrapper');
  if (collapseBtn) {
    collapseBtn.addEventListener('click', () => {
      sidebar.classList.toggle('sidebar-collapsed');
      mainWrapper.classList.toggle('sidebar-collapsed');
    });
  }
}


/* ============================================================
   SECTION 4 – MODAL SYSTEM
   ============================================================ */

let _modalSubmitHandler = null;

function openModal(title, formHtml, onSubmit) {
  const overlay    = document.getElementById('modal-overlay');
  const titleEl    = document.getElementById('modal-title');
  const bodyEl     = document.getElementById('modal-body');

  if (!overlay || !titleEl || !bodyEl) return;

  titleEl.textContent = title;
  bodyEl.innerHTML = formHtml;
  overlay.setAttribute('aria-hidden', 'false');
  overlay.classList.add('active');

  // Remove previous handler
  if (_modalSubmitHandler) {
    const form = bodyEl.querySelector('form');
    if (form) form.removeEventListener('submit', _modalSubmitHandler);
  }

  _modalSubmitHandler = (e) => {
    e.preventDefault();
    onSubmit(e);
  };

  const form = bodyEl.querySelector('form');
  if (form) form.addEventListener('submit', _modalSubmitHandler);

  // Focus first input
  setTimeout(() => {
    const first = bodyEl.querySelector('input, select, textarea');
    if (first) first.focus();
  }, 50);
}

function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  const bodyEl  = document.getElementById('modal-body');
  if (!overlay) return;
  overlay.classList.remove('active');
  overlay.setAttribute('aria-hidden', 'true');
  if (bodyEl) {
    const form = bodyEl.querySelector('form');
    if (form && _modalSubmitHandler) form.removeEventListener('submit', _modalSubmitHandler);
    bodyEl.innerHTML = '';
  }
  _modalSubmitHandler = null;
}

function attachModalListeners() {
  const overlay  = document.getElementById('modal-overlay');
  const closeBtn = document.getElementById('modal-close-btn');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (overlay) {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeModal();
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });
}


/* ============================================================
   SECTION 5 – TOAST NOTIFICATIONS
   ============================================================ */

const TOAST_ICONS = {
  success: '✓',
  error:   '✕',
  warning: '⚠',
  info:    'ℹ',
};

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  // Keep max 4
  const existing = container.querySelectorAll('.toast');
  if (existing.length >= 4) existing[0].remove();

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <span class="toast-icon">${TOAST_ICONS[type] || 'ℹ'}</span>
    <span class="toast-message">${escHtml(message)}</span>
    <button class="toast-close" aria-label="Dismiss notification">×</button>
  `;

  toast.querySelector('.toast-close').addEventListener('click', () => removeToast(toast));

  container.appendChild(toast);

  // Animate in
  requestAnimationFrame(() => toast.classList.add('toast--visible'));

  // Auto-remove after 4s
  const timer = setTimeout(() => removeToast(toast), 4000);
  toast._timer = timer;
}

function removeToast(toast) {
  clearTimeout(toast._timer);
  toast.classList.remove('toast--visible');
  toast.addEventListener('transitionend', () => toast.remove(), { once: true });
  // Fallback
  setTimeout(() => { if (toast.parentNode) toast.remove(); }, 500);
}


/* ============================================================
   SECTION 6 – ID GENERATOR
   ============================================================ */

function generateId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}


/* ============================================================
   SECTION 7 – UTILITY HELPERS
   ============================================================ */

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function todayDayName() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

function getCourseById(id) {
  return AppState.courses.find(c => c.id === id);
}

function courseBadge(courseId) {
  const course = getCourseById(courseId);
  if (!course) return '';
  return `<span class="badge" style="background:${escHtml(course.color)}20;color:${escHtml(course.color)};border:1px solid ${escHtml(course.color)}40">${escHtml(course.code || course.name)}</span>`;
}

function priorityBadge(priority) {
  const map = { high: 'danger', medium: 'warning', low: 'success' };
  const cls = map[(priority || '').toLowerCase()] || 'info';
  return `<span class="badge badge--${cls}">${escHtml(priority)}</span>`;
}

function courseSelectOptions(selectedId = '') {
  if (!AppState.courses.length) return '<option value="">No courses — add one first</option>';
  return AppState.courses.map(c =>
    `<option value="${escHtml(c.id)}" ${c.id === selectedId ? 'selected' : ''}>${escHtml(c.name)} (${escHtml(c.code)})</option>`
  ).join('');
}

// Week start (Monday) for a given date
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addActivity(text) {
  AppState.activities.unshift({ text, time: new Date().toISOString() });
  if (AppState.activities.length > 50) AppState.activities.length = 50;
  saveState();
}


/* ============================================================
   SECTION 8 – DASHBOARD MODULE
   ============================================================ */

function renderDashboard() {
  updateStatCards();
  renderTodayClasses();
  renderUpcomingAssignments();
  renderUpcomingExams();
  renderRecentActivities();
  renderWeeklyProgress();
  renderDashboardStudyTrackerSummary();
  setWelcomeInfo();
}

function setWelcomeInfo() {
  const nameEl = document.getElementById('welcome-name');
  if (nameEl) nameEl.textContent = AppState.settings.displayName || 'Student';

  const dateEl = document.getElementById('current-date');
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
  }
}

function updateStatCards() {
  const today = todayStr();
  const thirtyDays = new Date();
  thirtyDays.setDate(thirtyDays.getDate() + 30);
  const thirtyStr = thirtyDays.toISOString().slice(0, 10);

  document.getElementById('stat-total-courses').textContent      = AppState.courses.length;
  document.getElementById('stat-pending-assignments').textContent = AppState.assignments.filter(a => !a.completed).length;
  document.getElementById('stat-upcoming-exams').textContent      = AppState.examinations.filter(e => e.date >= today && e.date <= thirtyStr).length;
  document.getElementById('stat-completed-tasks').textContent     = AppState.tasks.filter(t => t.completed).length;
}

function renderTodayClasses() {
  const container = document.getElementById('today-classes-container');
  if (!container) return;
  const dayName = todayDayName();
  const todays = AppState.timetable
    .filter(e => e.day === dayName)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  if (!todays.length) {
    container.innerHTML = `<div class="empty-state empty-state--small"><span class="empty-icon">📚</span><p>No classes scheduled today.</p></div>`;
    return;
  }
  container.innerHTML = todays.map(entry => {
    const course = getCourseById(entry.courseId);
    const color  = course ? course.color : '#6C63FF';
    const name   = course ? course.name : 'Unknown Course';
    const code   = course ? course.code : '';
    return `<div class="today-class-item">
      <div class="today-class-color" style="background:${escHtml(color)}"></div>
      <div class="today-class-info">
        <div class="today-class-name">${escHtml(name)}${code ? ` <span class="today-class-code">${escHtml(code)}</span>` : ''}</div>
        <div class="today-class-time">${escHtml(entry.startTime)} – ${escHtml(entry.endTime)}${entry.classroom ? ' · 📍 ' + escHtml(entry.classroom) : ''}</div>
      </div>
    </div>`;
  }).join('');
}

function renderUpcomingAssignments() {
  const container = document.getElementById('upcoming-assignments-container');
  if (!container) return;

  const pending = AppState.assignments
    .filter(a => !a.completed)
    .map(a => {
      const rawStatus = getDeadlineStatus(a.deadline, a.completed);
      let category = 'upcoming';
      if (rawStatus === 'overdue') category = 'overdue';
      else if (rawStatus === 'due-today' || rawStatus === 'due-soon') category = 'due-soon';
      return { assignment: a, rawStatus, category };
    });

  if (!pending.length) {
    container.innerHTML = `<div class="empty-state empty-state--small"><span class="empty-icon">✅</span><p>No pending assignments.</p></div>`;
    return;
  }

  // Counts across all existing incomplete assignments
  const counts = { overdue: 0, 'due-soon': 0, upcoming: 0 };
  pending.forEach(item => { counts[item.category]++; });

  // Sort by category urgency, then earliest deadline (assignments without deadlines last)
  const categoryOrder = { overdue: 0, 'due-soon': 1, upcoming: 2 };
  const sorted = pending.sort((x, y) => {
    const catDiff = categoryOrder[x.category] - categoryOrder[y.category];
    if (catDiff !== 0) return catDiff;
    const dx = x.assignment.deadline || '9999-12-31';
    const dy = y.assignment.deadline || '9999-12-31';
    return dx.localeCompare(dy);
  });

  // Display a maximum of 3 assignments in the dashboard section
  const visible = sorted.slice(0, 3);

  const CATEGORIES = [
    { key: 'overdue',  label: 'Overdue' },
    { key: 'due-soon', label: 'Due Soon' },
    { key: 'upcoming', label: 'Upcoming' },
  ];

  const summaryHtml = `
    <div class="ao-summary" aria-label="Assignment status summary">
      ${CATEGORIES.map(cat => `
        <div class="ao-summary-pill ao-summary-pill--${cat.key}">
          <span class="ao-summary-dot" aria-hidden="true"></span>
          <span class="ao-summary-label">${cat.label}</span>
          <span class="ao-summary-count">${counts[cat.key]}</span>
        </div>
      `).join('')}
    </div>`;

  const groupsHtml = CATEGORIES.map(cat => {
    const groupItems = visible.filter(item => item.category === cat.key);
    if (!groupItems.length) return '';

    const itemsHtml = groupItems.map(({ assignment: a, rawStatus }) => {
      const course = getCourseById(a.courseId);
      const courseName = course ? escHtml(course.name) : 'No Course';
      const deadlineText = a.deadline ? formatDate(a.deadline) : 'No deadline';
      const priorityText = a.priority ? escHtml(a.priority) : 'Unspecified';
      const priorityKey = (a.priority || '').toLowerCase();
      const priorityCls = priorityKey === 'high' ? 'badge-high' : priorityKey === 'low' ? 'badge-low' : 'badge-medium';

      let statusLabelText = 'Upcoming';
      let statusCls = 'ao-status--upcoming';
      if (rawStatus === 'overdue') {
        statusLabelText = 'Overdue';
        statusCls = 'ao-status--overdue';
      } else if (rawStatus === 'due-today') {
        statusLabelText = 'Due Today';
        statusCls = 'ao-status--due-soon';
      } else if (rawStatus === 'due-soon') {
        statusLabelText = 'Due Soon';
        statusCls = 'ao-status--due-soon';
      }

      return `<div class="dash-assignment-item dash-assignment-item--${cat.key}" data-id="${escHtml(a.id)}">
        <button class="dash-assignment-check" data-id="${escHtml(a.id)}" aria-label="Mark complete" title="Mark complete">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/></svg>
        </button>
        <div class="dash-assignment-info">
          <div class="dash-assignment-top">
            <span class="dash-assignment-title">${escHtml(a.title)}</span>
            <span class="badge ao-status-badge ${statusCls}">${statusLabelText}</span>
          </div>
          <div class="dash-assignment-meta">
            <span class="ao-meta-course">${courseName}</span>
            <span class="ao-meta-deadline">📅 ${escHtml(deadlineText)}</span>
            <span class="badge ${priorityCls}">${priorityText}</span>
          </div>
        </div>
      </div>`;
    }).join('');

    return `
      <div class="ao-group ao-group--${cat.key}">
        <div class="ao-group-header">
          <span class="ao-group-title">${cat.label}</span>
          <span class="ao-group-line" aria-hidden="true"></span>
        </div>
        <div class="ao-group-list">
          ${itemsHtml}
        </div>
      </div>`;
  }).join('');

  container.innerHTML = summaryHtml + groupsHtml;

  container.querySelectorAll('.dash-assignment-check').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleAssignment(btn.dataset.id);
      renderUpcomingAssignments();
      updateStatCards();
    });
  });
}

function renderUpcomingExams() {
  const container = document.getElementById('upcoming-exams-container');
  if (!container) return;
  const today = todayStr();
  const upcoming = AppState.examinations
    .filter(e => e.date >= today)
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    .slice(0, 3);

  if (!upcoming.length) {
    container.innerHTML = `<div class="empty-state empty-state--small"><span class="empty-icon">🎯</span><p>No upcoming exams.</p></div>`;
    return;
  }
  container.innerHTML = upcoming.map(exam => {
    const days = getCountdown(exam.date);
    const countdownText = days === 0 ? 'Today!' : days === 1 ? 'Tomorrow' : `${days} days`;
    return `<div class="upcoming-item">
      <div class="upcoming-item-left">
        <span class="upcoming-item-title">${escHtml(exam.title)}</span>
        ${courseBadge(exam.courseId)}
      </div>
      <span class="countdown-badge ${days <= 3 ? 'countdown-badge--urgent' : ''}">${escHtml(countdownText)}</span>
    </div>`;
  }).join('');
}

function getActivityIcon(text) {
  const t = (text || '').toLowerCase();
  if (t.includes('course'))      return '📖';
  if (t.includes('assignment'))  return '📝';
  if (t.includes('task'))        return '✅';
  if (t.includes('exam'))        return '🎓';
  if (t.includes('goal'))        return '🎯';
  if (t.includes('schedule') || t.includes('class')) return '📅';
  if (t.includes('event'))       return '📌';
  return '📋';
}

function renderRecentActivities() {
  const list = document.getElementById('recent-activity-list');
  if (!list) return;
  const recent = AppState.activities.slice(0, 8);
  if (!recent.length) {
    list.innerHTML = `<li class="empty-state empty-state--small"><span class="empty-icon">🕐</span><p>No recent activity.</p></li>`;
    return;
  }
  list.innerHTML = recent.map(a => {
    const timeAgo = formatTimeAgo(a.time);
    const icon = getActivityIcon(a.text);
    return `<li class="activity-item">
      <span class="activity-icon">${icon}</span>
      <span class="activity-text">${escHtml(a.text)}</span>
      <span class="activity-time">${escHtml(timeAgo)}</span>
    </li>`;
  }).join('');
}

function formatTimeAgo(isoStr) {
  if (!isoStr) return '';
  const diff = Date.now() - new Date(isoStr).getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 1)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function renderWeeklyProgress() {
  const bar    = document.getElementById('weekly-progress-bar');
  const pctEl  = document.getElementById('weekly-progress-pct');
  const label  = document.getElementById('weekly-progress-label');
  if (!bar) return;

  const weekStart = getWeekStart(new Date());
  const weekEnd   = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);

  const weekTasks = AppState.tasks.filter(t => {
    if (!t.dueDate) return false;
    const d = new Date(t.dueDate + 'T00:00:00');
    return d >= weekStart && d < weekEnd;
  });

  const total     = weekTasks.length;
  const completed = weekTasks.filter(t => t.completed).length;
  const pct       = total > 0 ? Math.round((completed / total) * 100) : 0;

  bar.style.width           = `${pct}%`;
  bar.setAttribute('aria-valuenow', pct);
  if (pctEl)  pctEl.textContent  = `${pct}%`;
  if (label)  label.textContent  = total > 0
    ? `${completed} of ${total} tasks completed this week`
    : 'No tasks scheduled for this week yet.';
}


/* ============================================================
   SECTION 9 – COURSES MODULE
   ============================================================ */

const COURSE_COLORS = ['#6C63FF','#4ECDC4','#FF6B6B','#F59E0B','#10B981','#3B82F6','#EC4899','#8B5CF6'];

function renderCourses(list) {
  const grid = document.getElementById('courses-grid');
  if (!grid) return;
  const courses = list !== undefined ? list : AppState.courses;

  if (!courses.length) {
    grid.innerHTML = `<div class="empty-state">
      <span class="empty-icon">📖</span>
      <h3>${list && list !== AppState.courses ? 'No matching courses.' : 'No courses yet'}</h3>
      ${!list ? '<p>Add your first course to get started!</p><button class="btn btn-primary" id="add-course-empty-btn">Add Course</button>' : ''}
    </div>`;
    document.getElementById('add-course-empty-btn')?.addEventListener('click', openAddCourseModal);
    return;
  }

  grid.innerHTML = courses.map(c => `
    <article class="course-card" data-id="${escHtml(c.id)}">
      <div class="course-card-strip" style="background:${escHtml(c.color)}"></div>
      <div class="course-card-body">
        <div class="course-card-header">
          <span class="course-code">${escHtml(c.code)}</span>
          <div class="course-card-actions">
            <button class="icon-btn icon-btn--sm edit-course-btn" data-id="${escHtml(c.id)}" aria-label="Edit course">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <button class="icon-btn icon-btn--sm icon-btn--danger delete-course-btn" data-id="${escHtml(c.id)}" aria-label="Delete course">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10 11v6M14 11v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" stroke="currentColor" stroke-width="2"/></svg>
            </button>
          </div>
        </div>
        <h3 class="course-name">${escHtml(c.name)}</h3>
        ${c.instructor ? `<p class="course-meta">👤 ${escHtml(c.instructor)}</p>` : ''}
        <div class="course-footer">
          ${c.creditHours ? `<span class="course-tag">${escHtml(String(c.creditHours))} Credits</span>` : ''}
          ${c.semester    ? `<span class="course-tag">${escHtml(c.semester)}</span>` : ''}
        </div>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('.edit-course-btn').forEach(btn =>
    btn.addEventListener('click', () => openEditCourseModal(btn.dataset.id)));
  grid.querySelectorAll('.delete-course-btn').forEach(btn =>
    btn.addEventListener('click', () => deleteCourse(btn.dataset.id)));
}

function courseFormHtml(c = {}) {
  const colorSwatches = COURSE_COLORS.map(col =>
    `<button type="button" class="color-swatch ${(c.color || COURSE_COLORS[0]) === col ? 'selected' : ''}" data-color="${col}" style="background:${col}" aria-label="Color ${col}"></button>`
  ).join('');
  return `<form id="course-form" novalidate>
    <div class="form-group">
      <label class="form-label" for="cf-name">Course Name <span class="required">*</span></label>
      <input class="form-input" id="cf-name" type="text" value="${escHtml(c.name || '')}" placeholder="e.g. Introduction to Computer Science" required maxlength="100"/>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="cf-code">Course Code <span class="required">*</span></label>
        <input class="form-input" id="cf-code" type="text" value="${escHtml(c.code || '')}" placeholder="e.g. CS101" required maxlength="20"/>
      </div>
      <div class="form-group">
        <label class="form-label" for="cf-credits">Credit Hours</label>
        <input class="form-input" id="cf-credits" type="number" min="1" max="12" value="${escHtml(String(c.creditHours || ''))}" placeholder="3"/>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="cf-instructor">Instructor</label>
        <input class="form-input" id="cf-instructor" type="text" value="${escHtml(c.instructor || '')}" placeholder="Professor name" maxlength="80"/>
      </div>
      <div class="form-group">
        <label class="form-label" for="cf-semester">Semester</label>
        <input class="form-input" id="cf-semester" type="text" value="${escHtml(c.semester || '')}" placeholder="e.g. Spring 2025" maxlength="40"/>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label" for="cf-desc">Description</label>
      <textarea class="form-input form-textarea" id="cf-desc" placeholder="Course description…" maxlength="500">${escHtml(c.description || '')}</textarea>
    </div>
    <div class="form-group">
      <label class="form-label">Color</label>
      <div class="color-swatches" id="color-swatches">${colorSwatches}</div>
      <input type="hidden" id="cf-color" value="${escHtml(c.color || COURSE_COLORS[0])}"/>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancel</button>
      <button type="submit" class="btn btn-primary">${c.id ? 'Save Changes' : 'Add Course'}</button>
    </div>
  </form>`;
}

function attachColorSwatches() {
  document.querySelectorAll('#color-swatches .color-swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#color-swatches .color-swatch').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      document.getElementById('cf-color').value = btn.dataset.color;
    });
  });
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function openAddCourseModal() {
  openModal('Add New Course', courseFormHtml(), () => saveCourse(readCourseForm()));
  attachColorSwatches();
}

function openEditCourseModal(id) {
  const course = AppState.courses.find(c => c.id === id);
  if (!course) return;
  openModal('Edit Course', courseFormHtml(course), () => saveCourse(readCourseForm(), id));
  attachColorSwatches();
}

function readCourseForm() {
  return {
    name:        document.getElementById('cf-name').value.trim(),
    code:        document.getElementById('cf-code').value.trim(),
    instructor:  document.getElementById('cf-instructor').value.trim(),
    creditHours: parseInt(document.getElementById('cf-credits').value) || '',
    semester:    document.getElementById('cf-semester').value.trim(),
    description: document.getElementById('cf-desc').value.trim(),
    color:       document.getElementById('cf-color').value || COURSE_COLORS[0],
  };
}

function saveCourse(data, id) {
  if (!data.name || !data.code) { showToast('Course name and code are required.', 'error'); return; }
  if (id) {
    const idx = AppState.courses.findIndex(c => c.id === id);
    if (idx !== -1) AppState.courses[idx] = { ...AppState.courses[idx], ...data };
    addActivity(`Updated course: ${data.name}`);
    showToast('Course updated.', 'success');
  } else {
    AppState.courses.push({ id: generateId(), ...data });
    addActivity(`Added course: ${data.name}`);
    showToast('Course added!', 'success');
  }
  saveState();
  renderCourses();
  updateStatCards();
  renderRecentActivities();
  closeModal();
}

function deleteCourse(id) {
  const course = AppState.courses.find(c => c.id === id);
  if (!course) return;
  if (!confirm(`Delete "${course.name}" and all related data?\nThis cannot be undone.`)) return;

  AppState.courses       = AppState.courses.filter(c => c.id !== id);
  AppState.timetable     = AppState.timetable.filter(e => e.courseId !== id);
  AppState.assignments   = AppState.assignments.filter(a => a.courseId !== id);
  AppState.examinations  = AppState.examinations.filter(e => e.courseId !== id);
  AppState.tasks         = AppState.tasks.filter(t => t.courseId !== id);

  addActivity(`Deleted course: ${course.name}`);
  saveState();
  renderCourses();
  updateStatCards();
  showToast('Course deleted.', 'info');
}

function attachCoursesSearch() {
  const input = document.getElementById('courses-search');
  if (!input) return;
  input.addEventListener('input', debounce(() => {
    const q = input.value.trim().toLowerCase();
    if (!q) { renderCourses(); return; }
    renderCourses(AppState.courses.filter(c =>
      c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    ));
  }, 300));
}


/* ============================================================
   SECTION 10 – TIMETABLE MODULE
   ============================================================ */

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function renderTimetable() {
  const grid = document.getElementById('timetable-grid');
  if (!grid) return;
  grid.innerHTML = DAYS.map(day => {
    const entries = AppState.timetable
      .filter(e => e.day === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    return `<div class="tt-day-col" role="gridcell">
      <div class="tt-day-header">${day}</div>
      <div class="tt-day-body">
        ${entries.length ? entries.map(entry => {
          const course = getCourseById(entry.courseId);
          const color  = course ? course.color : '#6C63FF';
          return `<div class="tt-entry" style="border-left:3px solid ${escHtml(color)}">
            <div class="tt-entry-name" style="color:${escHtml(color)}">${escHtml(course ? course.name : 'Unknown')}</div>
            <div class="tt-entry-time text-sm">${escHtml(entry.startTime)} – ${escHtml(entry.endTime)}</div>
            ${entry.classroom ? `<div class="tt-entry-room text-muted text-sm">📍 ${escHtml(entry.classroom)}</div>` : ''}
            <div class="tt-entry-actions">
              <button class="icon-btn icon-btn--sm edit-schedule-btn" data-id="${escHtml(entry.id)}" aria-label="Edit">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
              </button>
              <button class="icon-btn icon-btn--sm icon-btn--danger delete-schedule-btn" data-id="${escHtml(entry.id)}" aria-label="Delete">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="currentColor" stroke-width="2"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" stroke="currentColor" stroke-width="2"/></svg>
              </button>
            </div>
          </div>`;
        }).join('') : `<div class="tt-empty text-muted text-sm">No classes</div>`}
      </div>
    </div>`;
  }).join('');

  grid.querySelectorAll('.edit-schedule-btn').forEach(btn =>
    btn.addEventListener('click', () => openEditScheduleModal(btn.dataset.id)));
  grid.querySelectorAll('.delete-schedule-btn').forEach(btn =>
    btn.addEventListener('click', () => deleteSchedule(btn.dataset.id)));
}

function detectOverlap(day, startTime, endTime, excludeId) {
  return AppState.timetable.some(e => {
    if (e.day !== day) return false;
    if (excludeId && e.id === excludeId) return false;
    return startTime < e.endTime && endTime > e.startTime;
  });
}

function scheduleFormHtml(s = {}) {
  const dayOpts = DAYS.map(d =>
    `<option value="${d}" ${s.day === d ? 'selected' : ''}>${d}</option>`).join('');
  return `<form id="schedule-form" novalidate>
    <div class="form-group">
      <label class="form-label" for="sf-course">Course <span class="required">*</span></label>
      <select class="form-input" id="sf-course" required>
        <option value="">Select a course…</option>
        ${courseSelectOptions(s.courseId)}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="sf-day">Day <span class="required">*</span></label>
        <select class="form-input" id="sf-day" required>
          <option value="">Select day…</option>
          ${dayOpts}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="sf-classroom">Classroom</label>
        <input class="form-input" id="sf-classroom" type="text" value="${escHtml(s.classroom || '')}" placeholder="e.g. Room 203" maxlength="50"/>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="sf-start">Start Time <span class="required">*</span></label>
        <input class="form-input" id="sf-start" type="time" value="${escHtml(s.startTime || '')}" required/>
      </div>
      <div class="form-group">
        <label class="form-label" for="sf-end">End Time <span class="required">*</span></label>
        <input class="form-input" id="sf-end" type="time" value="${escHtml(s.endTime || '')}" required/>
      </div>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancel</button>
      <button type="submit" class="btn btn-primary">${s.id ? 'Save Changes' : 'Add Class'}</button>
    </div>
  </form>`;
}

function openAddScheduleModal() {
  if (!AppState.courses.length) { showToast('Add at least one course first.', 'warning'); return; }
  openModal('Add Class Schedule', scheduleFormHtml(), () => saveSchedule(readScheduleForm()));
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function openEditScheduleModal(id) {
  const entry = AppState.timetable.find(e => e.id === id);
  if (!entry) return;
  openModal('Edit Class Schedule', scheduleFormHtml(entry), () => saveSchedule(readScheduleForm(), id));
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function readScheduleForm() {
  return {
    courseId:  document.getElementById('sf-course').value,
    day:       document.getElementById('sf-day').value,
    startTime: document.getElementById('sf-start').value,
    endTime:   document.getElementById('sf-end').value,
    classroom: document.getElementById('sf-classroom').value.trim(),
  };
}

function saveSchedule(data, id) {
  if (!data.courseId || !data.day || !data.startTime || !data.endTime) {
    showToast('Please fill in all required fields.', 'error'); return;
  }
  if (data.endTime <= data.startTime) {
    showToast('End time must be after start time.', 'error'); return;
  }
  if (detectOverlap(data.day, data.startTime, data.endTime, id)) {
    showToast('Schedule overlap detected — saved anyway.', 'warning');
  }
  const course = getCourseById(data.courseId);
  if (id) {
    const idx = AppState.timetable.findIndex(e => e.id === id);
    if (idx !== -1) AppState.timetable[idx] = { ...AppState.timetable[idx], ...data };
    addActivity(`Updated schedule: ${course ? course.name : ''} on ${data.day}`);
    showToast('Schedule updated.', 'success');
  } else {
    AppState.timetable.push({ id: generateId(), ...data });
    addActivity(`Added class: ${course ? course.name : ''} on ${data.day}`);
    showToast('Class added!', 'success');
  }
  saveState();
  renderTimetable();
  closeModal();
}

function deleteSchedule(id) {
  const entry = AppState.timetable.find(e => e.id === id);
  if (!entry) return;
  const course = getCourseById(entry.courseId);
  if (!confirm(`Remove this ${entry.day} class?`)) return;
  AppState.timetable = AppState.timetable.filter(e => e.id !== id);
  addActivity(`Removed class: ${course ? course.name : ''} on ${entry.day}`);
  saveState();
  renderTimetable();
  showToast('Class removed.', 'info');
}


/* ============================================================
   SECTION 11 – ASSIGNMENTS MODULE
   ============================================================ */

function getDeadlineStatus(deadline, completed) {
  if (completed) return 'completed';
  if (!deadline)  return 'upcoming';
  const today = todayStr();
  const diff  = dateDiffDays(today, deadline);
  if (diff < 0)  return 'overdue';
  if (diff === 0) return 'due-today';
  if (diff <= 3) return 'due-soon';
  return 'upcoming';
}

function dateDiffDays(from, to) {
  const a = new Date(from + 'T00:00:00');
  const b = new Date(to   + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}

const DEADLINE_LABELS = {
  'overdue':   '⚠ Overdue',
  'due-today': '⏰ Due Today',
  'due-soon':  '🔔 Due Soon',
  'upcoming':  'Upcoming',
  'completed': '✓ Completed',
};

function renderAssignments(list) {
  const container = document.getElementById('assignments-list');
  if (!container) return;
  const items = list !== undefined ? list : AppState.assignments;

  if (!items.length) {
    container.innerHTML = `<div class="empty-state">
      <span class="empty-icon">📝</span>
      <h3>${list && list !== AppState.assignments ? 'No matching assignments.' : 'No assignments yet'}</h3>
      ${!list ? '<p>Add an assignment to start tracking deadlines.</p><button class="btn btn-primary" id="add-assignment-empty-btn">Add Assignment</button>' : ''}
    </div>`;
    document.getElementById('add-assignment-empty-btn')?.addEventListener('click', openAddAssignmentModal);
    return;
  }

  container.innerHTML = items.map(a => {
    const status = getDeadlineStatus(a.deadline, a.completed);
    return `<div class="assignment-item ${a.completed ? 'assignment-item--done' : ''}" data-id="${escHtml(a.id)}">
      <button class="assignment-toggle" data-id="${escHtml(a.id)}" aria-label="${a.completed ? 'Mark pending' : 'Mark complete'}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          ${a.completed ? '<path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' : '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/>'}
        </svg>
      </button>
      <div class="assignment-content">
        <div class="assignment-title">${escHtml(a.title)}</div>
        <div class="assignment-meta">
          ${courseBadge(a.courseId)}
          ${priorityBadge(a.priority)}
          <span class="deadline-badge deadline-badge--${status}">${DEADLINE_LABELS[status] || status}</span>
          ${a.deadline ? `<span class="text-muted text-sm">${formatDate(a.deadline)}</span>` : ''}
        </div>
        ${a.description ? `<p class="assignment-desc text-muted text-sm">${escHtml(a.description)}</p>` : ''}
      </div>
      <div class="assignment-actions">
        <button class="icon-btn icon-btn--sm edit-assignment-btn" data-id="${escHtml(a.id)}" aria-label="Edit">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
        <button class="icon-btn icon-btn--sm icon-btn--danger delete-assignment-btn" data-id="${escHtml(a.id)}" aria-label="Delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="currentColor" stroke-width="2"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" stroke="currentColor" stroke-width="2"/></svg>
        </button>
      </div>
    </div>`;
  }).join('');

  container.querySelectorAll('.assignment-toggle').forEach(btn =>
    btn.addEventListener('click', () => toggleAssignment(btn.dataset.id)));
  container.querySelectorAll('.edit-assignment-btn').forEach(btn =>
    btn.addEventListener('click', () => openEditAssignmentModal(btn.dataset.id)));
  container.querySelectorAll('.delete-assignment-btn').forEach(btn =>
    btn.addEventListener('click', () => deleteAssignment(btn.dataset.id)));
}

function assignmentFormHtml(a = {}) {
  return `<form id="assignment-form" novalidate>
    <div class="form-group">
      <label class="form-label" for="af-title">Title <span class="required">*</span></label>
      <input class="form-input" id="af-title" type="text" value="${escHtml(a.title || '')}" placeholder="Assignment title" required maxlength="120"/>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="af-course">Course <span class="required">*</span></label>
        <select class="form-input" id="af-course" required>
          <option value="">Select course…</option>
          ${courseSelectOptions(a.courseId)}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="af-priority">Priority <span class="required">*</span></label>
        <select class="form-input" id="af-priority" required>
          <option value="">Select…</option>
          <option value="High"   ${a.priority === 'High'   ? 'selected' : ''}>High</option>
          <option value="Medium" ${a.priority === 'Medium' ? 'selected' : ''}>Medium</option>
          <option value="Low"    ${a.priority === 'Low'    ? 'selected' : ''}>Low</option>
        </select>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label" for="af-deadline">Deadline <span class="required">*</span></label>
      <input class="form-input" id="af-deadline" type="date" value="${escHtml(a.deadline || '')}" required/>
    </div>
    <div class="form-group">
      <label class="form-label" for="af-desc">Description</label>
      <textarea class="form-input form-textarea" id="af-desc" placeholder="Assignment details…" maxlength="500">${escHtml(a.description || '')}</textarea>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancel</button>
      <button type="submit" class="btn btn-primary">${a.id ? 'Save Changes' : 'Add Assignment'}</button>
    </div>
  </form>`;
}

function openAddAssignmentModal() {
  openModal('Add Assignment', assignmentFormHtml(), () => saveAssignment(readAssignmentForm()));
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function openEditAssignmentModal(id) {
  const a = AppState.assignments.find(x => x.id === id);
  if (!a) return;
  openModal('Edit Assignment', assignmentFormHtml(a), () => saveAssignment(readAssignmentForm(), id));
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function readAssignmentForm() {
  return {
    title:       document.getElementById('af-title').value.trim(),
    courseId:    document.getElementById('af-course').value,
    priority:    document.getElementById('af-priority').value,
    deadline:    document.getElementById('af-deadline').value,
    description: document.getElementById('af-desc').value.trim(),
  };
}

function saveAssignment(data, id) {
  if (!data.title || !data.courseId || !data.priority || !data.deadline) {
    showToast('Please fill in all required fields.', 'error'); return;
  }
  if (id) {
    const idx = AppState.assignments.findIndex(a => a.id === id);
    if (idx !== -1) AppState.assignments[idx] = { ...AppState.assignments[idx], ...data };
    addActivity(`Updated assignment: ${data.title}`);
    showToast('Assignment updated.', 'success');
  } else {
    AppState.assignments.push({ id: generateId(), completed: false, ...data });
    addActivity(`Added assignment: ${data.title}`);
    showToast('Assignment added!', 'success');
  }
  saveState();
  applyAssignmentFilters();
  updateStatCards();
  renderUpcomingAssignments();
  renderRecentActivities();
  closeModal();
}

function deleteAssignment(id) {
  const a = AppState.assignments.find(x => x.id === id);
  if (!a) return;
  if (!confirm(`Delete assignment "${a.title}"?`)) return;
  AppState.assignments = AppState.assignments.filter(x => x.id !== id);
  addActivity(`Deleted assignment: ${a.title}`);
  saveState();
  applyAssignmentFilters();
  updateStatCards();
  showToast('Assignment deleted.', 'info');
}

function toggleAssignment(id) {
  const a = AppState.assignments.find(x => x.id === id);
  if (!a) return;
  a.completed = !a.completed;
  addActivity(`${a.completed ? 'Completed' : 'Reopened'} assignment: ${a.title}`);
  saveState();
  applyAssignmentFilters();
  updateStatCards();
  showToast(a.completed ? 'Assignment marked as complete!' : 'Assignment marked as pending.', a.completed ? 'success' : 'info');
}

function sortAssignments(list, by) {
  const sorted = [...list];
  if (by === 'deadline-asc') sorted.sort((a, b) => (a.deadline || '').localeCompare(b.deadline || ''));
  else if (by === 'deadline-desc') sorted.sort((a, b) => (b.deadline || '').localeCompare(a.deadline || ''));
  else if (by === 'priority') {
    const ord = { High: 0, Medium: 1, Low: 2 };
    sorted.sort((a, b) => (ord[a.priority] ?? 3) - (ord[b.priority] ?? 3));
  } else if (by === 'title') sorted.sort((a, b) => a.title.localeCompare(b.title));
  return sorted;
}

function populateAssignmentCourseFilter() {
  const sel = document.getElementById('assignments-filter-course');
  if (!sel) return;
  const current = sel.value;
  sel.innerHTML = '<option value="">All Courses</option>' +
    AppState.courses.map(c => `<option value="${escHtml(c.id)}" ${c.id === current ? 'selected' : ''}>${escHtml(c.name)}</option>`).join('');
}

function applyAssignmentFilters() {
  const q        = (document.getElementById('assignments-search')?.value || '').trim().toLowerCase();
  const course   = document.getElementById('assignments-filter-course')?.value  || '';
  const priority = document.getElementById('assignments-filter-priority')?.value || '';
  const status   = document.getElementById('assignments-filter-status')?.value   || '';
  const sort     = document.getElementById('assignments-sort')?.value || 'deadline-asc';

  let list = [...AppState.assignments];
  if (q)        list = list.filter(a => a.title.toLowerCase().includes(q) || (a.description || '').toLowerCase().includes(q));
  if (course)   list = list.filter(a => a.courseId === course);
  if (priority) list = list.filter(a => (a.priority || '').toLowerCase() === priority);
  if (status === 'pending')   list = list.filter(a => !a.completed);
  if (status === 'completed') list = list.filter(a =>  a.completed);

  list = sortAssignments(list, sort);
  renderAssignments(list);
}

function attachAssignmentListeners() {
  const debouncedFilter = debounce(applyAssignmentFilters, 300);
  document.getElementById('assignments-search')?.addEventListener('input', debouncedFilter);
  document.getElementById('assignments-filter-course')?.addEventListener('change', applyAssignmentFilters);
  document.getElementById('assignments-filter-priority')?.addEventListener('change', applyAssignmentFilters);
  document.getElementById('assignments-filter-status')?.addEventListener('change', applyAssignmentFilters);
  document.getElementById('assignments-sort')?.addEventListener('change', applyAssignmentFilters);
  document.getElementById('add-assignment-btn')?.addEventListener('click', openAddAssignmentModal);
}


/* ============================================================
   SECTION 12 – EXAMINATIONS MODULE
   ============================================================ */

function getCountdown(dateStr) {
  if (!dateStr) return Infinity;
  return dateDiffDays(todayStr(), dateStr);
}

function renderExaminations(list) {
  const container = document.getElementById('exams-list');
  if (!container) return;
  const items = list !== undefined ? list : AppState.examinations;
  const today = todayStr();

  if (!items.length) {
    container.innerHTML = `<div class="empty-state">
      <span class="empty-icon">🎓</span>
      <h3>${list && list !== AppState.examinations ? 'No matching exams.' : 'No exams scheduled'}</h3>
      ${!list ? '<p>Add an exam to start planning your preparation.</p><button class="btn btn-primary" id="add-exam-empty-btn">Add Exam</button>' : ''}
    </div>`;
    document.getElementById('add-exam-empty-btn')?.addEventListener('click', openAddExamModal);
    return;
  }

  const sorted = [...items].sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  container.innerHTML = sorted.map(exam => {
    const days   = getCountdown(exam.date);
    const isPast = days < 0;
    const countdownText = isPast ? 'Past' : days === 0 ? 'Today!' : days === 1 ? 'Tomorrow' : `${days} days`;
    const urgencyClass  = !isPast && days <= 3 ? 'exam-card--urgent' : isPast ? 'exam-card--past' : '';
    return `<div class="exam-card ${urgencyClass}" data-id="${escHtml(exam.id)}">
      <div class="exam-card-countdown ${isPast ? 'countdown--past' : days <= 3 ? 'countdown--urgent' : ''}">
        <span class="countdown-num">${isPast ? '—' : days === 0 ? '0' : days}</span>
        <span class="countdown-unit">${isPast ? 'Past' : days === 0 ? 'Today' : 'Days'}</span>
      </div>
      <div class="exam-card-content">
        <h3 class="exam-title">${escHtml(exam.title)}</h3>
        <div class="exam-meta">
          ${courseBadge(exam.courseId)}
          <span class="text-muted text-sm">📅 ${formatDate(exam.date)}${exam.time ? ' · ⏰ ' + escHtml(exam.time) : ''}</span>
          ${exam.location ? `<span class="text-muted text-sm">📍 ${escHtml(exam.location)}</span>` : ''}
        </div>
        ${exam.description ? `<p class="exam-desc text-muted text-sm">${escHtml(exam.description)}</p>` : ''}
      </div>
      <div class="exam-card-actions">
        <button class="icon-btn icon-btn--sm edit-exam-btn" data-id="${escHtml(exam.id)}" aria-label="Edit">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
        <button class="icon-btn icon-btn--sm icon-btn--danger delete-exam-btn" data-id="${escHtml(exam.id)}" aria-label="Delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="currentColor" stroke-width="2"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" stroke="currentColor" stroke-width="2"/></svg>
        </button>
      </div>
    </div>`;
  }).join('');

  container.querySelectorAll('.edit-exam-btn').forEach(btn =>
    btn.addEventListener('click', () => openEditExamModal(btn.dataset.id)));
  container.querySelectorAll('.delete-exam-btn').forEach(btn =>
    btn.addEventListener('click', () => deleteExam(btn.dataset.id)));
}

function examFormHtml(e = {}) {
  return `<form id="exam-form" novalidate>
    <div class="form-group">
      <label class="form-label" for="ef-title">Exam Title <span class="required">*</span></label>
      <input class="form-input" id="ef-title" type="text" value="${escHtml(e.title || '')}" placeholder="e.g. Midterm Exam" required maxlength="120"/>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="ef-course">Course <span class="required">*</span></label>
        <select class="form-input" id="ef-course" required>
          <option value="">Select course…</option>
          ${courseSelectOptions(e.courseId)}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="ef-date">Date <span class="required">*</span></label>
        <input class="form-input" id="ef-date" type="date" value="${escHtml(e.date || '')}" required/>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="ef-time">Time</label>
        <input class="form-input" id="ef-time" type="time" value="${escHtml(e.time || '')}"/>
      </div>
      <div class="form-group">
        <label class="form-label" for="ef-location">Location</label>
        <input class="form-input" id="ef-location" type="text" value="${escHtml(e.location || '')}" placeholder="Exam hall / room" maxlength="80"/>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label" for="ef-desc">Description</label>
      <textarea class="form-input form-textarea" id="ef-desc" placeholder="Topics covered, notes…" maxlength="500">${escHtml(e.description || '')}</textarea>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancel</button>
      <button type="submit" class="btn btn-primary">${e.id ? 'Save Changes' : 'Add Exam'}</button>
    </div>
  </form>`;
}

function openAddExamModal() {
  openModal('Add Examination', examFormHtml(), () => saveExam(readExamForm()));
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function openEditExamModal(id) {
  const exam = AppState.examinations.find(e => e.id === id);
  if (!exam) return;
  openModal('Edit Examination', examFormHtml(exam), () => saveExam(readExamForm(), id));
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function readExamForm() {
  return {
    title:       document.getElementById('ef-title').value.trim(),
    courseId:    document.getElementById('ef-course').value,
    date:        document.getElementById('ef-date').value,
    time:        document.getElementById('ef-time').value,
    location:    document.getElementById('ef-location').value.trim(),
    description: document.getElementById('ef-desc').value.trim(),
  };
}

function saveExam(data, id) {
  if (!data.title || !data.courseId || !data.date) {
    showToast('Please fill in all required fields.', 'error'); return;
  }
  if (id) {
    const idx = AppState.examinations.findIndex(e => e.id === id);
    if (idx !== -1) AppState.examinations[idx] = { ...AppState.examinations[idx], ...data };
    addActivity(`Updated exam: ${data.title}`);
    showToast('Exam updated.', 'success');
  } else {
    AppState.examinations.push({ id: generateId(), ...data });
    addActivity(`Added exam: ${data.title}`);
    showToast('Exam added!', 'success');
  }
  saveState();
  renderExaminations();
  updateStatCards();
  renderUpcomingExams();
  renderRecentActivities();
  closeModal();
}

function deleteExam(id) {
  const exam = AppState.examinations.find(e => e.id === id);
  if (!exam) return;
  if (!confirm(`Delete exam "${exam.title}"?`)) return;
  AppState.examinations = AppState.examinations.filter(e => e.id !== id);
  addActivity(`Deleted exam: ${exam.title}`);
  saveState();
  renderExaminations();
  updateStatCards();
  showToast('Exam deleted.', 'info');
}

function populateExamCourseFilter() {
  const sel = document.getElementById('exams-filter-course');
  if (!sel) return;
  const current = sel.value;
  sel.innerHTML = '<option value="">All Courses</option>' +
    AppState.courses.map(c => `<option value="${escHtml(c.id)}" ${c.id === current ? 'selected' : ''}>${escHtml(c.name)}</option>`).join('');
}

function filterExaminations(courseId) {
  if (!courseId) { renderExaminations(); return; }
  renderExaminations(AppState.examinations.filter(e => e.courseId === courseId));
}

function attachExamListeners() {
  document.getElementById('add-exam-btn')?.addEventListener('click', openAddExamModal);
  document.getElementById('exams-filter-course')?.addEventListener('change', e => filterExaminations(e.target.value));
}


/* ============================================================
   SECTION 13 – STUDY TASKS MODULE
   ============================================================ */

function renderTasks(list) {
  const container = document.getElementById('tasks-list');
  if (!container) return;
  const items = list !== undefined ? list : AppState.tasks;

  if (!items.length) {
    container.innerHTML = `<div class="empty-state">
      <span class="empty-icon">✏️</span>
      <h3>${list && list !== AppState.tasks ? 'No matching tasks.' : 'No tasks yet'}</h3>
      ${!list ? '<p>Add study tasks to stay on top of your workload.</p><button class="btn btn-primary" id="add-task-empty-btn">Add Task</button>' : ''}
    </div>`;
    document.getElementById('add-task-empty-btn')?.addEventListener('click', openAddTaskModal);
    return;
  }

  container.innerHTML = items.map(t => `
    <div class="task-item ${t.completed ? 'task-item--done' : ''}" data-id="${escHtml(t.id)}">
      <button class="task-checkbox ${t.completed ? 'task-checkbox--checked' : ''}" data-id="${escHtml(t.id)}" aria-label="${t.completed ? 'Mark pending' : 'Mark complete'}" role="checkbox" aria-checked="${t.completed}">
        ${t.completed ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}
      </button>
      <div class="task-content">
        <div class="task-title">${escHtml(t.title)}</div>
        <div class="task-meta">
          ${priorityBadge(t.priority)}
          ${t.dueDate ? `<span class="text-muted text-sm">📅 ${formatDate(t.dueDate)}</span>` : ''}
          ${t.notes   ? `<span class="text-muted text-sm">${escHtml(t.notes.slice(0,50))}${t.notes.length > 50 ? '…' : ''}</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn icon-btn--sm edit-task-btn" data-id="${escHtml(t.id)}" aria-label="Edit task">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        </button>
        <button class="icon-btn icon-btn--sm icon-btn--danger delete-task-btn" data-id="${escHtml(t.id)}" aria-label="Delete task">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="currentColor" stroke-width="2"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" stroke="currentColor" stroke-width="2"/></svg>
        </button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.task-checkbox').forEach(btn =>
    btn.addEventListener('click', () => toggleTask(btn.dataset.id)));
  container.querySelectorAll('.edit-task-btn').forEach(btn =>
    btn.addEventListener('click', () => openEditTaskModal(btn.dataset.id)));
  container.querySelectorAll('.delete-task-btn').forEach(btn =>
    btn.addEventListener('click', () => deleteTask(btn.dataset.id)));

  updateDailyProgress();
}

function taskFormHtml(t = {}) {
  return `<form id="task-form" novalidate>
    <div class="form-group">
      <label class="form-label" for="tf-title">Task Title <span class="required">*</span></label>
      <input class="form-input" id="tf-title" type="text" value="${escHtml(t.title || '')}" placeholder="Study task…" required maxlength="120"/>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="tf-priority">Priority <span class="required">*</span></label>
        <select class="form-input" id="tf-priority" required>
          <option value="">Select…</option>
          <option value="High"   ${t.priority === 'High'   ? 'selected' : ''}>High</option>
          <option value="Medium" ${t.priority === 'Medium' ? 'selected' : ''}>Medium</option>
          <option value="Low"    ${t.priority === 'Low'    ? 'selected' : ''}>Low</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="tf-due">Due Date</label>
        <input class="form-input" id="tf-due" type="date" value="${escHtml(t.dueDate || '')}"/>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label" for="tf-notes">Notes</label>
      <textarea class="form-input form-textarea" id="tf-notes" placeholder="Additional notes…" maxlength="300">${escHtml(t.notes || '')}</textarea>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancel</button>
      <button type="submit" class="btn btn-primary">${t.id ? 'Save Changes' : 'Add Task'}</button>
    </div>
  </form>`;
}

function openAddTaskModal() {
  openModal('Add Study Task', taskFormHtml(), () => saveTask(readTaskForm()));
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function openEditTaskModal(id) {
  const t = AppState.tasks.find(x => x.id === id);
  if (!t) return;
  openModal('Edit Task', taskFormHtml(t), () => saveTask(readTaskForm(), id));
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function readTaskForm() {
  return {
    title:    document.getElementById('tf-title').value.trim(),
    priority: document.getElementById('tf-priority').value,
    dueDate:  document.getElementById('tf-due').value,
    notes:    document.getElementById('tf-notes').value.trim(),
  };
}

function saveTask(data, id) {
  if (!data.title || !data.priority) { showToast('Title and priority are required.', 'error'); return; }
  if (id) {
    const idx = AppState.tasks.findIndex(t => t.id === id);
    if (idx !== -1) AppState.tasks[idx] = { ...AppState.tasks[idx], ...data };
    addActivity(`Updated task: ${data.title}`);
    showToast('Task updated.', 'success');
  } else {
    AppState.tasks.push({ id: generateId(), completed: false, ...data });
    addActivity(`Added task: ${data.title}`);
    showToast('Task added!', 'success');
  }
  saveState();
  applyTaskFilters();
  updateStatCards();
  renderWeeklyProgress();
  renderRecentActivities();
  closeModal();
}

function deleteTask(id) {
  const t = AppState.tasks.find(x => x.id === id);
  if (!t) return;
  if (!confirm(`Delete task "${t.title}"?`)) return;
  AppState.tasks = AppState.tasks.filter(x => x.id !== id);
  addActivity(`Deleted task: ${t.title}`);
  saveState();
  applyTaskFilters();
  updateStatCards();
  showToast('Task deleted.', 'info');
}

function toggleTask(id) {
  const t = AppState.tasks.find(x => x.id === id);
  if (!t) return;
  t.completed = !t.completed;
  addActivity(`${t.completed ? 'Completed' : 'Reopened'} task: ${t.title}`);
  saveState();
  applyTaskFilters();
  updateStatCards();
  showToast(t.completed ? 'Task completed! 🎉' : 'Task marked as pending.', t.completed ? 'success' : 'info');
}

function applyTaskFilters() {
  const priority = document.getElementById('tasks-filter-priority')?.value || '';
  const status   = document.getElementById('tasks-filter-status')?.value   || '';
  let list = [...AppState.tasks];
  if (priority) list = list.filter(t => (t.priority || '').toLowerCase() === priority);
  if (status === 'pending')   list = list.filter(t => !t.completed);
  if (status === 'completed') list = list.filter(t =>  t.completed);
  renderTasks(list);
}

function updateDailyProgress() {
  const today = todayStr();
  const todayTasks  = AppState.tasks.filter(t => t.dueDate === today);
  const total     = todayTasks.length;
  const completed = todayTasks.filter(t => t.completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const bar  = document.getElementById('tasks-progress-bar');
  const pctEl = document.getElementById('tasks-progress-pct');
  if (bar)   { bar.style.width = `${pct}%`; bar.setAttribute('aria-valuenow', pct); }
  if (pctEl)   pctEl.textContent = `${completed} / ${total} tasks today`;
}

function attachTaskListeners() {
  document.getElementById('add-task-btn')?.addEventListener('click', openAddTaskModal);
  document.getElementById('tasks-filter-priority')?.addEventListener('change', applyTaskFilters);
  document.getElementById('tasks-filter-status')?.addEventListener('change', applyTaskFilters);
}


/* ============================================================
   SECTION 14 – CALENDAR MODULE
   ============================================================ */

const CalendarState = {
  currentYear:  new Date().getFullYear(),
  currentMonth: new Date().getMonth(), // 0-based
  view:         'month',
};

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

const WEEKDAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function renderCalendar() {
  if (CalendarState.view === 'month') {
    renderMonthCalendar();
  } else {
    renderWeeklyCalendar();
  }
}

function renderMonthCalendar() {
  const { currentYear, currentMonth } = CalendarState;

  // Update label
  const labelEl = document.getElementById('calendar-month-label');
  if (labelEl) labelEl.textContent = `${MONTH_NAMES[currentMonth]} ${currentYear}`;

  // Show/hide views
  document.getElementById('calendar-month-view')?.classList.remove('hidden');
  document.getElementById('calendar-week-view')?.classList.add('hidden');

  const grid  = document.getElementById('calendar-grid');
  if (!grid) return;

  const firstDay  = new Date(currentYear, currentMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const today = todayStr();

  // Build event map: date => events[]
  const eventMap = buildEventMap(currentYear, currentMonth);

  let html = '';
  // Leading blanks
  for (let i = 0; i < firstDay; i++) html += '<div class="cal-cell cal-cell--blank"></div>';

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday = dateStr === today;
    const events  = eventMap[dateStr] || [];
    const dots    = events.slice(0, 4).map(ev =>
      `<span class="cal-dot cal-dot--${ev.type}" title="${escHtml(ev.label)}" style="${ev.color ? `background:${escHtml(ev.color)}` : ''}"></span>`
    ).join('');
    html += `<div class="cal-cell ${isToday ? 'cal-cell--today' : ''} ${events.length ? 'cal-cell--has-events' : ''}" data-date="${escHtml(dateStr)}" role="gridcell" tabindex="0" aria-label="${dateStr}${isToday ? ' (today)' : ''}">
      <span class="cal-day-num">${d}</span>
      <div class="cal-dots">${dots}</div>
    </div>`;
  }

  grid.innerHTML = html;

  grid.querySelectorAll('.cal-cell[data-date]').forEach(cell => {
    cell.addEventListener('click', () => openDayModal(cell.dataset.date));
    cell.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') openDayModal(cell.dataset.date); });
  });
}

function renderWeeklyCalendar() {
  const { currentYear, currentMonth } = CalendarState;

  document.getElementById('calendar-month-view')?.classList.add('hidden');
  document.getElementById('calendar-week-view')?.classList.remove('hidden');

  // Compute week from first day of shown month (or today if same month)
  const now = new Date();
  const refDate = (currentYear === now.getFullYear() && currentMonth === now.getMonth())
    ? now
    : new Date(currentYear, currentMonth, 1);
  const weekStart = getWeekStart(refDate);

  // Update label
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 6);
  const labelEl = document.getElementById('calendar-month-label');
  if (labelEl) labelEl.textContent = `${formatDate(weekStart.toISOString().slice(0,10))} – ${formatDate(weekEnd.toISOString().slice(0,10))}`;

  const grid = document.getElementById('calendar-week-grid');
  if (!grid) return;

  const today = todayStr();
  let html = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart); d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().slice(0, 10);
    const events  = getEventsForDate(dateStr);
    const isToday = dateStr === today;
    html += `<div class="cal-week-col ${isToday ? 'cal-week-col--today' : ''}">
      <div class="cal-week-header">
        <span class="cal-week-day">${WEEKDAY_NAMES[d.getDay()].slice(0,3)}</span>
        <span class="cal-week-num ${isToday ? 'cal-week-num--today' : ''}">${d.getDate()}</span>
      </div>
      <div class="cal-week-events">
        ${events.length ? events.map(ev => `
          <div class="cal-week-event" style="background:${ev.color || 'var(--primary)'}20;border-left:2px solid ${ev.color || 'var(--primary)'}" title="${escHtml(ev.label)}">
            ${escHtml(ev.label.slice(0,24))}
          </div>`).join('') : '<span class="text-muted text-sm" style="font-size:0.75rem;padding:0.25rem">No events</span>'}
      </div>
    </div>`;
  }
  grid.innerHTML = html;
}

function buildEventMap(year, month) {
  const map = {};
  const addToMap = (dateStr, ev) => {
    if (!map[dateStr]) map[dateStr] = [];
    map[dateStr].push(ev);
  };

  // Assignments (deadline)
  AppState.assignments.forEach(a => {
    if (a.deadline && a.deadline.startsWith(`${year}-${String(month+1).padStart(2,'0')}`)) {
      const course = getCourseById(a.courseId);
      addToMap(a.deadline, { type: 'assignment', label: a.title, color: course?.color || '#FF6B6B' });
    }
  });

  // Exams
  AppState.examinations.forEach(e => {
    if (e.date && e.date.startsWith(`${year}-${String(month+1).padStart(2,'0')}`)) {
      const course = getCourseById(e.courseId);
      addToMap(e.date, { type: 'exam', label: e.title, color: course?.color || '#F59E0B' });
    }
  });

  // Timetable (recurring)
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const dayName = WEEKDAY_NAMES[dateObj.getDay()];
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    AppState.timetable.filter(e => e.day === dayName).forEach(e => {
      const course = getCourseById(e.courseId);
      addToMap(dateStr, { type: 'class', label: course ? course.name : 'Class', color: course?.color || '#6C63FF' });
    });
  }

  // Custom calendar events
  AppState.calendarEvents.forEach(ev => {
    if (ev.date && ev.date.startsWith(`${year}-${String(month+1).padStart(2,'0')}`)) {
      addToMap(ev.date, { type: 'event', label: ev.title, color: ev.color || '#10B981' });
    }
  });

  return map;
}

function getEventsForDate(dateStr) {
  const events = [];
  const d = new Date(dateStr + 'T00:00:00');
  const dayName = WEEKDAY_NAMES[d.getDay()];

  AppState.assignments.filter(a => a.deadline === dateStr).forEach(a => {
    const course = getCourseById(a.courseId);
    events.push({ type: 'assignment', label: a.title, color: course?.color || '#FF6B6B' });
  });
  AppState.examinations.filter(e => e.date === dateStr).forEach(e => {
    const course = getCourseById(e.courseId);
    events.push({ type: 'exam', label: e.title, color: course?.color || '#F59E0B' });
  });
  AppState.timetable.filter(e => e.day === dayName).forEach(e => {
    const course = getCourseById(e.courseId);
    events.push({ type: 'class', label: `${course ? course.name : 'Class'} (${e.startTime}–${e.endTime})`, color: course?.color || '#6C63FF' });
  });
  AppState.calendarEvents.filter(e => e.date === dateStr).forEach(ev => {
    events.push({ type: 'event', label: ev.title, color: ev.color || '#10B981' });
  });
  return events;
}

function navigateMonth(direction) {
  CalendarState.currentMonth += direction;
  if (CalendarState.currentMonth > 11) { CalendarState.currentMonth = 0;  CalendarState.currentYear++; }
  if (CalendarState.currentMonth < 0)  { CalendarState.currentMonth = 11; CalendarState.currentYear--; }
  renderCalendar();
}

function openDayModal(dateStr) {
  const events = getEventsForDate(dateStr);
  const eventList = events.length
    ? events.map(ev => `<div class="day-event-item day-event-item--${ev.type}" style="border-left:3px solid ${ev.color || 'var(--primary)'}">
        <span class="day-event-type">${ev.type}</span>
        <span class="day-event-label">${escHtml(ev.label)}</span>
      </div>`).join('')
    : '<p class="text-muted text-sm">No events on this day.</p>';

  const html = `<div class="day-modal-content">
    <h3 style="margin-bottom:1rem">${formatDate(dateStr)}</h3>
    <div class="day-events-list">${eventList}</div>
    <hr style="margin:1rem 0"/>
    <button class="btn btn-primary btn-sm" id="add-event-from-day" data-date="${escHtml(dateStr)}">
      + Add Event for this Day
    </button>
  </div>
  <div class="form-actions" style="margin-top:1rem">
    <button class="btn btn-secondary" id="modal-cancel">Close</button>
  </div>`;

  openModal(`Events – ${formatDate(dateStr)}`, html, () => {});
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
  document.getElementById('add-event-from-day')?.addEventListener('click', () => {
    closeModal();
    openAddEventModal(dateStr);
  });
}

function eventFormHtml(ev = {}, prefillDate = '') {
  return `<form id="event-form" novalidate>
    <div class="form-group">
      <label class="form-label" for="evf-title">Title <span class="required">*</span></label>
      <input class="form-input" id="evf-title" type="text" value="${escHtml(ev.title || '')}" placeholder="Event title" required maxlength="100"/>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="evf-date">Date <span class="required">*</span></label>
        <input class="form-input" id="evf-date" type="date" value="${escHtml(ev.date || prefillDate || '')}" required/>
      </div>
      <div class="form-group">
        <label class="form-label" for="evf-type">Type</label>
        <select class="form-input" id="evf-type">
          <option value="Academic"  ${ev.type === 'Academic'  ? 'selected' : ''}>Academic</option>
          <option value="Personal"  ${ev.type === 'Personal'  ? 'selected' : ''}>Personal</option>
          <option value="Reminder"  ${ev.type === 'Reminder'  ? 'selected' : ''}>Reminder</option>
        </select>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label" for="evf-desc">Description</label>
      <textarea class="form-input form-textarea" id="evf-desc" placeholder="Event details…" maxlength="300">${escHtml(ev.description || '')}</textarea>
    </div>
    <div class="form-group">
      <label class="form-label">Color</label>
      <div class="color-swatches" id="color-swatches">
        ${['#10B981','#6C63FF','#F59E0B','#EF4444','#3B82F6','#EC4899'].map(col =>
          `<button type="button" class="color-swatch ${(ev.color || '#10B981') === col ? 'selected' : ''}" data-color="${col}" style="background:${col}" aria-label="Color ${col}"></button>`
        ).join('')}
      </div>
      <input type="hidden" id="evf-color" value="${escHtml(ev.color || '#10B981')}"/>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancel</button>
      <button type="submit" class="btn btn-primary">${ev.id ? 'Save Changes' : 'Add Event'}</button>
    </div>
  </form>`;
}

function openAddEventModal(prefillDate) {
  openModal('Add Calendar Event', eventFormHtml({}, prefillDate), () => saveEvent(readEventForm()));
  attachColorSwatches();
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function openEditEventModal(id) {
  const ev = AppState.calendarEvents.find(e => e.id === id);
  if (!ev) return;
  openModal('Edit Event', eventFormHtml(ev), () => saveEvent(readEventForm(), id));
  attachColorSwatches();
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function readEventForm() {
  return {
    title:       document.getElementById('evf-title').value.trim(),
    date:        document.getElementById('evf-date').value,
    type:        document.getElementById('evf-type').value,
    description: document.getElementById('evf-desc').value.trim(),
    color:       document.getElementById('evf-color').value || '#10B981',
  };
}

function saveEvent(data, id) {
  if (!data.title || !data.date) { showToast('Title and date are required.', 'error'); return; }
  if (id) {
    const idx = AppState.calendarEvents.findIndex(e => e.id === id);
    if (idx !== -1) AppState.calendarEvents[idx] = { ...AppState.calendarEvents[idx], ...data };
    addActivity(`Updated event: ${data.title}`);
    showToast('Event updated.', 'success');
  } else {
    AppState.calendarEvents.push({ id: generateId(), ...data });
    addActivity(`Added event: ${data.title}`);
    showToast('Event added!', 'success');
  }
  saveState();
  renderCalendar();
  closeModal();
}

function deleteEvent(id) {
  const ev = AppState.calendarEvents.find(e => e.id === id);
  if (!ev) return;
  if (!confirm(`Delete event "${ev.title}"?`)) return;
  AppState.calendarEvents = AppState.calendarEvents.filter(e => e.id !== id);
  addActivity(`Deleted event: ${ev.title}`);
  saveState();
  renderCalendar();
  showToast('Event deleted.', 'info');
}

function attachCalendarListeners() {
  document.getElementById('cal-prev-btn')?.addEventListener('click', () => navigateMonth(-1));
  document.getElementById('cal-next-btn')?.addEventListener('click', () => navigateMonth(+1));
  document.getElementById('add-event-btn')?.addEventListener('click', () => openAddEventModal());

  const viewToggle = document.getElementById('calendar-view-toggle');
  if (viewToggle) {
    viewToggle.addEventListener('click', () => {
      CalendarState.view = CalendarState.view === 'month' ? 'week' : 'month';
      viewToggle.textContent = CalendarState.view === 'month' ? 'Weekly View' : 'Monthly View';
      viewToggle.setAttribute('aria-pressed', CalendarState.view === 'week');
      renderCalendar();
    });
  }
}


/* ============================================================
   SECTION 15 – STUDY GOALS MODULE
   ============================================================ */

function renderGoals(list) {
  const container = document.getElementById('goals-list');
  if (!container) return;
  const items = list !== undefined ? list : AppState.goals;

  if (!items.length) {
    container.innerHTML = `<div class="empty-state">
      <span class="empty-icon">🎯</span>
      <h3>${list && list !== AppState.goals ? 'No matching goals.' : 'No goals yet'}</h3>
      ${!list ? '<p>Set a study goal to stay motivated and track progress.</p><button class="btn btn-primary" id="add-goal-empty-btn">Add Goal</button>' : ''}
    </div>`;
    document.getElementById('add-goal-empty-btn')?.addEventListener('click', openAddGoalModal);
    return;
  }

  container.innerHTML = items.map(g => {
    const pct = Math.min(100, Math.max(0, Number(g.progressPercent) || 0));
    const isCompleted = g.completed || pct === 100;
    return `<div class="goal-card ${isCompleted ? 'goal-card--done' : ''}" data-id="${escHtml(g.id)}">
      <div class="goal-card-header">
        <div>
          <span class="goal-type-badge">${escHtml(g.type || 'Goal')}</span>
          <h3 class="goal-title">${escHtml(g.title)}</h3>
        </div>
        <div class="goal-actions">
          <button class="icon-btn icon-btn--sm update-goal-progress-btn" data-id="${escHtml(g.id)}" aria-label="Update progress" title="Update progress">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M18 15l-6-6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </button>
          <button class="icon-btn icon-btn--sm toggle-goal-btn" data-id="${escHtml(g.id)}" aria-label="${isCompleted ? 'Reopen' : 'Complete'}" title="${isCompleted ? 'Reopen' : 'Mark complete'}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button class="icon-btn icon-btn--sm edit-goal-btn" data-id="${escHtml(g.id)}" aria-label="Edit goal">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          </button>
          <button class="icon-btn icon-btn--sm icon-btn--danger delete-goal-btn" data-id="${escHtml(g.id)}" aria-label="Delete goal">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" stroke="currentColor" stroke-width="2"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" stroke="currentColor" stroke-width="2"/></svg>
          </button>
        </div>
      </div>
      <div class="goal-progress-row">
        <div class="progress-track">
          <div class="progress-fill progress-fill--goals" style="width:${pct}%" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"></div>
        </div>
        <span class="goal-pct-label">${pct}%</span>
      </div>
      <div class="goal-footer">
        ${g.targetDate ? `<span class="text-muted text-sm">🎯 Target: ${formatDate(g.targetDate)}</span>` : ''}
        <span class="badge ${isCompleted ? 'badge--success' : 'badge--info'}">${isCompleted ? '✓ Achieved' : 'In Progress'}</span>
      </div>
      ${g.notes ? `<p class="goal-notes text-muted text-sm">${escHtml(g.notes.slice(0,120))}${g.notes.length > 120 ? '…' : ''}</p>` : ''}
    </div>`;
  }).join('');

  container.querySelectorAll('.edit-goal-btn').forEach(btn =>
    btn.addEventListener('click', () => openEditGoalModal(btn.dataset.id)));
  container.querySelectorAll('.delete-goal-btn').forEach(btn =>
    btn.addEventListener('click', () => deleteGoal(btn.dataset.id)));
  container.querySelectorAll('.toggle-goal-btn').forEach(btn =>
    btn.addEventListener('click', () => toggleGoal(btn.dataset.id)));
  container.querySelectorAll('.update-goal-progress-btn').forEach(btn =>
    btn.addEventListener('click', () => openUpdateProgressModal(btn.dataset.id)));
}

function goalFormHtml(g = {}) {
  const types = ['Course Study','Assignment','Exam Prep','Weekly Target','Other'];
  return `<form id="goal-form" novalidate>
    <div class="form-group">
      <label class="form-label" for="gf-title">Goal Title <span class="required">*</span></label>
      <input class="form-input" id="gf-title" type="text" value="${escHtml(g.title || '')}" placeholder="Study goal…" required maxlength="120"/>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label" for="gf-type">Type <span class="required">*</span></label>
        <select class="form-input" id="gf-type" required>
          <option value="">Select type…</option>
          ${types.map(t => `<option value="${t}" ${g.type === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="gf-date">Target Date</label>
        <input class="form-input" id="gf-date" type="date" value="${escHtml(g.targetDate || '')}"/>
      </div>
    </div>
    <div class="form-group">
      <label class="form-label" for="gf-progress">Progress: <span id="gf-progress-val">${Number(g.progressPercent) || 0}%</span></label>
      <input class="form-input" type="range" id="gf-progress" min="0" max="100" step="5" value="${Number(g.progressPercent) || 0}" style="padding:0;height:auto"/>
    </div>
    <div class="form-group">
      <label class="form-label" for="gf-notes">Notes</label>
      <textarea class="form-input form-textarea" id="gf-notes" placeholder="Goal details…" maxlength="300">${escHtml(g.notes || '')}</textarea>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancel</button>
      <button type="submit" class="btn btn-primary">${g.id ? 'Save Changes' : 'Add Goal'}</button>
    </div>
  </form>`;
}

function attachGoalProgressSlider() {
  const slider = document.getElementById('gf-progress');
  const label  = document.getElementById('gf-progress-val');
  if (slider && label) {
    slider.addEventListener('input', () => { label.textContent = `${slider.value}%`; });
  }
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function openAddGoalModal() {
  openModal('Add Study Goal', goalFormHtml(), () => saveGoal(readGoalForm()));
  attachGoalProgressSlider();
}

function openEditGoalModal(id) {
  const g = AppState.goals.find(x => x.id === id);
  if (!g) return;
  openModal('Edit Goal', goalFormHtml(g), () => saveGoal(readGoalForm(), id));
  attachGoalProgressSlider();
}

function openUpdateProgressModal(id) {
  const g = AppState.goals.find(x => x.id === id);
  if (!g) return;
  const pct = Number(g.progressPercent) || 0;
  const html = `<form id="update-progress-form" novalidate>
    <div class="form-group">
      <label class="form-label">Goal: <strong>${escHtml(g.title)}</strong></label>
    </div>
    <div class="form-group">
      <label class="form-label" for="up-progress">Progress: <span id="up-progress-val">${pct}%</span></label>
      <input class="form-input" type="range" id="up-progress" min="0" max="100" step="5" value="${pct}" style="padding:0;height:auto"/>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-secondary" id="modal-cancel">Cancel</button>
      <button type="submit" class="btn btn-primary">Update</button>
    </div>
  </form>`;
  openModal('Update Progress', html, () => {
    const newPct = parseInt(document.getElementById('up-progress').value);
    updateGoalProgress(id, newPct);
    closeModal();
  });
  const slider = document.getElementById('up-progress');
  const label  = document.getElementById('up-progress-val');
  if (slider && label) slider.addEventListener('input', () => { label.textContent = `${slider.value}%`; });
  document.getElementById('modal-cancel')?.addEventListener('click', closeModal);
}

function readGoalForm() {
  return {
    title:           document.getElementById('gf-title').value.trim(),
    type:            document.getElementById('gf-type').value,
    targetDate:      document.getElementById('gf-date').value,
    progressPercent: parseInt(document.getElementById('gf-progress').value) || 0,
    notes:           document.getElementById('gf-notes').value.trim(),
  };
}

function saveGoal(data, id) {
  if (!data.title || !data.type) { showToast('Title and type are required.', 'error'); return; }
  if (id) {
    const idx = AppState.goals.findIndex(g => g.id === id);
    if (idx !== -1) AppState.goals[idx] = { ...AppState.goals[idx], ...data };
    addActivity(`Updated goal: ${data.title}`);
    showToast('Goal updated.', 'success');
  } else {
    AppState.goals.push({ id: generateId(), completed: false, ...data });
    addActivity(`Added goal: ${data.title}`);
    showToast('Goal added!', 'success');
  }
  saveState();
  renderGoals();
  closeModal();
}

function deleteGoal(id) {
  const g = AppState.goals.find(x => x.id === id);
  if (!g) return;
  if (!confirm(`Delete goal "${g.title}"?`)) return;
  AppState.goals = AppState.goals.filter(x => x.id !== id);
  addActivity(`Deleted goal: ${g.title}`);
  saveState();
  renderGoals();
  showToast('Goal deleted.', 'info');
}

function toggleGoal(id) {
  const g = AppState.goals.find(x => x.id === id);
  if (!g) return;
  g.completed = !g.completed;
  if (g.completed) g.progressPercent = 100;
  addActivity(`${g.completed ? 'Achieved' : 'Reopened'} goal: ${g.title}`);
  saveState();
  renderGoals();
  showToast(g.completed ? 'Goal achieved! 🎉' : 'Goal reopened.', g.completed ? 'success' : 'info');
}

function updateGoalProgress(id, percent) {
  const g = AppState.goals.find(x => x.id === id);
  if (!g) return;
  g.progressPercent = percent;
  if (percent === 100) g.completed = true;
  saveState();
  renderGoals();
  showToast('Progress updated.', 'success');
}

function attachGoalListeners() {
  document.getElementById('add-goal-btn')?.addEventListener('click', openAddGoalModal);
}


/* ============================================================
   SECTION 16 – PROGRESS DASHBOARD MODULE
   ============================================================ */

function renderProgress() {
  renderAssignmentsChart();
  renderTasksChart();
  renderGoalsChart();
  renderWeeklyProductivityChart();
}

function updateDonutChart(chartId, pct, color1, color2) {
  const el = document.getElementById(chartId);
  if (!el) return;
  const c1 = color1 || 'var(--success)';
  const c2 = color2 || 'var(--border)';
  el.style.background = `conic-gradient(${c1} ${pct}%, ${c2} ${pct}%)`;
  const textEl = document.getElementById(`${chartId}-pct`);
  if (textEl) textEl.textContent = `${Math.round(pct)}%`;
}

function renderAssignmentsChart() {
  const total     = AppState.assignments.length;
  const completed = AppState.assignments.filter(a => a.completed).length;
  const pending   = total - completed;
  const pct = total > 0 ? (completed / total) * 100 : 0;

  updateDonutChart('assignments-chart', pct, 'var(--success)', 'var(--danger)');
  const compEl = document.getElementById('assignments-chart-completed');
  const pendEl = document.getElementById('assignments-chart-pending');
  if (compEl) compEl.textContent = completed;
  if (pendEl) pendEl.textContent = pending;
}

function renderTasksChart() {
  const total     = AppState.tasks.length;
  const completed = AppState.tasks.filter(t => t.completed).length;
  const pending   = total - completed;
  const pct = total > 0 ? (completed / total) * 100 : 0;

  updateDonutChart('tasks-chart', pct, 'var(--success)', 'var(--warning)');
  const compEl = document.getElementById('tasks-chart-completed');
  const pendEl = document.getElementById('tasks-chart-pending');
  if (compEl) compEl.textContent = completed;
  if (pendEl) pendEl.textContent = pending;
}

function renderGoalsChart() {
  const total     = AppState.goals.length;
  const completed = AppState.goals.filter(g => g.completed || Number(g.progressPercent) === 100).length;
  const inProg    = total - completed;
  const pct = total > 0 ? (completed / total) * 100 : 0;

  updateDonutChart('goals-chart', pct, 'var(--primary)', 'var(--text-muted)');
  const compEl = document.getElementById('goals-chart-completed');
  const pendEl = document.getElementById('goals-chart-pending');
  if (compEl) compEl.textContent = completed;
  if (pendEl) pendEl.textContent = inProg;
}

function renderWeeklyProductivityChart() {
  const chartEl = document.getElementById('weekly-productivity-chart');
  if (!chartEl) return;

  const weekStart = getWeekStart(new Date());
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart); d.setDate(d.getDate() + i);
    days.push(d);
  }

  // Count completed tasks + assignments per day
  const counts = days.map(d => {
    const dateStr = d.toISOString().slice(0, 10);
    const tasksCount = AppState.tasks.filter(t => t.completed && t.dueDate === dateStr).length;
    const assignCount = AppState.assignments.filter(a => a.completed && a.deadline === dateStr).length;
    return tasksCount + assignCount;
  });

  const max = Math.max(...counts, 1);
  const dayLabels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

  chartEl.innerHTML = days.map((d, i) => {
    const pct = Math.round((counts[i] / max) * 100);
    const isToday = d.toISOString().slice(0,10) === todayStr();
    return `<div class="bar-chart-col">
      <span class="bar-chart-value">${counts[i]}</span>
      <div class="bar-chart-bar-wrap">
        <div class="bar-chart-bar ${isToday ? 'bar-chart-bar--today' : ''}" style="height:${pct}%" title="${counts[i]} completed"></div>
      </div>
      <span class="bar-chart-label ${isToday ? 'bar-chart-label--today' : ''}">${dayLabels[i]}</span>
    </div>`;
  }).join('');
}


/* ============================================================
   SECTION 17 – SETTINGS MODULE
   ============================================================ */

function renderSettings() {
  const nameInput = document.getElementById('settings-display-name');
  if (nameInput) nameInput.value = AppState.settings.displayName || '';

  const toggle = document.getElementById('theme-toggle-settings');
  if (toggle) toggle.setAttribute('aria-checked', AppState.settings.theme === 'dark' ? 'true' : 'false');
}

function saveDisplayName() {
  const input = document.getElementById('settings-display-name');
  if (!input) return;
  const name = input.value.trim().slice(0, 60);
  AppState.settings.displayName = name;
  saveState();
  setWelcomeInfo();
  showToast('Display name saved.', 'success');
}

function exportData() {
  const dateStr = new Date().toISOString().slice(0, 10);
  const json = JSON.stringify(AppState, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `studyflow-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Data exported!', 'success');
}

function clearAllData() {
  if (!confirm('This will permanently delete all your courses, assignments, exams, tasks, goals, and events.\n\nAre you sure?')) return;
  AppState.courses        = [];
  AppState.timetable      = [];
  AppState.assignments    = [];
  AppState.examinations   = [];
  AppState.tasks          = [];
  AppState.calendarEvents = [];
  AppState.goals          = [];
  AppState.activities     = [];
  AppState.settings       = { displayName: '', theme: AppState.settings.theme };
  saveState();
  renderDashboard();
  showToast('All data cleared.', 'info');
}

function attachSettingsListeners() {
  document.getElementById('save-name-btn')?.addEventListener('click', saveDisplayName);
  document.getElementById('export-data-btn')?.addEventListener('click', exportData);
  document.getElementById('clear-data-btn')?.addEventListener('click', clearAllData);

  const toggle = document.getElementById('theme-toggle-settings');
  if (toggle) toggle.addEventListener('click', toggleTheme);

  const themeToggleSidebar = document.getElementById('theme-toggle-sidebar');
  if (themeToggleSidebar) themeToggleSidebar.addEventListener('click', toggleTheme);

  const themeToggleMobile = document.getElementById('theme-toggle-mobile');
  if (themeToggleMobile) themeToggleMobile.addEventListener('click', toggleTheme);
}


/* ============================================================
   SECTION 18 – NOTIFICATIONS
   ============================================================ */

function checkNotifications() {
  const today = todayStr();
  let overdueCount = 0;

  // Overdue assignments
  AppState.assignments.forEach(a => {
    if (!a.completed && a.deadline && a.deadline < today) {
      if (overdueCount < 3) {
        showToast(`Overdue: "${a.title}"`, 'error');
        overdueCount++;
      }
    }
  });

  // Exams in next 3 days
  for (let i = 0; i <= 3; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    const dStr = d.toISOString().slice(0, 10);
    AppState.examinations.forEach(e => {
      if (e.date === dStr) {
        const days = getCountdown(e.date);
        const when = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `in ${days} days`;
        showToast(`Exam "${e.title}" – ${when}!`, 'warning');
      }
    });
  }
}


/* ============================================================
   SECTION 19 – INITIALIZATION
   ============================================================ */

function openQuickAddModal() {
  const html = `
    <p class="quick-add-modal-subtitle">Choose what you want to add to StudyFlow:</p>
    <div class="quick-add-modal-grid" role="group" aria-label="Quick Add options">
      <button type="button" class="quick-add-modal-option" data-action="assignment">
        <span class="quick-add-modal-icon" aria-hidden="true">📝</span>
        <span class="quick-add-modal-text">
          <span class="quick-add-modal-title">Add Assignment</span>
          <span class="quick-add-modal-desc">Track deadlines &amp; priorities</span>
        </span>
      </button>
      <button type="button" class="quick-add-modal-option" data-action="task">
        <span class="quick-add-modal-icon" aria-hidden="true">✅</span>
        <span class="quick-add-modal-text">
          <span class="quick-add-modal-title">Add Study Task</span>
          <span class="quick-add-modal-desc">Plan your daily study items</span>
        </span>
      </button>
      <button type="button" class="quick-add-modal-option" data-action="exam">
        <span class="quick-add-modal-icon" aria-hidden="true">🎓</span>
        <span class="quick-add-modal-text">
          <span class="quick-add-modal-title">Add Exam</span>
          <span class="quick-add-modal-desc">Schedule upcoming exams</span>
        </span>
      </button>
      <button type="button" class="quick-add-modal-option" data-action="course">
        <span class="quick-add-modal-icon" aria-hidden="true">📖</span>
        <span class="quick-add-modal-text">
          <span class="quick-add-modal-title">Add Course</span>
          <span class="quick-add-modal-desc">Create a new course</span>
        </span>
      </button>
    </div>`;

  openModal('Quick Add', html, () => {});

  const modalBody = document.getElementById('modal-body');
  if (!modalBody) return;

  modalBody.querySelectorAll('.quick-add-modal-option').forEach(opt => {
    opt.addEventListener('click', () => {
      const action = opt.dataset.action;
      if (action === 'assignment') openAddAssignmentModal();
      else if (action === 'task')  openAddTaskModal();
      else if (action === 'exam')  openAddExamModal();
      else if (action === 'course') openAddCourseModal();
    });
  });
}

function attachQuickAddDropdown() {
  const btn = document.getElementById('dashboard-quick-add');
  const dropdown = document.getElementById('quick-add-dropdown');
  if (!btn) return;

  // Hide legacy dropdown if still present in DOM
  if (dropdown) {
    dropdown.classList.remove('quick-add-open');
    dropdown.setAttribute('aria-hidden', 'true');
  }

  btn.addEventListener('click', e => {
    e.stopPropagation();
    btn.setAttribute('aria-expanded', 'true');
    openQuickAddModal();
  });
}

function attachStatCardClicks() {
  const mapping = {
    'stat-total-courses':       'courses',
    'stat-pending-assignments': 'assignments',
    'stat-upcoming-exams':      'examinations',
    'stat-completed-tasks':     'tasks',
  };
  Object.entries(mapping).forEach(([elId, page]) => {
    // The stat value is inside a .stat-card article – find the card
    const valueEl = document.getElementById(elId);
    if (!valueEl) return;
    const card = valueEl.closest('.stat-card');
    if (card) {
      card.style.cursor = 'pointer';
      card.addEventListener('click', () => showPage(page));
    }
  });
}

function attachAllListeners() {
  attachNavListeners();
  attachModalListeners();
  attachSettingsListeners();
  attachAssignmentListeners();
  attachExamListeners();
  attachTaskListeners();
  attachCalendarListeners();
  attachGoalListeners();
  attachCoursesSearch();

  // Page-level add buttons
  document.getElementById('add-course-btn')?.addEventListener('click', openAddCourseModal);
  document.getElementById('add-schedule-btn')?.addEventListener('click', openAddScheduleModal);

  // Quick Add dropdown
  attachQuickAddDropdown();

  // Stat card clicks
  attachStatCardClicks();
}

document.addEventListener('DOMContentLoaded', () => {
  initState();
  attachAllListeners();
  showPage('dashboard');

  // Notifications after slight delay so UI is ready
  setTimeout(checkNotifications, 1000);
});

/* ============================================================
   GPA CALCULATOR MODULE
   ============================================================ */

// -- Configuration: edit these values to match your university's grading scale --
const GPA_GRADE_POINTS = {
  'A+': 4.0,
  'A':  4.0,
  'A-': 3.7,
  'B+': 3.3,
  'B':  3.0,
  'B-': 2.7,
  'C+': 2.3,
  'C':  2.0,
  'C-': 1.7,
  'D':  1.0,
  'F':  0.0,
};

const GPA_STORAGE_KEY = 'sf_gpa_courses';
let gpaCourses = [];
let gpaEditId = null;
let gpaInitialized = false;

// -- Storage helpers --

function loadGpaCourses() {
  try {
    const raw = localStorage.getItem(GPA_STORAGE_KEY);
    gpaCourses = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(gpaCourses)) gpaCourses = [];
  } catch {
    gpaCourses = [];
  }
}

function saveGpaCourses() {
  try {
    localStorage.setItem(GPA_STORAGE_KEY, JSON.stringify(gpaCourses));
  } catch {}
}

// -- Calculation --

function calculateGPA() {
  const totalCourses = gpaCourses.length;
  let totalCredits = 0;
  let totalPoints = 0;

  gpaCourses.forEach(course => {
    const credits = Number(course.credits);
    const pts = credits * (GPA_GRADE_POINTS[course.grade] ?? 0);
    totalCredits += credits;
    totalPoints  += pts;
  });

  const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
  return { totalCourses, totalCredits, totalPoints, gpa };
}

// -- Render --

function renderGpaTable() {
  const tbody      = document.getElementById('gpa-table-body');
  const emptyState = document.getElementById('gpa-empty-state');
  if (!tbody) return;

  const { totalCourses, totalCredits, totalPoints, gpa } = calculateGPA();

  // Update summary cards
  const elCourses = document.getElementById('gpa-total-courses');
  const elCredits = document.getElementById('gpa-total-credits');
  const elPoints  = document.getElementById('gpa-total-points');
  const elResult  = document.getElementById('gpa-result');
  if (elCourses) elCourses.textContent = totalCourses;
  if (elCredits) elCredits.textContent = totalCredits;
  if (elPoints)  elPoints.textContent  = totalPoints.toFixed(2);
  if (elResult)  elResult.textContent  = gpa.toFixed(2);

  // Toggle empty state
  if (emptyState) emptyState.style.display = gpaCourses.length ? 'none' : 'block';

  // Rebuild table rows
  if (!gpaCourses.length) {
    tbody.innerHTML = '';
    return;
  }

  tbody.innerHTML = gpaCourses.map(course => {
    const gradePoints = (Number(course.credits) * (GPA_GRADE_POINTS[course.grade] ?? 0)).toFixed(2);
    return `<tr>
      <td>${escHtml(course.name)}</td>
      <td>${escHtml(course.code)}</td>
      <td>${escHtml(String(course.credits))}</td>
      <td><span class="gpa-grade-badge">${escHtml(course.grade)}</span></td>
      <td>${gradePoints}</td>
      <td>
        <div class="gpa-actions-cell">
          <button class="gpa-btn-edit" data-id="${escHtml(course.id)}" aria-label="Edit course">Edit</button>
          <button class="gpa-btn-delete" data-id="${escHtml(course.id)}" aria-label="Delete course">Delete</button>
        </div>
      </td>
    </tr>`;
  }).join('');

  // Attach row button listeners
  tbody.querySelectorAll('.gpa-btn-edit').forEach(btn =>
    btn.addEventListener('click', () => handleGpaEdit(btn.dataset.id)));
  tbody.querySelectorAll('.gpa-btn-delete').forEach(btn =>
    btn.addEventListener('click', () => handleGpaDelete(btn.dataset.id)));
}

// -- Initialise (called once on first navigation to GPA page) --

function initGpaCalculator() {
  loadGpaCourses();

  const addBtn = document.getElementById('gpa-add-btn');
  if (addBtn) addBtn.addEventListener('click', handleGpaAdd);
}

// -- Form handlers --

function handleGpaAdd() {
  const nameEl    = document.getElementById('gpa-course-name');
  const codeEl    = document.getElementById('gpa-course-code');
  const creditsEl = document.getElementById('gpa-credit-hours');
  const gradeEl   = document.getElementById('gpa-grade');

  const name    = nameEl    ? nameEl.value.trim()    : '';
  const code    = codeEl    ? codeEl.value.trim()    : '';
  const credits = creditsEl ? creditsEl.value.trim() : '';
  const grade   = gradeEl   ? gradeEl.value          : '';

  // Validation
  if (!name) {
    showToast('Course name is required.', 'error');
    if (nameEl) nameEl.focus();
    return;
  }
  if (!code) {
    showToast('Course code is required.', 'error');
    if (codeEl) codeEl.focus();
    return;
  }
  const creditsNum = parseInt(credits, 10);
  if (!credits || isNaN(creditsNum) || creditsNum < 1 || creditsNum > 6) {
    showToast('Credit hours must be a whole number between 1 and 6.', 'error');
    if (creditsEl) creditsEl.focus();
    return;
  }
  if (!grade || !(grade in GPA_GRADE_POINTS)) {
    showToast('Please select a valid grade.', 'error');
    if (gradeEl) gradeEl.focus();
    return;
  }

  if (gpaEditId) {
    // Update existing
    const idx = gpaCourses.findIndex(c => c.id === gpaEditId);
    if (idx !== -1) {
      gpaCourses[idx] = { ...gpaCourses[idx], name, code, credits: creditsNum, grade };
    }
    showToast('Course updated.', 'success');
  } else {
    // Add new
    gpaCourses.push({ id: generateId(), name, code, credits: creditsNum, grade });
    showToast('Course added!', 'success');
  }

  saveGpaCourses();
  renderGpaTable();
  resetGpaForm();
}

function handleGpaDelete(id) {
  const course = gpaCourses.find(c => c.id === id);
  if (!course) return;
  if (!confirm(`Delete "${course.name}" from your GPA calculation?\nThis cannot be undone.`)) return;

  gpaCourses = gpaCourses.filter(c => c.id !== id);
  saveGpaCourses();
  renderGpaTable();
  showToast('Course removed.', 'info');

  // If we were editing this course, reset the form
  if (gpaEditId === id) resetGpaForm();
}

function handleGpaEdit(id) {
  const course = gpaCourses.find(c => c.id === id);
  if (!course) return;

  const nameEl    = document.getElementById('gpa-course-name');
  const codeEl    = document.getElementById('gpa-course-code');
  const creditsEl = document.getElementById('gpa-credit-hours');
  const gradeEl   = document.getElementById('gpa-grade');
  const editIdEl  = document.getElementById('gpa-edit-id');
  const addBtn    = document.getElementById('gpa-add-btn');

  if (nameEl)    nameEl.value    = course.name;
  if (codeEl)    codeEl.value    = course.code;
  if (creditsEl) creditsEl.value = course.credits;
  if (gradeEl)   gradeEl.value   = course.grade;
  if (editIdEl)  editIdEl.value  = course.id;
  if (addBtn)    addBtn.textContent = 'Update Course';

  gpaEditId = id;

  // Scroll form into view
  const formCard = document.querySelector('.gpa-form-card');
  if (formCard) formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetGpaForm() {
  const nameEl    = document.getElementById('gpa-course-name');
  const codeEl    = document.getElementById('gpa-course-code');
  const creditsEl = document.getElementById('gpa-credit-hours');
  const gradeEl   = document.getElementById('gpa-grade');
  const editIdEl  = document.getElementById('gpa-edit-id');
  const addBtn    = document.getElementById('gpa-add-btn');

  if (nameEl)    nameEl.value    = '';
  if (codeEl)    codeEl.value    = '';
  if (creditsEl) creditsEl.value = '';
  if (gradeEl)   gradeEl.value   = '';
  if (editIdEl)  editIdEl.value  = '';
  if (addBtn)    addBtn.textContent = 'Add Course';

  gpaEditId = null;
}

// =======================================================
// STUDY SESSION TRACKER
// =======================================================

const TRACKER_KEY = 'sf_study_sessions';
let trackerSessions = [];
let trackerTimerInterval = null;
let trackerStartTime = null;
let trackerPausedElapsed = 0;
let trackerPauseStart = null;
let trackerState = 'idle'; // 'idle' | 'running' | 'paused'
let trackerInitialized = false;

function loadTrackerSessions() {
  try {
    const raw = localStorage.getItem(TRACKER_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

function saveTrackerSessions() {
  try { localStorage.setItem(TRACKER_KEY, JSON.stringify(trackerSessions)); } catch {}
}

function formatDuration(ms) {
  if (ms < 0) ms = 0;
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function formatTrackerTime(ms) {
  if (ms < 0) ms = 0;
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function getElapsedMs() {
  if (!trackerStartTime) return trackerPausedElapsed;
  if (trackerState === 'paused') return trackerPausedElapsed;
  return trackerPausedElapsed + (Date.now() - trackerStartTime.getTime());
}

function updateTimerDisplay() {
  const el = document.getElementById('tracker-timer');
  if (!el) return;
  el.textContent = formatDuration(getElapsedMs());
  if (trackerState === 'running') {
    el.classList.add('tracker-running');
  } else {
    el.classList.remove('tracker-running');
  }
}

function startTrackerSession() {
  const select = document.getElementById('tracker-course-select');
  if (!select || !select.value) {
    showToast('Please select a course first.', 'warning');
    return;
  }
  trackerStartTime = new Date();
  trackerPausedElapsed = 0;
  trackerPauseStart = null;
  trackerState = 'running';

  const startBtn = document.getElementById('tracker-start-btn');
  const pauseBtn = document.getElementById('tracker-pause-btn');
  const endBtn   = document.getElementById('tracker-end-btn');
  const infoEl   = document.getElementById('tracker-session-info');

  if (startBtn) startBtn.style.display = 'none';
  if (pauseBtn) {
    pauseBtn.style.display = '';
    pauseBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="6" y="4" width="4" height="16" fill="currentColor"/><rect x="14" y="4" width="4" height="16" fill="currentColor"/></svg> Pause';
  }
  if (endBtn) endBtn.style.display = '';
  if (select) select.disabled = true;

  const timeStr = trackerStartTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  if (infoEl) infoEl.textContent = `Session started at ${timeStr}`;

  trackerTimerInterval = setInterval(updateTimerDisplay, 1000);
  updateTimerDisplay();
}

function pauseTrackerSession() {
  if (trackerState !== 'running') return;
  trackerPausedElapsed = getElapsedMs();
  trackerPauseStart = Date.now();
  clearInterval(trackerTimerInterval);
  trackerTimerInterval = null;
  trackerState = 'paused';

  const pauseBtn = document.getElementById('tracker-pause-btn');
  if (pauseBtn) pauseBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><polygon points="5,3 19,12 5,21" fill="currentColor"/></svg> Resume';
  updateTimerDisplay();
}

function resumeTrackerSession() {
  if (trackerState !== 'paused') return;
  trackerStartTime = new Date();
  trackerPauseStart = null;
  trackerState = 'running';

  const pauseBtn = document.getElementById('tracker-pause-btn');
  if (pauseBtn) pauseBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="6" y="4" width="4" height="16" fill="currentColor"/><rect x="14" y="4" width="4" height="16" fill="currentColor"/></svg> Pause';

  trackerTimerInterval = setInterval(updateTimerDisplay, 1000);
  updateTimerDisplay();
}

function endTrackerSession() {
  if (trackerState === 'idle') return;
  clearInterval(trackerTimerInterval);
  trackerTimerInterval = null;

  const durationMs = getElapsedMs();
  if (durationMs < 1000) {
    showToast('Session too short to record (less than 1 second).', 'warning');
    resetTrackerUI();
    return;
  }

  const select     = document.getElementById('tracker-course-select');
  const courseId   = select ? select.value : '';
  const course     = AppState.courses.find(c => c.id === courseId);
  const courseName = course ? course.name : 'Unknown Course';

  const now     = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const endTimeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const startTimeStr = trackerStartTime
    ? new Date(now.getTime() - durationMs).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    : '—';

  const session = {
    id:          generateId(),
    courseId,
    courseName,
    date:        dateStr,
    startTime:   startTimeStr,
    endTime:     endTimeStr,
    durationMs,
    durationStr: formatTrackerTime(durationMs),
  };

  trackerSessions.push(session);
  saveTrackerSessions();
  renderTrackerHistory();
  updateTrackerStats();
  renderDashboardStudyTrackerSummary();
  resetTrackerUI();
  showToast(`Session saved! ${formatTrackerTime(durationMs)} of ${escHtml(courseName)} recorded.`, 'success');
}

function resetTrackerUI() {
  clearInterval(trackerTimerInterval);
  trackerTimerInterval = null;
  trackerStartTime     = null;
  trackerPausedElapsed = 0;
  trackerPauseStart    = null;
  trackerState         = 'idle';

  const timerEl  = document.getElementById('tracker-timer');
  const startBtn = document.getElementById('tracker-start-btn');
  const pauseBtn = document.getElementById('tracker-pause-btn');
  const endBtn   = document.getElementById('tracker-end-btn');
  const select   = document.getElementById('tracker-course-select');
  const infoEl   = document.getElementById('tracker-session-info');

  if (timerEl)  { timerEl.textContent = '00:00:00'; timerEl.classList.remove('tracker-running'); }
  if (startBtn) startBtn.style.display = '';
  if (pauseBtn) pauseBtn.style.display = 'none';
  if (endBtn)   endBtn.style.display   = 'none';
  if (select)   select.disabled = false;
  if (infoEl)   infoEl.textContent = '';
}

function deleteTrackerSession(id) {
  const session = trackerSessions.find(s => s.id === id);
  if (!session) return;
  if (!confirm(`Delete the ${session.durationStr} session for ${session.courseName} on ${session.date}?`)) return;
  trackerSessions = trackerSessions.filter(s => s.id !== id);
  saveTrackerSessions();
  renderTrackerHistory();
  updateTrackerStats();
  renderDashboardStudyTrackerSummary();
  showToast('Session deleted.', 'info');
}

function renderTrackerHistory() {
  const tbody   = document.getElementById('tracker-history-body');
  const emptyEl = document.getElementById('tracker-history-empty');
  const tableEl = document.getElementById('tracker-history-table');
  if (!tbody) return;

  const sorted = [...trackerSessions].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return b.startTime.localeCompare(a.startTime);
  });

  if (!sorted.length) {
    if (emptyEl) emptyEl.style.display = '';
    if (tableEl) tableEl.style.display = 'none';
    tbody.innerHTML = '';
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (tableEl) tableEl.style.display = '';

  tbody.innerHTML = sorted.map(s => `<tr>
    <td>${escHtml(s.courseName)}</td>
    <td>${escHtml(s.date)}</td>
    <td>${escHtml(s.startTime)}</td>
    <td>${escHtml(s.endTime)}</td>
    <td>${escHtml(s.durationStr)}</td>
    <td>
      <button class="gpa-btn-delete tracker-delete-btn" data-id="${escHtml(s.id)}" aria-label="Delete session">Delete</button>
    </td>
  </tr>`).join('');

  tbody.querySelectorAll('.tracker-delete-btn').forEach(btn =>
    btn.addEventListener('click', () => deleteTrackerSession(btn.dataset.id)));
}

function updateTrackerStats() {
  const today     = todayStr();
  const weekStart = getWeekStart(new Date());

  const todayMs   = trackerSessions
    .filter(s => s.date === today)
    .reduce((sum, s) => sum + s.durationMs, 0);

  const weekMs = trackerSessions
    .filter(s => {
      const d = new Date(s.date + 'T00:00:00');
      const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);
      return d >= weekStart && d < weekEnd;
    })
    .reduce((sum, s) => sum + s.durationMs, 0);

  const count  = trackerSessions.length;
  const avgMs  = count > 0 ? Math.floor(trackerSessions.reduce((sum, s) => sum + s.durationMs, 0) / count) : 0;

  const todayEl    = document.getElementById('tracker-stat-today');
  const weekEl     = document.getElementById('tracker-stat-week');
  const sessionsEl = document.getElementById('tracker-stat-sessions');
  const avgEl      = document.getElementById('tracker-stat-avg');

  if (todayEl)    todayEl.textContent    = formatTrackerTime(todayMs);
  if (weekEl)     weekEl.textContent     = formatTrackerTime(weekMs);
  if (sessionsEl) sessionsEl.textContent = count;
  if (avgEl)      avgEl.textContent      = formatTrackerTime(avgMs);
}

function populateTrackerCourseSelect() {
  const select = document.getElementById('tracker-course-select');
  if (!select) return;
  const current = select.value;
  select.innerHTML = '<option value="">Select a course...</option>' +
    AppState.courses.map(c =>
      `<option value="${escHtml(c.id)}" ${c.id === current ? 'selected' : ''}>${escHtml(c.name)} (${escHtml(c.code)})</option>`
    ).join('');
}

function initStudyTracker() {
  trackerSessions = loadTrackerSessions();

  const startBtn = document.getElementById('tracker-start-btn');
  const pauseBtn = document.getElementById('tracker-pause-btn');
  const endBtn   = document.getElementById('tracker-end-btn');

  startBtn?.addEventListener('click', startTrackerSession);
  endBtn?.addEventListener('click', endTrackerSession);
  pauseBtn?.addEventListener('click', () => {
    if (trackerState === 'running') pauseTrackerSession();
    else if (trackerState === 'paused') resumeTrackerSession();
  });
}

function renderDashboardStudyTrackerSummary() {
  const container = document.getElementById('dashboard-tracker-summary');
  if (!container) return;

  const sessions = trackerInitialized ? trackerSessions : loadTrackerSessions();
  const today = todayStr();
  const todaySessions = sessions.filter(s => s && s.date === today);

  if (!todaySessions.length) {
    container.innerHTML = `<div class="empty-state empty-state--small">
      <span class="empty-icon">⏱️</span>
      <p>No study sessions yet today. Start your first session!</p>
    </div>`;
    return;
  }

  const totalTodayMs = todaySessions.reduce((sum, s) => sum + (Number(s.durationMs) || 0), 0);
  const completedCount = todaySessions.length;

  // Most recent completed session (sessions are appended chronologically; prefer latest entry today)
  const mostRecent = todaySessions[todaySessions.length - 1];
  const recentCourse = (mostRecent.courseId && getCourseById(mostRecent.courseId)?.name)
    || mostRecent.courseName
    || 'Unknown Course';

  container.innerHTML = `
    <div class="tracker-summary-grid">
      <div class="tracker-summary-item">
        <span class="tracker-summary-label">Total Study Time Today</span>
        <span class="tracker-summary-value tracker-summary-value--accent">${escHtml(formatTrackerTime(totalTodayMs))}</span>
      </div>
      <div class="tracker-summary-item">
        <span class="tracker-summary-label">Completed Sessions Today</span>
        <span class="tracker-summary-value">${completedCount}</span>
      </div>
      <div class="tracker-summary-item">
        <span class="tracker-summary-label">Most Recently Studied</span>
        <span class="tracker-summary-value tracker-summary-value--course">${escHtml(recentCourse)}</span>
      </div>
    </div>`;
}

function renderTrackerPage() {
  if (!trackerInitialized) {
    initStudyTracker();
    trackerInitialized = true;
  }
  populateTrackerCourseSelect();
  updateTrackerStats();
  renderTrackerHistory();
}
