import { useCallback, useEffect, useRef, useState } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import { Maximize2, Minimize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import '@excalidraw/excalidraw/index.css';

// Fonts are served by the app itself (public/excalidraw), so drawing works offline
(window as unknown as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = new URL(
  './excalidraw/',
  document.baseURI
).href;

const SAVE_DELAY_MS = 500;

interface Scene {
  elements: readonly { isDeleted?: boolean; id: string; version: number }[];
  files: Record<string, unknown>;
}

function parseScene(json: string | undefined): Scene {
  if (!json) return { elements: [], files: {} };
  try {
    const parsed = JSON.parse(json);
    return { elements: parsed.elements ?? [], files: parsed.files ?? {} };
  } catch {
    return { elements: [], files: {} };
  }
}

/** Only what is visible is stored: deleted shapes and unused images are dropped */
function serialize(elements: Scene['elements'], files: Scene['files']): string {
  const live = elements.filter((e) => !e.isDeleted);
  if (!live.length) return '';
  const used = new Set(live.map((e) => (e as { fileId?: string }).fileId).filter(Boolean));
  return JSON.stringify({
    elements: live,
    files: Object.fromEntries(Object.entries(files).filter(([id]) => used.has(id))),
  });
}

const useDarkTheme = () => {
  const isDark = () => document.documentElement.classList.contains('dark');
  const [dark, setDark] = useState(isDark);
  useEffect(() => {
    const observer = new MutationObserver(() => setDark(isDark()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return dark;
};

/**
 * Full screen inside the app window. The board stays where it is in the page (so
 * undo history is kept); while open, its ancestors stop clipping or offsetting it.
 */
function useFullScreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [fullScreen, setFullScreen] = useState(false);

  useEffect(() => {
    if (!fullScreen) return;
    const hosts: HTMLElement[] = [];
    for (let el = ref.current?.parentElement; el && el !== document.body; el = el.parentElement) {
      el.setAttribute('data-fullscreen-host', '');
      hosts.push(el);
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      // Escape while typing on the board ends the typing, not full screen
      const typing = (event.target as HTMLElement | null)?.closest('input, textarea, [contenteditable="true"]');
      if (event.key === 'Escape' && !typing) setFullScreen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      hosts.forEach((el) => el.removeAttribute('data-fullscreen-host'));
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey, true);
    };
  }, [fullScreen]);

  return { ref, fullScreen, setFullScreen };
}

interface GoalDrawingProps {
  value?: string;
  onChange: (value: string) => void;
}

/** The goal's drawing board */
export default function GoalDrawing({ value = '', onChange }: GoalDrawingProps) {
  const dark = useDarkTheme();
  const { ref, fullScreen, setFullScreen } = useFullScreen();
  // What this board last read or wrote; a different value came from outside
  // (History undo, import), so the board is rebuilt from it
  const known = useRef(value);
  const [revision, setRevision] = useState(0);
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const save = useRef(onChange);
  save.current = onChange;

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (pending.current === null) return;
    known.current = pending.current;
    pending.current = null;
    save.current(known.current);
  }, []);

  useEffect(() => {
    if (value === known.current) return;
    clearTimeout(timer.current);
    pending.current = null;
    known.current = value;
    setRevision((r) => r + 1);
  }, [value]);

  // Don't lose the last strokes when the board closes or the page is left
  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  const handleChange = (elements: Scene['elements'], _appState: unknown, files: Scene['files']) => {
    const next = serialize(elements, files);
    if (next === (pending.current ?? known.current)) return;
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  const scene = parseScene(value);

  return (
    <div
      ref={ref}
      className={cn(
        'flex w-full flex-col gap-2',
        fullScreen ? 'fixed inset-0 z-[100] h-[100dvh] bg-background p-2 sm:p-3' : 'h-[460px]'
      )}
      data-testid="goal-drawing"
      data-fullscreen={fullScreen}
    >
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 touch-manipulation"
          onClick={() => setFullScreen((v) => !v)}
          aria-pressed={fullScreen}
          data-testid="drawing-fullscreen"
        >
          {fullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          {fullScreen ? 'Exit full screen' : 'Full screen'}
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden rounded-md border border-input">
      <Excalidraw
        key={revision}
        initialData={{
          elements: scene.elements as never,
          files: scene.files as never,
          scrollToContent: true,
        }}
        onChange={handleChange as never}
        theme={dark ? 'dark' : 'light'}
        UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false, toggleTheme: false } }}
      />
      </div>
    </div>
  );
}
