


<p align="center">
  <img 
    src="clarity_icon.png" 
    alt="Clarity App Icon" 
    width="180"
    style="
      border-radius: 14px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.08);
      margin-top: 24px;
      margin-bottom: 16px;
    "
  />
</p>


<p align="center">
  <em>
    Think clearly. Plan deliberately. Execute without mental clutter.
  </em>
</p>

<p align="center">
  Inspired by
  <a href="https://www.pmi.org/learning/library/rolling-wave-approach-project-management-10514">
    Rolling Wave approach to project management
  </a>
</p>




<hr />


# Clarity


Clarity is now available as a native **Windows desktop application**.

### Download

- **Version:** 1.4.1  
- **Windows Installer (.exe): Download [here](https://github.com/mrajkishor/Clarity/releases/download/v1.4.1/Clarity.Setup.1.4.1.exe)**
- **[Preview](https://github.com/mrajkishor/Clarity/blob/main/ad/Clarity.mp4 )** 


> Download the installer, run it once, and Clarity will be available from the Start Menu like a regular Windows app.
> ![alt text](image-18.png)

### Microsoft Store

Clarity is also coming to the Microsoft Store as **Clarity Waves**. Version 1.3.0 was submitted on 12 December 2026 and is in certification, which usually takes a few hours and can take up to 3 business days. The [Store page](https://apps.microsoft.com/detail/9PDBK9WKN25G) will work once it is published.

### Install from the browser (PWA)

When the web app is served over HTTPS (or from `localhost`), it can be installed like an app and keeps working offline:

- **Chrome, Edge (desktop):** press **Install** in the header, or the install icon in the address bar.
- **Android Chrome:** menu, **Install app** (or **Add to Home screen**).
- **iPhone Safari:** Share, **Add to Home Screen**.

The first visit saves a copy for offline use. After that the page is fetched from the network when you are online, so a new version arrives on its own, and Clarity asks before reloading to it. Your data stays in the browser's own storage and is never part of that copy. The Windows and Android apps already carry their own copy, so they skip all of this.

To try it: `npm run build`, then `npm run preview`, and open http://localhost:4173. A service worker only runs in a production build, never in `npm run dev`.

### Notes

- Windows only
- Works fully offline
- No browser required
- All data remains on your local machine
- Autosaved backups go to `Documents\Clarity\backupJson`
- The installer is not code-signed, so Windows may warn about it or block it


---


## Questions and answers

New here, or not sure how saving, History or moving to another computer works? Read the [FAQ](FAQ.md).

---

## About this App

Clarity is a simple but opinionated system to help you **think clearly, plan deliberately, and execute without mental clutter**.

It is not just another task manager.
Clarity is designed to reduce overthinking, prevent parallel confusion, and force focus, one meaningful phase at a time.

---

## Why Clarity Exists

Most productivity tools fail not because they lack features, but because they allow **too much freedom at the wrong time**.

Clarity is built around a few strong ideas:

* You can’t execute everything at once
* Goals need structure, but also flexibility
* Old plans should not interfere with current focus
* Visual clarity matters more than raw metrics

---

## How Clarity Works (User Manual)

### 1. Long-Term Goals

* You can write long-term goals freely using a **WYSIWYG editor**
* Each goal also has a **Draw** view, an [Excalidraw](https://github.com/excalidraw/excalidraw) board for sketches and diagrams, with a full screen mode
* A dot on **Draw** shows that a goal already has a drawing
* No forced categories or rigid formats
* Think of this as your *thinking space*, not a checklist

![alt text](image-12.png)

---

### 2. Task Manager

* Tasks are organized using **categories and sub-categories**
* Both categories and sub-categories support rich text (WYSIWYG)
* Categories are color-coded to help your brain group things visually
* You can highlight important sub-categories if needed

![alt text](image-13.png)

---

### 3. Waves (The Core Concept)

A **Wave** represents a focused phase of execution.

Each wave:

* Has a **start date and end date**
* Represents what you are actively working on
* Can be in one of three states:

  * In Progress
  * Completed
  * Stale (read-only snapshot)

#### Working inside a wave

* Show a wave's tasks as a **List** or as **Tiles**; a tile opens the full task in a side panel
* **Add Tasks** groups tasks by category, with search and select-all per category
* Major Goals, Retrospective and task notes are read-only until you press **Edit**
* Filter waves by status and sort them; the choice is remembered for the session
* Works on phone and tablet screens

#### Important rules:

* Only **one wave can be active at a time**
* Waves **cannot overlap** in date range
* Tasks can only be linked to the **currently active wave**
* Once a wave’s end date is exceeded, it is automatically marked as *Completed*

![alt text](image-14.png)

![alt text](image-15.png)

![alt text](image-16.png)

![alt text](image-17.png)

---

### 4. Completed Waves = Snapshots

* When a wave is completed, its data becomes a **snapshot**
* Completed waves do NOT stay linked to the live task manager
* This prevents old goals from silently influencing new plans
* If a completed wave’s date is edited or extended, it can move back to *In Progress*

---

### 5. Safety & UX Decisions

* Every delete action asks for confirmation (“Are you sure?”)
* Wave dates are always editable
* Visual clarity is prioritized over dense dashboards

---

### 6. Color Selection

* Categories use a **color palette picker**
* You are not limited to predefined colors
* Any HEX color can be chosen
* Existing colors continue to work without breaking anything

---

### 7. Import & Export

* You can export your data as a backup, including goal drawings
* Imported files are normalized automatically
* Older exports remain compatible
* You should never lose data due to format issues

---

## What Clarity Is Not

* Not a Jira / Trello replacement
* Not a time-tracking or micromanagement tool
* Not designed for team management (at least for now)

Clarity is for **individuals who want calm control, not chaos disguised as productivity**.

---

# For Developers & Contributors

Clarity is open to contributors who value **clean logic, predictable behavior, and thoughtful UX**.

---


## Running Locally

```bash
npm install
npm run dev              # web app with autosave into backups/
npm run build            # single-file build into dist/
npm run test:e2e:core    # needs the dev server running on port 5173
```

Desktop app (run `npm run build` first, because it loads `dist/`):

```bash
cd desktop
npm install
npm start                # run it
npm run dist             # make the Windows installer in desktop/release/
```

### Releasing

GitHub Actions runs the end-to-end tests, builds the installer and the Store package and test-installs both, for every pull request and merge into `main`. A merge that raises the version also publishes a GitHub release and updates the download link above. To raise it:

```bash
node scripts/set-version.cjs 1.3.1
```

### Backup folders

The web app (`npm run dev`) and the desktop app (run from source, or on a PC with the project at `C:\Abyss\Clarity`) share `backups/` in the project.

On other PCs the installed app uses `Documents\Clarity\backupJson`. If you cloned before the rename, move the contents of your old backup folders into `backups/`.

### Your data stays out of git

`backups/imports/`, `backups/exports/` and any `clarity_*.json` file are git-ignored. They hold your own plans, so treat them like a password or access token: never commit them.

---

## Tech Stack Overview

Clarity is built as a **modern, front-end focused application** with strong emphasis on predictability, simplicity, and long-term maintainability.

The stack choices favor:

* Explicit state over magic
* Calm UX over flashy abstractions
* Developer clarity over cleverness

---

## Frontend

### React

* Core UI library
* Component-driven architecture
* Clean separation of concerns (layout, features, state)

Used for:

* Rendering all views (Goals, Tasks, Waves, Analytics)
* Declarative UI updates based on state changes

---

### TypeScript

* Used across the entire codebase
* Strong typing for:

  * State models
  * Import / export schemas
  * Component props
* Prevents silent runtime issues, especially during data import/export

---

## State Management

### Custom Store (Zustand-style pattern)

* Centralized productivity state (`useProductivity`)
* Single source of truth for:

  * Active tab
  * Waves
  * Tasks
  * Goals
  * Analytics data

Why this approach:

* Lightweight
* No boilerplate explosion
* Easy to reason about state transitions
* Ideal for an opinionated app like Clarity

---

## UI & Layout

### Tailwind CSS

* Utility-first styling approach
* Consistent spacing, typography, and color usage
* Easy theme adjustments (light/dark, muted tones)

Used for:

* Layout width control (`max-w-*`)
* Typography hierarchy
* Color application for categories and waves
* Responsive design

---

### Component Architecture

Reusable, well-scoped components such as:

* `TabNavigation`
* `LongTermGoals`
* `TaskManager`
* `RollingWaves`
* `Analytics`
* `BackupControls`

Each component:

* Owns its UI logic
* Reads from state, does not mutate blindly
* Reflects business rules visually

---

## Rich Text Editing

### WYSIWYG Editor

* Used for:

  * Long-term goals (next to an Excalidraw drawing board)
  * Categories and sub-categories
* Allows free-form thinking without rigid structures

Design choice:

* Writing should feel natural
* Goals are thoughts, not database rows

---

## Color System

### Color Picker (HEX-based)

* Full color palette instead of fixed presets
* Stores colors as HEX values
* Backward compatible with older saved colors

Used for:

* Category visualization
* Cognitive grouping
* Visual clarity, not decoration

---

## Analytics (Read-Only Layer)

### Derived State

* Analytics data is **derived**, not stored separately
* Calculated from:

  * Waves
  * Tasks
  * Categories

Key rule:

* Analytics never mutate core data
* Purely reflective, not operational

---

## Import / Export System

### JSON-based Backup

* Full application state export
* Strong schema normalization during import
* Defensive parsing:

  * Arrays enforced
  * Defaults applied
  * Backward compatibility preserved

Goal:

* Any exported file should always be importable
* No data loss due to version changes

---

## Architecture Principles

* Single active wave at a time
* Immutable completed waves (snapshots)
* No overlapping execution windows
* UI mirrors business logic, not vice-versa
* Predictability > flexibility

---

## What’s Intentionally Not Used

* No heavy UI frameworks
* No Redux boilerplate
* No server-side dependency (yet)
* No analytics trackers or telemetry
* No gamification libraries

Clarity is intentionally **quiet by design**.




> **Clarity is built with React + TypeScript + Tailwind, powered by a lightweight state store, designed around intentional constraints rather than feature overload.**






### Ownership & License

**Owner:** Rajkishor Maharana  
© 2025-26 — All rights reserved

