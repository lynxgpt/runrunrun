import { Header } from "@/components/sections/header";
import { ThemeToggle } from "@/components/theme-toggle";
import { StreakHero } from "@/components/sections/streak-hero";
import { Foreword } from "@/components/sections/foreword";
import { NotableRuns } from "@/components/sections/notable-runs";
import { Statistics } from "@/components/sections/statistics";
import { Geography } from "@/components/sections/geography";
import { DailyLog } from "@/components/sections/daily-log";
import { SiteFooter } from "@/components/sections/site-footer";

export default function Home() {
  return (
    // Fluid at every width; sections lay themselves out by the room they get
    // (container queries), not by device breakpoints.
    <div className="mx-auto min-h-screen w-full max-w-7xl px-[clamp(1rem,5vw,2rem)] py-8 min-[100rem]:max-w-[96rem]">
      <ThemeToggle />
      <Header />
      <StreakHero />
      <Foreword />
      <NotableRuns />
      <Geography />
      <Statistics />
      <DailyLog />
      <SiteFooter />
    </div>
  );
}
