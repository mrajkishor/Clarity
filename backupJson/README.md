# backupJson

Backups of your Clarity data. Every file here is a normal Clarity backup
(the same format the **Export** button downloads), so any of them can be
loaded with **Import**.

![alt text](image.png)

```
backupJson/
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

**To undo a mistake:** open `exports/history/`, pick the file from just
before the mistake, and load it with **Import**.

## imports/

Your own place for backups you want to import later, such as the starter
`clarity_defaults_*.json`. The app never reads or changes this folder on its
own; importing is always manual, with a confirmation.

In the desktop app, **Import** opens its file dialog here, and **Export**
suggests saving here too (not in `exports/`, where autosave would move the
file into `history/`).

> Importing **replaces all** current data. The current data is still safe in
> `exports/` and `exports/history/` if you need it back.

## When autosave runs

| How you run Clarity | Autosave |
|---|---|
| Desktop app (Electron) | Yes, writes to `C:\Abyss\Clarity\backupJson` (or `<project>/backupJson` when run from source) |
| `npm run dev` (dev server) | Yes, but to `<project>/backupJson-dev`, never here |
| Plain browser / Android | No, a web page cannot write to folders on disk; use **Export** |

**This folder belongs to the desktop app.** The dev server and the desktop
app each keep their own copy of your data (in separate browser storage), so
the dev server saves to `backupJson-dev/` instead. Otherwise the two would
overwrite each other's backups here.

To use different folders, set `CLARITY_BACKUP_DIR` (desktop app) or
`CLARITY_DEV_BACKUP_DIR` (dev server).

## Git

`exports/` contents and the whole `backupJson-dev/` folder are ignored by git
(`.gitignore`) because they hold personal data and change on every edit.
`imports/` is tracked.

## Code

- `src/lib/autosave.ts`: watches for changes, sends the backup, tracks the status
- `src/components/backup/AutosaveStatus.tsx`: the status label in the header
- `src/lib/backupFileName.ts`: builds the file name
- `desktop/autosave-writer.js`: writes the files and manages `history/`
  (used by both `vite.config.mts` and the desktop app)
