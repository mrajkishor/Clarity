import { WaveInsights } from './WaveInsights';
import { FocusDistribution } from './FocusDistribution';
import { ExecutionRhythm } from './ExecutionRhythm';
import { ReflectionNotes } from './ReflectionNotes';
import { BurndownChart } from './BurndownChart';
import { VelocityChart } from './VelocityChart';
import { StatusDistributionChart } from './StatusDistributionChart';

export function Analytics() {
  return (
    <div className="animate-fade-in space-y-8 sm:space-y-12">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-serif font-medium tracking-tight text-brand-gradient w-fit">
          Analytics
        </h2>
        <p className="text-muted-foreground text-xs sm:text-sm mt-0.5 sm:mt-1">
          Understand your patterns. Reflect, don't obsess.
        </p>
      </div>

      {/* Burndown */}
      <section className="space-y-3 sm:space-y-4">
        <h3 className="text-base sm:text-lg font-medium border-b border-border pb-2">
          Burndown
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Remaining tasks vs. an ideal pace, for the wave you pick.
        </p>
        <BurndownChart />
      </section>

      {/* Velocity */}
      <section className="space-y-3 sm:space-y-4">
        <h3 className="text-base sm:text-lg font-medium border-b border-border pb-2">
          Velocity
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Tasks completed per wave, in order.
        </p>
        <VelocityChart />
      </section>

      {/* Status Distribution */}
      <section className="space-y-3 sm:space-y-4">
        <h3 className="text-base sm:text-lg font-medium border-b border-border pb-2">
          Status Distribution
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Every task right now, grouped by status.
        </p>
        <StatusDistributionChart />
      </section>

      {/* Wave Insights */}
      <section className="space-y-3 sm:space-y-4">
        <h3 className="text-base sm:text-lg font-medium border-b border-border pb-2">
          Wave Insights
        </h3>
        <WaveInsights />
      </section>

      {/* Focus Distribution */}
      <section className="space-y-3 sm:space-y-4">
        <h3 className="text-base sm:text-lg font-medium border-b border-border pb-2">
          Focus Distribution
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Where did your energy actually go?
        </p>
        <FocusDistribution />
      </section>

      {/* Execution Rhythm */}
      <section className="space-y-3 sm:space-y-4">
        <h3 className="text-base sm:text-lg font-medium border-b border-border pb-2">
          Execution Rhythm
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground">
          High-level patterns, not daily pressure.
        </p>
        <ExecutionRhythm />
      </section>

      {/* Reflection Notes */}
      <section className="space-y-3 sm:space-y-4">
        <h3 className="text-base sm:text-lg font-medium border-b border-border pb-2">
          Reflections
        </h3>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Your qualitative notes from completed waves.
        </p>
        <ReflectionNotes />
      </section>
    </div>
  );
}
