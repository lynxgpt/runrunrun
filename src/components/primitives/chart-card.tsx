import { cn } from "@/lib/utils";

interface ChartCardProps {
  title: string;
  caption?: string;
  showCaption?: boolean;
  fixedChartHeight?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function ChartCard({
  title,
  caption,
  showCaption = false,
  fixedChartHeight = false,
  className,
  children,
}: ChartCardProps) {
  return (
    <div className={cn("@container flex flex-col items-center text-center", className)}>
      <h3 className="font-sans text-lg font-bold uppercase tracking-wide text-neutral-100">
        {title}
      </h3>
      <p
        className={cn(
          "mt-1 h-8 max-w-xs text-xs italic leading-4 text-neutral-500 font-mono-tamzen",
          !showCaption && "invisible",
        )}
        aria-hidden={!showCaption}
      >
        {caption ?? "\u00A0"}
      </p>
      <div
        className={cn(
          // Chart text shrinks with the chart; keep it readable in narrow cards.
          "mt-2 flex w-full justify-center @max-[22rem]:[&_svg_text]:text-[11px]",
          // The box grows with the card and the chart is capped to the box, so
          // a chart can never cover the title below it. 74cqi fits the tallest
          // chart ratio (300x220) at full width.
          fixedChartHeight
            ? "h-[clamp(220px,74cqi,360px)] items-start [&_svg]:max-h-full"
            : "items-center",
        )}
      >
        {children}
      </div>
    </div>
  );
}
