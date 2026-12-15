# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to Semantic Versioning.

---

## [Unreleased]
### Added
- The web app is a PWA: it can be installed from the browser and works offline. A new version is offered with a Reload button

---

## [1.4.1] - 2026-12-15
### Changed
- Waves: the walking-person animation is replaced by a small burndown chart per wave: tasks left against the ideal pace, a marker for today, and "ahead of pace" / "behind pace" in words
- Phone layout: the editor toolbar stays on one row and scrolls sideways, the wave filters sit in a tidy 2 × 2 grid, and goal names look like names (with a pencil to show they can be edited)

---

## [1.4.0] - 2026-12-15
### Added
- History: click a change to see everything that changed, in a git-style diff
- History: every change and saved file has a short code (`C-…` / `F-…`)
- History: a Tree tab draws the whole history, with branches and merges; hover for a summary, click to jump to the item
- History: saved files show their date and time, and are highlighted when they match a change
- Goals: each goal shows "Goal 1", "Goal 2"… and a name you can edit; the default is the first line of the goal

### Changed
- Android app is built from the same web app, so it has every feature above

## [0.2.0] - 2025-12-24
### Added
- About / How to Use page to guide first-time users
- Clear explanation of app purpose, workflow, and philosophy
- Responsive layout for mobile, tablet, and desktop

### Changed
- Improved onboarding clarity without altering existing workflows

### Fixed
- N/A
