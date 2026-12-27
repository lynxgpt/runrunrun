"use client";

import type { StreakYearHeatmap } from "@/types/activity";
import { formatNumber } from "@/lib/format";
import { toggleDay, useGeoFilter } from "@/lib/geo-filter";
import { cn } from "@/lib/utils";

const DOW_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
// 53 week columns, drawn as two halves: side by side where the year fits,
// stacked on phones so days stay big enough to read and tap.
const WEEKS = 53;
const FIRST_HALF_WEEKS = 27;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Build month-label positions from the actual cells so labels land at the
// week column where each new month starts. Works for both full (365-cell)
// and truncated in-progress years.
function monthPositions(
  cells: { date: string }[],
  cellSize: number,
  gap: number,
  labelW: number,
): { label: string; x: number }[] {
  const out: { label: string; x: number }[] = [];
  let curMonth = -1;
  for (let i = 0; i < cells.length; i++) {
    const d = new Date(cells[i].date + "T00:00:00Z");
    const m = d.getUTCMonth();
    if (m !== curMonth) {
      curMonth = m;
      const dow = (d.getUTCDay() + 6) % 7;
      const week = Math.floor((i + (7 - dow)) / 7);
      out.push({ label: MONTH_NAMES[m], x: labelW + week * (cellSize + gap) });
    }
  }
  return out;
}

// Map km -> greyscale fill. Empty -> neutral-900.
function cellFill(km: number, max: number) {
  if (!km) return "var(--heatmap-empty)";
  const t = Math.min(1, km / max);
  return `color-mix(in srgb, var(--heatmap-cell-max) ${Math.round(t * 100)}%, var(--heatmap-cell-min))`;
}

export function HeatmapYear({ data }: { data: StreakYearHeatmap }) {
  const filter = useGeoFilter();
  const cellSize = 13;
  const gap = 2;
  const labelW = 20;
  const rows = 7;
  const splitX = labelW + FIRST_HALF_WEEKS * (cellSize + gap);
  const width = labelW + WEEKS * (cellSize + gap);
  const height = rows * (cellSize + gap) + 20;

  // Max km for intensity scaling — cap at 95th pct to avoid any outlier washing colors
  const sortedKm = data.cells.map((c) => c.km).slice().sort((a, b) => a - b);
  const max = sortedKm[Math.floor(sortedKm.length * 0.95)] || 1;

  // Place cells into a grid: Monday-first weeks
  const cells = data.cells.map((c, i) => {
    const d = new Date(c.date + "T00:00:00Z");
    const dow = (d.getUTCDay() + 6) % 7; // 0=Mon..6=Sun
    const week = Math.floor((i + (7 - dow)) / 7) % WEEKS;
    return { ...c, dow, week };
  });

  const jumpToNotableRuns = () => {
    window.requestAnimationFrame(() => {
      document.getElementById("notable-runs-heading")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const onPickDay = (date: string) => {
    toggleDay(date, formatDayLabel(date));
    jumpToNotableRuns();
  };

  const months = monthPositions(data.cells, cellSize, gap, labelW);
  const labelClass = "fill-neutral-500 font-tamzen-sm @max-[51rem]:text-[11px]";
  const halves = [
    { x: 0, width: splitX, cells: cells.filter((c) => c.week < FIRST_HALF_WEEKS), first: true },
    { x: splitX, width: width - splitX, cells: cells.filter((c) => c.week >= FIRST_HALF_WEEKS), first: false },
  ].filter((h) => h.first || h.cells.length);

  return (
    <div className="@container w-full">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 mb-2 font-mono-tamzen text-sm">
        <div>
          <span className="text-neutral-100 font-bold">Streak Year {data.yearNumber}</span>
          <span className="ml-2 text-neutral-500">({data.label})</span>
        </div>
        <div className="text-neutral-400">
          {formatNumber(data.totalKm)} km
          {data.inProgress ? <span className="text-neutral-500"> (so far)</span> : null}
          <span className="ml-2 text-neutral-500">(avg {data.avgPerDay.toFixed(1)}/day)</span>
        </div>
      </div>
      {/* Column ratio = the halves' drawn widths (425 and 390), so every day is
          the same size in both. */}
      <div className="grid max-w-[815px] gap-y-3 @min-[36rem]:grid-cols-[minmax(0,425fr)_minmax(0,390fr)]">
        {halves.map((half) => (
          <svg
            key={half.x}
            viewBox={`${half.x} 0 ${half.width} ${height}`}
            role="img"
            aria-label={`Streak Year ${data.yearNumber} heatmap, ${half.first ? "first" : "second"} half`}
            className={cn(
              "h-auto w-full overflow-visible",
              // Stacked: same scale as the first half (390/425), indented past
              // the weekday letters (20/425).
              !half.first && "ml-[4.7059%] w-[91.7647%] @min-[36rem]:ml-0 @min-[36rem]:w-full",
            )}
          >
            {DOW_LABELS.map((lb, i) => (
              <text
                key={i}
                x={half.first ? 0 : half.x - labelW}
                y={i * (cellSize + gap) + cellSize - 2}
                className={cn(labelClass, !half.first && "@min-[36rem]:hidden")}
                fontSize={9}
              >
                {lb}
              </text>
            ))}
            {half.cells.map((c) => {
              const active = filter.kind === "day" && filter.code === c.date;
              const clickable = c.km > 0;
              return (
                <g
                  key={c.date}
                  role={clickable ? "button" : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  aria-label={clickable ? `Filter to ${formatDayLabel(c.date)}, ${c.km.toFixed(2)} kilometers` : undefined}
                  aria-pressed={clickable ? active : undefined}
                  className={clickable ? "cursor-pointer outline-none" : undefined}
                  onClick={clickable ? () => onPickDay(c.date) : undefined}
                  onKeyDown={
                    clickable
                      ? (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onPickDay(c.date);
                          }
                        }
                      : undefined
                  }
                >
                  <rect
                    x={labelW + c.week * (cellSize + gap)}
                    y={c.dow * (cellSize + gap)}
                    width={cellSize}
                    height={cellSize}
                    fill={cellFill(c.km, max)}
                    stroke={active ? "#d0c69d" : "transparent"}
                    strokeWidth={active ? 1.2 : 0}
                  >
                    <title>{`${c.date} — ${c.km.toFixed(2)} km`}</title>
                  </rect>
                </g>
              );
            })}
            {months
              .filter((m) => (m.x < splitX) === half.first)
              .map(({ label, x }) => (
                <text key={x} x={x} y={rows * (cellSize + gap) + 12} className={labelClass} fontSize={9}>
                  {label}
                </text>
              ))}
          </svg>
        ))}
      </div>
    </div>
  );
}

function formatDayLabel(date: string): string {
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
