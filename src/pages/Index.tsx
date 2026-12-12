import { Link } from 'react-router-dom';
import { useProductivity } from '@/store/productivityStore';
import { TabNavigation } from '@/components/layout/TabNavigation';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { LongTermGoals } from '@/components/goals/LongTermGoals';
import { TaskManager } from '@/components/tasks/TaskManager';
import { RollingWaves } from '@/components/waves/RollingWaves';
import { Notepad } from '@/components/notes/Notepad';
import { Analytics } from '@/components/analytics/Analytics';
import { BackupControls } from '@/components/backup/BackupControls';
import { AutosaveStatus } from '@/components/backup/AutosaveStatus';
import { HistoryPanel } from '@/components/backup/HistoryPanel';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

function ProductivityApp() {
  const { state } = useProductivity();

  return (
    <div className="min-h-screen pb-24 lg:pb-0">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/70 backdrop-blur-xl backdrop-saturate-150 border-b border-border/60 shadow-[0_1px_0_0_hsl(var(--foreground)/0.03),0_8px_24px_-18px_hsl(var(--foreground)/0.25)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* Top bar with logo and actions */}
          <div className="flex items-center justify-between py-3 lg:py-4">
            {/* Logo and title */}
            <div className="group flex items-center gap-2.5 min-w-0">
              <div
                aria-hidden="true"
                className="relative grid place-items-center w-9 h-9 rounded-xl bg-brand-gradient text-brand-foreground shadow-[0_6px_16px_-6px_hsl(var(--brand)/0.7)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-[-8deg] group-hover:scale-105"
              >
                <span className="font-serif text-xl leading-none translate-y-[1px]">C</span>
                <span className="absolute inset-0 rounded-xl bg-gradient-to-b from-white/30 to-transparent" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl font-serif font-medium tracking-tight leading-tight">
                  Clarity
                </h1>
                <p className="text-[11px] sm:text-xs text-muted-foreground hidden sm:block">
                  Intentional planning, focused execution
                </p>
              </div>
            </div>
            
            {/* Actions */}
            <div className="flex items-center gap-1 sm:gap-2">
              <AutosaveStatus />
              <BackupControls />
              <HistoryPanel />
              <ThemeToggle />
              <Button 
                variant="ghost" 
                size="icon" 
                asChild 
                className="h-9 w-9 sm:h-8 sm:w-8 text-muted-foreground hover:text-foreground touch-manipulation"
              >
                <Link to="/about" title="Help: questions and answers" data-testid="help-button">
                  <HelpCircle className="w-4 h-4" />
                </Link>
              </Button>
            </div>
          </div>
          
          {/* Desktop tab navigation - separate row */}
          <div className="hidden lg:block -mb-px">
            <TabNavigation />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 lg:py-8">
        {/* Re-keyed per tab so each page plays its entrance */}
        <div key={state.activeTab} className="page-enter">
          {state.activeTab === 'goals' && <LongTermGoals />}
          {state.activeTab === 'tasks' && <TaskManager />}
          {state.activeTab === 'waves' && <RollingWaves />}
          {state.activeTab === 'notes' && <Notepad />}
          {state.activeTab === 'analytics' && <Analytics />}
        </div>
      </main>

      {/* Footer - hidden on mobile */}
      <footer className="hidden lg:block border-t border-border/60 mt-auto">
        <div className="max-w-5xl mx-auto px-6 py-4">
          <p className="text-xs text-muted-foreground text-center">
            Focus on what matters. Reflect on what works.
          </p>
        </div>
      </footer>

      {/* Mobile bottom navigation */}
      <MobileNavigation />
    </div>
  );
}

const Index = () => {
  return <ProductivityApp />;
};

export default Index;
