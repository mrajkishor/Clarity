# Clarity: Questions and Answers

Think of Clarity as a **notebook for your plans**. It lives on your computer.

- [The basics](#the-basics)
- [Saving](#saving)
- [Going back](#going-back)
- [Moving to another computer](#moving-to-another-computer)
- [Files and folders](#files-and-folders)
- [When something looks wrong](#when-something-looks-wrong)

---

## The basics

### What is Clarity?

A place to write your big dreams (**Goals**), your jobs (**Tasks**) and what you are doing right now (**Waves**).

### How many ways can I use it?

| Way | How you open it |
| --- | --- |
| **Web app** | Run `npm run dev`, then open `http://localhost:5173` in your browser. |
| **Desktop app** | Open **Clarity** from the Windows Start menu. |

On Windows, if PowerShell says scripts are disabled, type `npm.cmd run dev` instead.

The web app works only while that black window stays open. To stop it, press `Ctrl` + `C`.

### Is it a PWA?

**No, not yet.** A PWA is a website that you can install like an app and that can open by itself, even when its server is off. Clarity is not set up to do that.

You may still be able to give the web app its own window: in Edge, open the menu, choose **Apps**, then **Install this site as an app**. `npm run dev` must still be running.

### Do I need the internet?

No. Without it, some letters may only look a little different.

### Do I need an account or a password?

No.

### Who can see my plans?

Clarity does not send your plans anywhere. Anyone who can use your computer, or who has one of your backup files, can read them. See [PRIVACY.md](PRIVACY.md).

---

## Saving

### Do I have to press Save?

**No.** Clarity saves by itself, a moment after you stop making changes. The top of the screen shows **Saved** and the time.

### Is it saved on the internet, like Google Sheets?

No. It saves by itself like Google Sheets does, but **only on this computer**.

### Where is my work?

In two places:

1. **Inside the app.** This is what you see on the screen.
2. **In backup files** on your computer. These are spare copies.

### Do the web app and the desktop app share my work?

**No.** They are like two separate notebooks. To copy from one to the other, use **Export** and **Import**.

### Can I use two browsers for the web app?

Better not. Each browser has its own notebook, but they all put their spare copies in the same folder, so the copies get mixed up. Pick one browser and stay with it.

---

## Going back

Press **History** at the top. You see two tabs.

### What is "Changes"?

A list of **photos of your notebook**, newest first. Clarity takes them by itself.

### What does "Go back" do?

It makes your notebook look like that photo again. You can change your mind, because Clarity takes a new photo too.

### What does "Undo" do?

It goes back **one step**. Press it again and your change comes back. To go further back, use **Go back** on an older photo.

### How long are the photos kept?

- What you have now.
- Your last 10 changes.
- One for each of the past 30 days that you made a change.

Older photos are thrown away. To keep what you have now for ever, press **Export**.

### What is "Saved files"?

Backup files **you** exported or put in the `imports` folder. Clarity never throws them away. Press **Open** to use one.

You do not have to use this tab. The **Import** button can open the same files.

---

## Moving to another computer

### What do I need?

Just two things:

1. **One backup file** from the old computer.
2. **Clarity** on the new computer, the same version or newer.

### How do I do it?

1. **Old computer:** press **Export**. You get one file.
2. **Carry the file** to the new computer, for example with a USB stick.
3. **New computer:** press **Import**, choose the file, then press **Restore backup**.

Done.

### Does Export write over my old file?

**No.** Each **Export** makes a new file, with the date and time in its name. The web app puts it in **Downloads** and keeps a copy under **Saved files**. The desktop app offers the `imports` folder, so save it there to see it under **Saved files**.

### Which file do I take?

The one **Export** just made. Its name looks like this, with the date and time in it:

```text
clarity_backup_2026-12-12_20-22-16.json
```

- **Web app:** look in your **Downloads** folder.
- **Desktop app:** look where you chose to save it.

### Can I use one of the files Clarity saved by itself?

Yes. They are the same kind of file as an exported one. **Import** opens both.

### Does Import mix the old and new work together?

**No. It replaces everything.** If you use two computers, always export from the one you used last.

### Does the Changes list move too?

No. Only what is in the one file moves. The new computer starts its own list.

---

## Files and folders

**You do not need to open these folders.** This part is for when you are curious.

### Why are there two folders, `backups-desktop` and `backups-web`?

So that trying things out cannot spoil your real work.

| Folder | Belongs to |
| --- | --- |
| `backups-desktop` | Desktop app |
| `backups-web` | Web app (`npm run dev`), inside the Clarity project folder |

The installed desktop app uses `Documents\Clarity\backupJson` instead. On a computer that has the project at `C:\Abyss\Clarity`, it uses `backups-desktop` there.

### What are `exports` and `imports` inside them?

The names can fool you, so look here:

| Folder | What is in it | Who puts it there |
| --- | --- | --- |
| `exports` | The newest photo | Clarity, by itself |
| `exports\history` | Older photos | Clarity, by itself |
| `imports` | Files you want to keep | **You**, with **Export** or by copying |

The **Export** button does **not** use the `exports` folder. The desktop app offers `imports`; the web app downloads to **Downloads** and also puts a copy in `imports`.

### Can I move or rename files in `exports`?

Please do not. They may disappear from **Changes**. Copying them is fine.

### Should I put these files on GitHub?

**Never.** They hold your own plans. Keep them private, like a password.

---

## When something looks wrong

### My work is gone!

Stay calm and try these, in order:

1. Are you in the same app and the same browser as before?
2. Press **History**, then **Go back** to a time when your work was there.
3. Press **Import** and choose a backup file from when your work was there. The newest file may not be the right one.

### I cleared my browser data

The web app's notebook is emptied, but the backup files stay. Use **History** or **Import** to get your work back.

### I want to remove the desktop app

Press **Export** first. Removing an app can also remove the work kept inside it.

### I see "Can't open this file"

That file is broken or is not a Clarity backup. Choose another one.

### There is no Changes list

History works in the desktop app and in the web app run with `npm run dev`. If Clarity is opened any other way, use **Export** often to keep spare copies.
