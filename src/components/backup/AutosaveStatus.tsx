import { useSyncExternalStore } from 'react';
import { AlertTriangle, Check, CloudOff, Loader2 } from 'lucide-react';
import { getAutosaveStatus, subscribeAutosaveStatus } from '@/lib/autosave';
import { cn } from '@/lib/utils';

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function AutosaveStatus() {
  const status = useSyncExternalStore(subscribeAutosaveStatus, getAutosaveStatus);

  let icon = <Loader2 className="w-3.5 h-3.5 animate-spin" />;
  let label = 'Saving…';
  let title = 'Saving a backup';
  let tone = 'text-muted-foreground';

  switch (status.state) {
    case 'starting':
      return null;
    case 'saved':
      icon = <Check key={status.savedAt} className="w-3.5 h-3.5 text-brand animate-pop-in" />;
      label = `Saved ${timeOf(status.savedAt)}`;
      title = status.file ? `Autosaved to ${status.file}` : 'Autosaved';
      break;
    case 'off':
      icon = <CloudOff className="w-3.5 h-3.5" />;
      label = 'Autosave off';
      title = 'Autosave only works in the desktop app. Use Export to save a copy.';
      break;
    case 'starter':
      icon = <CloudOff className="w-3.5 h-3.5" />;
      label = 'Not saved';
      title = 'These are the starter examples, so your latest backup was left as it is. Use History to bring your data back.';
      break;
    case 'error':
      icon = <AlertTriangle className="w-3.5 h-3.5" />;
      label = 'Autosave failed';
      title = status.error;
      tone = 'text-destructive';
      break;
  }

  return (
    <span
      role="status"
      title={title}
      data-testid="autosave-status"
      className={cn('hidden sm:inline-flex items-center gap-1 text-xs whitespace-nowrap mr-1', tone)}
    >
      {icon}
      {label}
    </span>
  );
}
