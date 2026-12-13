# backups

Backups of the **desktop app** and the **web app** (`npm run dev`), shared by both.
Installed copies on other PCs use `Documents\Clarity\backupJson`.

> `exports/` and `imports/` are git-ignored: they hold personal data and stay on your machine.

Backups of your Clarity data. Every file here is a normal Clarity backup
(the same format the **Export** button downloads), so any of them can be
loaded with **Import**.

![alt text](image.png)

```
backups/
├─ README.md
├─ exports/                                    written by the app (autosave)
│  ├─ clarity_backup_<timestamp>.json          latest backup, always exactly one
│  └─ history/                                 older backups, cleaned up automatically
│     └─ clarity_backup_<timestamp>.json
└─ imports/                                    files you keep for importing by hand
   └─ clarity_defaults_<timestamp>.json        starter categories + Wave 1
```

## File names

`clarity_<file_name>_<timestamp>.json`

- `<file_name>`: what the backup is, e.g. `backup` (autosave / Export) or `defaults`.
- `<timestamp>`: local time of the last change, `YYYY-MM-DD_HH-mm-ss`
  (dashes instead of `:` because Windows does not allow `:` in file names).

Example: `clarity_backup_2026-12-07_10-12-40.json`

## exports/

Written automatically. About 1.5 seconds after any change to your data
(switching tabs does not count), the app:

1. compares your data with the latest backup here, and stops if nothing
   changed (so opening or reloading the app does not create duplicates),
2. writes a new `clarity_backup_<timestamp>.json` here,
3. moves the previous one into `history/`,
4. cleans up `history/`.

So `exports/` always holds exactly one file: your latest data.

A browser with no data yet shows the starter examples. While they are untouched
and a backup already exists, nothing is written and the header shows **Not
saved**. Open **History** to bring your data into that browser.

The header shows what autosave is doing: **Saved 10:12** (hover to see the
file path), **Saving…**, **Autosave failed** (hover for the reason), or
**Autosave off** when the app is running somewhere that cannot write files.

### exports/history/

Older backups, so a mistake (for example deleting a category) can be undone.
It keeps:

- the **last 10 saves**, and
- the **newest save of each of the last 30 days**.

Everything older is deleted automatically, so the folder stays small
(about 40 files at most). Only `clarity_*.json` files are ever removed;
anything else you put here is left alone.

**To undo a mistake:** click **History** in the header. It lists every
version, newest first, with what changed ("Added 2 tasks"). Press **Undo** to
go back one step, or **Go back** on any older version. Going back is saved as
a new version too, so it can be undone the same way (the toast also has an
**Undo** button).

## History flyout

| Tab | Shows | Button |
|---|---|---|
| **Changes** | Versions in `exports/` + `exports/history/`: *You made changes*, *You opened a file*, *You went back*; a **Copy saved** tag where you pressed Export | **Undo** (one step), **Go back** |
| **Saved files** | Files in `imports/` | **Open** (same as Import) |

Each backup records why it was saved in a `meta` field:

```json
"meta": { "reason": "edit" | "import" | "restore", "source": "file or version", "exports": ["<ISO time>"] }
```

Export doesn't change data, so it never makes a new version: the time is
added to `exports` on the current one. Older files without `meta` show as
*You made changes*. History needs the desktop app or the dev server (it
reads the folders on disk); in a plain browser the flyout says so.

## imports/

Your own place for backups you want to import later, such as the starter
`clarity_defaults_*.json`. The app never imports from here or deletes anything
on its own; importing is always manual, with a confirmation.

The web app (`npm run dev`) also puts a copy of every **Export** here, next to
the normal download, so it is listed under **Saved files**.

In the desktop app, **Import** opens its file dialog here, and **Export**
suggests saving here too (not in `exports/`, where autosave would move the
file into `history/`).

> Importing **replaces all** current data. Your data from before is saved
> first, so **History → Undo** brings it back.

## When autosave runs

| How you run Clarity | Autosave |
|---|---|
| Desktop app (Electron) | Yes, writes to `C:\Abyss\Clarity\backups` (or `<project>/backups` when run from source) |
| `npm run dev` (dev server) | Yes, writes to `<project>/backups` |
| Plain browser / Android | No, a web page cannot write to folders on disk; use **Export** |

**The two apps share this folder, not their data.** Each keeps its own copy in
its own browser storage, and `exports/` holds whichever saved last. To bring one
app up to date with the other, open **History** and go back to that version.
Both also share one history, so old versions are cleaned up sooner.

To use different folders, set `CLARITY_BACKUP_DIR` (desktop app) or
`CLARITY_DEV_BACKUP_DIR` (dev server).

## Git

`exports/` and `imports/` are ignored by git (`.gitignore`) because they hold
personal data.

## Code

- `src/lib/autosave.ts`: watches for changes, sends the backup, tracks the status
- `src/components/backup/AutosaveStatus.tsx`: the status label in the header
- `src/lib/backupFileName.ts`: builds the file name
- `desktop/autosave-writer.js`: writes the files and manages `history/`;
  `listHistory` / `readHistoryFile` feed the History flyout
  (used by both `vite.config.mts` and the desktop app)
- `src/lib/history.ts`: loads the list, restores a version, describes changes
- `src/components/backup/HistoryPanel.tsx`: the History flyout
