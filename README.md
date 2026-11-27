# StudyFlow – University Student Planner

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat&logo=javascript&logoColor=black)
![LocalStorage](https://img.shields.io/badge/Storage-LocalStorage-6C63FF?style=flat)
![No Dependencies](https://img.shields.io/badge/Dependencies-None-10B981?style=flat)

A professional, feature-rich academic management application built for university students. Manage courses, assignments, exams, study tasks, and goals in one polished dashboard — no server, no build step, no frameworks.

---

## Features

### 📊 Dashboard
Personalized welcome with today's date, four live stat cards (courses, pending assignments, upcoming exams, completed tasks), today's class schedule, upcoming assignments and exams panels, a recent-activity feed, and a weekly task progress bar. All numbers update automatically as data changes.

### 📖 My Courses
Create and manage every enrolled course with a name, code, instructor, credit hours, semester, description, and a color identity. Courses display as cards with a colored accent strip. Full search with 300 ms debounce, plus edit and delete with cascade removal of related timetable entries, assignments, exams, and tasks.

### 🗓 Timetable
Interactive weekly grid spanning Monday through Saturday. Add class slots with course, day, start/end time, and classroom. Overlap detection warns you when two classes collide on the same day. Each slot shows the course color, name, time range, and room.

### 📝 Assignments
Full CRUD with title, course, description, deadline, and priority (Low / Medium / High). Smart deadline badges: **Overdue**, **Due Today**, **Due Soon**, **Upcoming**, and **Completed**. Filter by course, priority, and status; search by title or description; sort by deadline, priority, or title. Toggle completion with a single click.

### ⏱ Examinations
Exam planner with title, course, date, time, location, and description. Each exam card shows a live countdown — number of days remaining, "Today!", or "Past". Filter by course. Urgent exams (≤ 3 days) are highlighted.

### ✅ Study Tasks
Daily task manager with title, priority, due date, and notes. Daily progress bar counts completed vs. total tasks due today. Checkbox toggling, priority/status filters, and an optional edit modal. Completed tasks render with strikethrough styling.

### 📅 Calendar
Monthly and weekly calendar views with one-click navigation between months. Events are automatically pulled from assignments (deadline), exams (date), timetable (recurring by weekday), and custom calendar events you create. Clicking any day opens a summary modal and lets you add a new event directly for that date. Color-coded dots distinguish event types.

### 🎯 Study Goals
Create goals with a title, type (Course Study / Assignment / Exam Prep / Weekly Target / Other), target date, notes, and a progress slider (0–100 %). Goals display a visual progress bar and a live percentage label. Quick-update progress from the card without opening the full edit form. Mark goals as achieved (auto-sets to 100 %).

### 📈 Progress Dashboard
Visual academic analytics built entirely from live data:
- **Assignments** – donut ring chart (completed vs. pending).
- **Study Tasks** – donut ring chart (completed vs. pending).
- **Study Goals** – donut ring chart (achieved vs. in progress).
- **Weekly Productivity** – bar chart of tasks and assignments completed per day this week.

All charts use CSS `conic-gradient` and DOM elements — no Canvas or charting libraries required.

### ⚙️ Settings
Set a display name shown on the dashboard. Toggle between light and dark themes (preference persisted in LocalStorage). Export the full data snapshot as a JSON backup file named `studyflow-backup-YYYY-MM-DD.json`. Clear all data with a confirmation prompt.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Markup | HTML5 (semantic, ARIA attributes) |
| Styles | CSS3 (custom properties, Grid, Flexbox, `conic-gradient`, transitions) |
| Logic | Vanilla JavaScript ES6+ (modules-style organization, no frameworks) |
| Persistence | Browser `localStorage` |
| Fonts | Inter (Google Fonts, `preconnect` for performance) |
| Icons | Inline SVG |
| Build | None — open `index.html` and go |

---

## Project Structure

```
Studyflow/
├── index.html          # Application shell, all sections, modal overlay, toast container
├── css/
│   └── style.css       # Design system, layout, components, light/dark themes
├── js/
│   └── script.js       # Full application logic (~2 700 lines, 19 sections)
├── assets/
│   └── images/         # Screenshot placeholders
└── README.md
```

---

## Getting Started

1. Clone or download the repository.

   ```bash
   git clone https://github.com/your-username/studyflow.git
   ```

2. Open `index.html` in any modern browser (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+).

3. No build step, no dependency installation, and no server required.

> All data is stored in `localStorage` under keys prefixed with `sf_`. Clearing browser site data will erase it; use **Settings → Export Data** to back up first.

---

## Screenshots

| Dashboard | Courses | Assignments |
|---|---|---|
| *(coming soon)* | *(coming soon)* | *(coming soon)* |

| Timetable | Calendar | Progress |
|---|---|---|
| *(coming soon)* | *(coming soon)* | *(coming soon)* |

---

## Future Improvements

1. **Import from JSON** – restore a previously exported backup through the Settings page.
2. **Pomodoro timer** – built-in focus timer integrated with Study Tasks.
3. **GPA calculator** – enter grades per course and compute weighted GPA automatically.
4. **PWA support** – service worker + manifest so the app installs on mobile home screens and works offline.
5. **Drag-and-drop timetable** – rearrange class slots directly on the weekly grid.
6. **Recurring assignments** – define an assignment template that auto-creates entries on a weekly/bi-weekly schedule.
7. **Export to PDF / iCal** – print the timetable or push exam and assignment dates to an external calendar app.

---

## License

MIT © 2025 StudyFlow Contributors
