import type { ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { CARRYOVER_RULES, CARRYOVER_NOTE } from '@/lib/carryover';

/**
 * Questions and answers shown on the Help page. Written so that anyone can
 * follow them: short words, short sentences. FAQ.md says the same for readers
 * on GitHub, so change both together.
 */

interface Question {
  q: string;
  a: ReactNode;
}

const list = (items: ReactNode[], ordered = false) => {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag className={`${ordered ? 'list-decimal' : 'list-disc'} pl-5 space-y-1`}>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </Tag>
  );
};

export const FAQ: { title: string; questions: Question[] }[] = [
  {
    title: 'The basics',
    questions: [
      {
        q: 'What is Clarity?',
        a: 'A notebook for your plans. You write your big dreams (Goals), your jobs (Tasks) and what you are doing right now (Waves).',
      },
      {
        q: 'How many ways can I use it?',
        a: list([
          <>
            <b>Web app:</b> run <code>npm run dev</code>, then open <code>http://localhost:5173</code>. It works only
            while that black window stays open. If Windows says scripts are disabled, type <code>npm.cmd run dev</code>.
          </>,
          <>
            <b>Desktop app:</b> open Clarity from the Start menu.
          </>,
        ]),
      },
      {
        q: 'Is it a PWA?',
        a: 'No, not yet. A PWA is a website you can install like an app, which can open even when its server is off. The web app needs npm run dev to be running.',
      },
      { q: 'Do I need the internet?', a: 'No. Without it, some letters may only look a little different.' },
      { q: 'Do I need an account or a password?', a: 'No.' },
      {
        q: 'Who can see my plans?',
        a: 'Clarity does not send your plans anywhere. Anyone who can use your computer, or who has one of your backup files, can read them.',
      },
    ],
  },
  {
    title: 'Rules',
    questions: [
      {
        q: 'What are the rules for waves?',
        a: list([
          'A wave has a start date and an end date. The start cannot be after the end.',
          'Two waves cannot share a day, so only one wave can be in progress.',
          'Planned means it has not started. In Progress means today is inside its dates. Completed means the end date has passed.',
          'A new wave is 15 days long. It starts today, or the day after your last wave ends. You can change both dates.',
          'You can add tasks only while a wave is In Progress.',
          'Clarity asks you before it deletes a wave.',
        ]),
      },
      {
        q: 'What are the rules for completed waves?',
        a: list([
          'A completed wave is a frozen copy (Snapshot) of its tasks: status, progress, priority and notes.',
          'Clarity takes that copy when the wave ends, or the next time you open the app after that.',
          'Changing or deleting a task later does not change the wave.',
          'You cannot add tasks to it.',
          'You can still edit its name, dates, Major Goals and Retrospective.',
          'If you move its end date to today or later, Clarity asks before reopening it. Reopening swaps the frozen copy for the tasks as they are now, and deleted tasks drop out.',
        ]),
      },
      {
        q: 'What does Carryover mean?',
        a: (
          <>
            <p className="mb-2">It suggests whether a task should go into your next wave.</p>
            {list(
              CARRYOVER_RULES.map(({ when, result }) => (
                <>
                  {when}: <b>{result}</b>
                </>
              )),
              true
            )}
            <p className="mt-2">{CARRYOVER_NOTE}</p>
          </>
        ),
      },
      {
        q: 'What are the rules for tasks?',
        a: list([
          'Every task belongs to a category.',
          'Marking a task Done also sets its Progress to 100%.',
          'Deleting a task or category also removes it from waves that are still Live.',
          'Tasks in a category named Ritual or Rituals are added to every new wave. They start it at 0%, and Done ones go back to In Progress.',
        ]),
      },
    ],
  },
  {
    title: 'Saving',
    questions: [
      {
        q: 'Do I have to press Save?',
        a: 'No. Clarity saves by itself, a moment after you stop making changes. The top of the screen shows Saved and the time.',
      },
      {
        q: 'Is it saved on the internet, like Google Sheets?',
        a: 'No. It saves by itself like Google Sheets does, but only on this computer.',
      },
      {
        q: 'Do the web app and the desktop app share my work?',
        a: 'No. They are like two separate notebooks. To copy from one to the other, use Export and Import.',
      },
      {
        q: 'Can I use two browsers for the web app?',
        a: 'Better not. Each browser has its own notebook, but they all put their spare copies in the same folder, so the copies get mixed up.',
      },
    ],
  },
  {
    title: 'Going back',
    questions: [
      {
        q: 'What is “Changes” in History?',
        a: 'A list of photos of your notebook, newest first. Clarity takes them by itself.',
      },
      {
        q: 'What do “Go back” and “Undo” do?',
        a: list([
          <>
            <b>Go back</b> makes your notebook look like an older photo. You can change your mind.
          </>,
          <>
            <b>Undo</b> goes back one step. Press it again and your change comes back.
          </>,
        ]),
      },
      {
        q: 'How long are the photos kept?',
        a: (
          <>
            {list(['What you have now.', 'Your last 10 changes.', 'One for each of the past 30 days that you made a change.'])}
            <p className="mt-2">To keep what you have now for ever, press Export.</p>
          </>
        ),
      },
      {
        q: 'What is “Saved files” in History?',
        a: 'Backup files you exported or put in the imports folder. Clarity never throws them away. You do not have to use it: the Import button can open the same files.',
      },
    ],
  },
  {
    title: 'Moving to another computer',
    questions: [
      {
        q: 'How do I move my work to another computer?',
        a: list(
          [
            <>
              On the old computer, press <b>Export</b>. You get one file.
            </>,
            'Carry the file to the new computer, for example with a USB stick.',
            <>
              On the new computer, open Clarity (the same version or newer), press <b>Import</b>, choose the file, then
              press <b>Restore backup</b>.
            </>,
          ],
          true
        ),
      },
      {
        q: 'Does Export write over my old file?',
        a: 'No. Each Export makes a new file, with the date and time in its name. The web app puts it in Downloads and keeps a copy under Saved files. The desktop app offers the imports folder, so save it there to see it under Saved files.',
      },
      {
        q: 'Which file do I take?',
        a: (
          <>
            The one Export just made. Its name has the date and time in it, like{' '}
            <code>clarity_backup_2026-12-12_20-22-16.json</code>. The web app puts it in your Downloads folder. The desktop
            app puts it where you choose.
          </>
        ),
      },
      {
        q: 'Can I use a file Clarity saved by itself?',
        a: 'Yes. It is the same kind of file as an exported one. Import opens both.',
      },
      {
        q: 'Does Import mix old and new work together?',
        a: 'No. It replaces everything. If you use two computers, always export from the one you used last.',
      },
      {
        q: 'Does the Changes list move too?',
        a: 'No. Only what is in the one file moves. The new computer starts its own list.',
      },
    ],
  },
  {
    title: 'Files and folders',
    questions: [
      {
        q: 'Do the desktop app and the web app use the same folder?',
        a: (
          <>
            Yes, on a computer that has the project: both use <code>backups</code> inside the project folder. Each app
            still keeps its own data. To get what you did in one into the other, open <strong>History</strong> and pick
            that version. On other computers the installed desktop app uses <code>Documents\Clarity\backupJson</code>.
          </>
        ),
      },
      {
        q: 'What are the “exports” and “imports” folders?',
        a: list([
          <>
            <code>exports</code>: the newest photo. Clarity puts it there, not the Export button.
          </>,
          <>
            <code>exports\history</code>: older photos.
          </>,
          <>
            <code>imports</code>: files you want to keep, such as your exports.
          </>,
        ]),
      },
      {
        q: 'Can I move or rename those files?',
        a: 'Please do not move or rename files in exports, or they may disappear from Changes. Copying them is fine. Never put them on GitHub: they hold your own plans.',
      },
    ],
  },
  {
    title: 'When something looks wrong',
    questions: [
      {
        q: 'My work is gone!',
        a: list(
          [
            'Check that you are in the same app and the same browser as before.',
            'Press History, then Go back to a time when your work was there.',
            'Press Import and choose a backup file from when your work was there. The newest file may not be the right one.',
          ],
          true
        ),
      },
      {
        q: 'I want to remove the desktop app',
        a: 'Press Export first. Removing an app can also remove the work kept inside it.',
      },
      { q: 'It says “Can’t open this file”', a: 'That file is broken or is not a Clarity backup. Choose another one.' },
      {
        q: 'There is no Changes list',
        a: 'History works in the desktop app and in the web app run with npm run dev. Anywhere else, use Export often to keep spare copies.',
      },
    ],
  },
];

export function Faq() {
  return (
    <div className="space-y-8" data-testid="faq">
      {FAQ.map((group) => (
        <div key={group.title}>
          <h3 className="font-medium text-foreground mb-1">{group.title}</h3>
          <Accordion type="multiple">
            {group.questions.map(({ q, a }) => (
              <AccordionItem key={q} value={q}>
                <AccordionTrigger className="text-left font-sans text-sm sm:text-base font-normal gap-3 py-3 touch-manipulation">
                  {q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed [&_code]:break-all [&_code]:text-foreground">
                  {a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      ))}
    </div>
  );
}
