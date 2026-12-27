import { TrackChartFrame } from "@/components/charts/track-chart-frame";
import type { GpxTrack } from "@/lib/gpx-processed";

interface GpxHeartRateProps {
  track: GpxTrack;
  width?: number;
  height?: number;
  showXAxis?: boolean;
}

export function GpxHeartRate({ track, width = 360, height = 80, showXAxis = true }: GpxHeartRateProps) {
  const { points, stats } = track;
  const usable = points.filter((p) => p.hr != null) as (typeof points[number] & { hr: number })[];
  if (usable.length < 2) return null;

  const maxKm = stats.distanceKm || usable[usable.length - 1].km || 1;
  const hrs = usable.map((p) => p.hr);
  const minHr = Math.min(...hrs);
  const maxHr = Math.max(...hrs);
  const hrRange = Math.max(10, maxHr - minHr);

  const pad = showXAxis ? 14 : 4;
  const plotW = width;
  const plotH = height - pad;

  const line = usable
    .map((p, i) => {
      const x = (p.km / maxKm) * plotW;
      const y = plotH - ((p.hr - minHr) / hrRange) * (plotH * 0.85);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const area = `${line} L${plotW},${plotH} L0,${plotH} Z`;

  return (
    <TrackChartFrame width={width} height={height} peak={`${maxHr}bpm`} axisKm={showXAxis ? maxKm : undefined}>
      <path d={area} fill="var(--chart-area)" />
      <path d={line} stroke="#f87171" strokeWidth={1} fill="none" />
    </TrackChartFrame>
  );
}
