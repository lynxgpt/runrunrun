interface Marker {
  /** Position along the axis, 0 to 1. */
  at: number;
  label: string;
}

interface DensityChartProps {
  bins: number[];
  width?: number;
  height?: number;
  axisLabels: string[];
  axisUnit?: string;
  mean?: Marker;
  median?: Marker;
}

export function DensityChart({
  bins,
  width = 360,
  height = 200,
  axisLabels,
  axisUnit,
  mean,
  median,
}: DensityChartProps) {
  const padL = 20;
  const padR = 20;
  const padT = 20;
  const padB = 32;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const baseY = padT + innerH;
  const max = Math.max(...bins, 1);
  const n = bins.length;
  // Each count is drawn at the middle of its bin, so the curve, the markers
  // and the axis labels all share one scale.
  const pts = bins.map((v, i) => {
    const x = padL + ((i + 0.5) / n) * innerW;
    const y = baseY - (v / max) * innerH;
    return [x, y] as const;
  });
  const area = `M${pts[0][0].toFixed(1)},${baseY} ` + pts.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ") + ` L${pts[pts.length - 1][0].toFixed(1)},${baseY} Z`;
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

  // Mean and median sit next to each other under the peak, so their labels go
  // in the empty top-right corner with a dash key instead of on the curve.
  const markers = [
    mean ? { ...mean, stroke: "stroke-(--chart-line)", dash: "3 3", text: "fill-neutral-300" } : null,
    median ? { ...median, stroke: "stroke-neutral-400", dash: "2 4", text: "fill-neutral-400" } : null,
  ].filter((m) => m !== null);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      <path d={area} fill="var(--chart-area)" />
      <path d={line} stroke="var(--chart-line)" strokeWidth={1} fill="none" />
      {markers.map((m, i) => {
        const x = padL + m.at * innerW;
        const labelY = padT + 10 + i * 12;
        const keyX = padL + innerW - 106;
        return (
          <g key={m.label}>
            <line x1={x} x2={x} y1={padT} y2={baseY} className={m.stroke} strokeDasharray={m.dash} strokeWidth={0.8} />
            <line x1={keyX} x2={keyX + 16} y1={labelY - 3} y2={labelY - 3} className={m.stroke} strokeDasharray={m.dash} strokeWidth={0.8} />
            <text x={keyX + 21} y={labelY} className={`${m.text} font-tamzen-sm`} fontSize={9}>{m.label}</text>
          </g>
        );
      })}
      {axisLabels.map((lb, i) => {
        const x = padL + (i / (axisLabels.length - 1)) * innerW;
        return (
          <text key={lb} x={x} y={baseY + 14} textAnchor="middle" className="fill-neutral-500 font-tamzen-sm" fontSize={9}>
            {lb}
          </text>
        );
      })}
      {axisUnit ? (
        <text x={padL + innerW / 2} y={baseY + 27} textAnchor="middle" className="fill-neutral-500 font-tamzen-sm" fontSize={9}>
          {axisUnit}
        </text>
      ) : null}
    </svg>
  );
}
