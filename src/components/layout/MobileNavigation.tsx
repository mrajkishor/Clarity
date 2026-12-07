import { Target, ListTree, Waves, BarChart3, StickyNote } from 'lucide-react';
import { useProductivity } from '@/store/productivityStore';
import { cn } from '@/lib/utils';

const tabs = [
  { id: 'goals' as const, label: 'Goals', icon: Target },
  { id: 'tasks' as const, label: 'Tasks', icon: ListTree },
  { id: 'waves' as const, label: 'Waves', icon: Waves },
  { id: 'notes' as const, label: 'Notes', icon: StickyNote },
  { id: 'analytics' as const, label: 'Stats', icon: BarChart3 },
];

export function MobileNavigation() {
  const { state, dispatch } = useProductivity();
  const activeIndex = Math.max(0, tabs.findIndex((t) => t.id === state.activeTab));

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl backdrop-saturate-150 border-t border-border/60 safe-area-bottom lg:hidden shadow-[0_-8px_24px_-12px_hsl(var(--foreground)/0.18)]">
      <div className="relative grid grid-cols-5 h-[68px] px-1 max-w-lg mx-auto">
        {/* Sliding highlight behind the active tab */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-1 flex justify-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: 'calc((100% - 0.5rem) / 5)', transform: `translateX(${activeIndex * 100}%)` }}
        >
          <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-brand-gradient shadow-[0_0_10px_hsl(var(--brand)/0.6)]" />
          <span className="absolute top-2.5 h-9 w-12 rounded-2xl bg-brand/10" />
        </span>

        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = state.activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', payload: tab.id })}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 px-2 py-2 transition-colors duration-300 touch-manipulation active:scale-95',
                isActive ? 'text-brand' : 'text-muted-foreground active:text-foreground'
              )}
            >
              <div className="p-1.5">
                <Icon
                  className={cn(
                    'w-5 h-5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    isActive && 'scale-110 -translate-y-0.5'
                  )}
                />
              </div>
              <span
                className={cn(
                  'text-[10px] font-medium leading-none transition-opacity duration-300',
                  isActive ? 'opacity-100' : 'opacity-70'
                )}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
