interface TrackChartFrameProps {
  width: number;
  height: number;
  /** Label for the highest point, shown top-left. */
  peak: string;
  /** Draws the shared distance axis when given. */
  axisKm?: number;
  children: React.ReactNode;
}

// The plot stretches to fill its panel, which would squash any text drawn in
// the same svg, so labels sit on top as HTML and keep their size and shape.
export function TrackChartFrame({ width, height, peak, axisKm, children }: TrackChartFrameProps) {
  return (
    <div className="relative h-full w-full text-[9px] leading-none text-neutral-500 font-tamzen-sm">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
      >
        {children}
      </svg>
      <span className="absolute left-1 top-0.5">{peak}</span>
      {axisKm != null ? (
        <div className="absolute inset-x-1 bottom-0.5 grid grid-cols-3">
          <span>0km</span>
          <span className="text-center">{Math.round(axisKm / 2)}km</span>
          <span className="text-right">{axisKm.toFixed(1)}km</span>
        </div>
      ) : null}
    </div>
  );
}
