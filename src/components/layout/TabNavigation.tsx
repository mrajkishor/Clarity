import { useLayoutEffect, useRef, useState } from 'react';
import { Target, ListTree, Waves, BarChart3, StickyNote } from 'lucide-react';
import { useProductivity } from '@/store/productivityStore';
import { cn } from '@/lib/utils';

const tabs = [
  { id: 'goals' as const, label: 'Goals', icon: Target },
  { id: 'tasks' as const, label: 'Tasks', icon: ListTree },
  { id: 'waves' as const, label: 'Waves', icon: Waves },
  { id: 'notes' as const, label: 'Notes', icon: StickyNote },
  { id: 'analytics' as const, label: 'Analytics', icon: BarChart3 },
];

export function TabNavigation() {
  const { state, dispatch } = useProductivity();
  const navRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  // Slide the underline to the active tab (and follow layout/font changes)
  useLayoutEffect(() => {
    const update = () => {
      const el = tabRefs.current[state.activeTab];
      if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    };
    update();
    const observer = new ResizeObserver(update);
    if (navRef.current) observer.observe(navRef.current);
    document.fonts?.ready.then(update);
    return () => observer.disconnect();
  }, [state.activeTab]);

  return (
    <nav ref={navRef} className="relative flex items-center gap-6" data-testid="desktop-tab-nav">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = state.activeTab === tab.id;

        return (
          <button
            key={tab.id}
            ref={(el) => (tabRefs.current[tab.id] = el)}
            onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: tab.id })}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'group relative flex items-center gap-2 pb-3 font-sans text-sm font-medium transition-colors duration-200',
              isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon
              className={cn(
                'w-4 h-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                isActive ? 'text-brand scale-110' : 'group-hover:-translate-y-0.5'
              )}
            />
            <span>{tab.label}</span>
          </button>
        );
      })}

      {/* Sliding active indicator */}
      {indicator && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 h-[3px] rounded-full bg-brand-gradient shadow-[0_0_12px_hsl(var(--brand)/0.55)] transition-[left,width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ left: indicator.left, width: indicator.width }}
        />
      )}
    </nav>
  );
}
