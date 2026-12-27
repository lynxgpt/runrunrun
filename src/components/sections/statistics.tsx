import { ChartCard } from "@/components/primitives/chart-card";
import { DistanceFlowChart } from "@/components/charts/distance-flow-chart";
import { MonthlyDistanceChart } from "@/components/charts/monthly-distance-chart";
import { PolarClock } from "@/components/charts/polar-clock";
import { RadarChart } from "@/components/charts/radar-chart";
import { HorizontalBars } from "@/components/charts/horizontal-bars";
import { PaceDistributionToggle } from "@/components/sections/pace-distribution-toggle";
import {
  avgByWeekday,
  filteredPaceDistribution,
  heartRateZones,
  monthlyMileage,
  paceDistribution,
  runDistanceFlow,
  workoutByTime,
} from "@/lib/mock-data";

export function Statistics() {
  return (
    <section className="@container mb-16">
      <h2 className="text-center font-sans text-xl font-medium uppercase tracking-wide text-neutral-100 mb-8">
        STATISTICS
      </h2>

      <div className="grid items-stretch gap-12 @min-[36rem]:grid-cols-2 @min-[72rem]:grid-cols-4 mb-16">
        <ChartCard title="MONTHLY DISTANCE" caption="it's too cold then it's too hot" showCaption fixedChartHeight className="h-full">
          <MonthlyDistanceChart data={monthlyMileage} />
        </ChartCard>

        <ChartCard title="WHAT TIME" caption="get up at 7 to run?" showCaption fixedChartHeight className="h-full">
          <PolarClock data={workoutByTime} />
        </ChartCard>

        <ChartCard title="DAILY DISTANCE" fixedChartHeight className="h-full">
          <RadarChart
            data={avgByWeekday}
            labels={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}
          />
        </ChartCard>

        <ChartCard title="RUN DISTANCES" fixedChartHeight className="h-full">
          <DistanceFlowChart data={runDistanceFlow} />
        </ChartCard>
      </div>

      <div className="grid gap-12 @min-[36rem]:grid-cols-2 mb-16">
        <ChartCard title="PACE DISTRIBUTION">
          <PaceDistributionToggle
            original={paceDistribution}
            filtered={filteredPaceDistribution}
          />
        </ChartCard>

        <ChartCard title="HEART RATE ZONES">
          <HorizontalBars data={heartRateZones.map((z) => ({ label: z.label, sub: z.bpm, value: z.pct ?? 0 }))} unit="%" />
        </ChartCard>

        {/* EQUIPMENT: hidden — no shoe data in GPX files. */}
        {/* TEMPERATURE + WEATHER CONDITIONS: hidden — GPX has no ambient
            temp or sky cover. Would need a weather-API join at pull time. */}
      </div>
    </section>
  );
}
