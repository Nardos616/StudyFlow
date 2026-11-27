# StudyFlow – Code Review

## Verdict: CHANGES_REQUESTED

Three CSS/JS class-name mismatches cause visually broken or unstyled module renders. All other checklist items pass.

---

## Finding 1 — HIGH: Timetable JS generates classes not defined in CSS

**Location:** `js/script.js` `renderTimetable()` vs `css/style.css` Section 17

The JavaScript renders:
```
.tt-day-col, .tt-day-header, .tt-day-body, .tt-entry,
.tt-entry-name, .tt-entry-time, .tt-entry-room, .tt-entry-actions
```

The stylesheet defines:
```
.timetable-entry, .timetable-entry-name, .timetable-entry-time,
.timetable-entry-room, .timetable-entry-actions, .timetable-cell, .timetable-header
```

The JS also generates a column-per-day layout (`tt-day-col` / `tt-day-body`) while the CSS expects a header-row + time-slot grid (`grid-template-columns: 70px repeat(6, ...)`). None of the JS-emitted class names match the stylesheet.

**User-visible consequence:** The Timetable page renders as a plain unstyled block — no grid layout, no colored entry strips, no hover overlay for edit/delete buttons. The edit/delete buttons are present in the DOM so CRUD actions still fire, but the entire visual presentation of the module is broken.

**Correction:** Align the JS `renderTimetable()` output to use the CSS class names (`.timetable-entry`, `.timetable-entry-name`, `.timetable-entry-time`, `.timetable-entry-room`, `.timetable-entry-actions`), or rename the CSS rules to match the JS (`tt-entry`, `tt-entry-name`, etc.). Also reconcile the grid structure: either keep the column-per-day JS layout and update the CSS accordingly, or update the JS to emit a header row + time-labelled cells matching the CSS grid definition.

---

## Finding 2 — HIGH: Calendar JS generates classes not defined in CSS

**Location:** `js/script.js` `renderMonthCalendar()` / `renderWeeklyCalendar()` vs `css/style.css` Section 22

Month-view JS renders:
```
.cal-cell, .cal-cell--blank, .cal-cell--today, .cal-cell--has-events,
.cal-day-num, .cal-dots, .cal-dot, .cal-dot--assignment, .cal-dot--exam,
.cal-dot--class, .cal-dot--event
```

Stylesheet defines:
```
.calendar-day, .calendar-day.other-month, .calendar-day.today,
.day-number, .calendar-events, .cal-event, .cal-event--assignment,
.cal-event--exam, .cal-event--class, .cal-event--event
```

Week-view JS renders `.cal-week-col`, `.cal-week-col--today`, `.cal-week-header`, `.cal-week-day`, `.cal-week-num`, `.cal-week-event` while CSS defines `.week-header`, `.week-time-cell`, `.week-event-cell`.

**User-visible consequence:** The Calendar page renders as an unstyled flat grid. Today's date highlight, event color dots, day hover states, and the week-view event pills all disappear. The Add Event flow still works (the modal opens), but the calendar itself is visually non-functional for a portfolio project.

**Correction:** Align class names between the JS generator and the CSS rules. The simplest fix is to update `renderMonthCalendar()` to emit `calendar-day`, `day-number`, `calendar-events`, `cal-event cal-event--{type}` and update `renderWeeklyCalendar()` to emit `week-header`, `week-event-cell`.

---

## Finding 3 — MEDIUM: Weekly Productivity bar chart JS generates classes not defined in CSS

**Location:** `js/script.js` `renderWeeklyProductivityChart()` vs `css/style.css` Section 24

JS renders:
```
.bar-chart-col, .bar-chart-value, .bar-chart-bar-wrap,
.bar-chart-bar, .bar-chart-label, .bar-chart-bar--today, .bar-chart-label--today
```

Stylesheet defines:
```
.bar-group, .bar-fill, .bar-label, .bar-value
```

**User-visible consequence:** The Weekly Productivity chart in the Progress section renders as a row of unstyled divs with no bars, no heights, and no labels. The chart container (`.bar-chart { align-items: flex-end; height: 160px }`) remains empty-looking. The other three donut charts on the same page are unaffected.

**Correction:** Either rename the JS-emitted classes to `.bar-group`, `.bar-fill`, `.bar-label`, `.bar-value`, or rename the CSS rules to match the JS. The `height: ${pct}%` inline style on `.bar-chart-bar` / `.bar-fill` must be preserved, and the `.bar-fill--today` / active variant also added to CSS.

---

## Checklist Pass Summary

| # | Check | Result |
|---|-------|--------|
| 1 | All 9 modules present, full CRUD | ✅ |
| 2 | Dashboard stat cards update from real data | ✅ |
| 3 | Search and filters dynamic | ✅ |
| 4 | Dark/light mode + LocalStorage persistence | ✅ |
| 5 | LocalStorage save/load + try/catch | ✅ |
| 6 | Timetable overlap detection function | ✅ `detectOverlap()` present and called in `saveSchedule()` |
| 7 | Exam countdown function | ✅ `getCountdown()` present and used |
| 8 | Calendar shows all event types | ✅ logic correct — blocked by Finding 2 rendering |
| 9 | Progress charts from real data only | ✅ no hardcoded values |
| 10 | Media queries at 1024px / 768px / 480px | ✅ Sections 33–35 |
| 11 | All buttons have real handlers | ✅ (handlers present; blocked by Findings 1–2 on visibility) |
| 12 | Empty states in CSS + JS | ✅ |
| 13 | Delete confirmations in every delete | ✅ all 8 delete functions use `confirm()` |
| 14 | Modal system openModal/closeModal | ✅ |
| 15 | Toast system showToast | ✅ |
| 16 | README complete and professional | ✅ |
| 17 | No JS syntax errors | ✅ |
