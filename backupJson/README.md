# backupJson

Backups of your Clarity data. Every file here is a normal Clarity backup
(the same format the **Export** button downloads), so any of them can be
loaded with **Import**.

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

1. writes a new `clarity_backup_<timestamp>.json` here,
2. moves the previous one into `history/`,
3. cleans up `history/`.

So `exports/` always holds exactly one file: your latest data.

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

> Importing **replaces all** current data. The current data is still safe in
> `exports/` and `exports/history/` if you need it back.

## When autosave runs

| How you run Clarity | Autosave |
|---|---|
| `npm run dev` (dev server) | Yes, writes to `<project>/backupJson` |
| Desktop app (Electron) | Yes, writes to `C:\Abyss\Clarity\backupJson` (or `<project>/backupJson` when run from source) |
| Plain browser / Android | No, a web page cannot write to folders on disk; use **Export** |

Set the `CLARITY_BACKUP_DIR` environment variable to use a different folder.

## Git

`exports/` contents are ignored by git (`.gitignore`) because they hold
personal data and change on every edit. `imports/` is tracked.

## Code

- `src/lib/autosave.ts`: watches for changes and sends the backup
- `src/lib/backupFileName.ts`: builds the file name
- `desktop/autosave-writer.js`: writes the files and manages `history/`
  (used by both `vite.config.mts` and the desktop app)
