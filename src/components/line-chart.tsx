/** Minimal server-rendered SVG line chart (no client JS, no chart library). */
export interface ChartLine {
  label: string;
  values: (number | null)[];
  color: string;
  dashed?: boolean;
}

interface Props {
  title: string;
  lines: ChartLine[];
  dates: string[];
  height?: number;
  /** Horizontal reference lines, e.g. RSI 30/70 or 0. */
  guides?: number[];
  yMin?: number;
  yMax?: number;
  format?: (v: number) => string;
}

const W = 720;
const PAD = { top: 10, right: 60, bottom: 20, left: 8 };

export function LineChart({ title, lines, dates, height = 220, guides = [], yMin, yMax, format = (v) => v.toFixed(2) }: Props) {
  const all = lines.flatMap((l) => l.values.filter((v): v is number => v !== null && Number.isFinite(v)));
  if (all.length === 0 || dates.length < 2) return null;
  const lo = yMin ?? Math.min(...all, ...guides);
  const hi = yMax ?? Math.max(...all, ...guides);
  const span = hi - lo || 1;
  const n = dates.length;
  const x = (i: number) => PAD.left + (i / (n - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - lo) / span) * (height - PAD.top - PAD.bottom);

  const path = (values: (number | null)[]) => {
    let d = "";
    let pen = false;
    values.forEach((v, i) => {
      if (v === null || !Number.isFinite(v)) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };

  return (
    <figure className="mb-6">
      <figcaption className="mb-1 flex flex-wrap items-center gap-3 text-sm">
        <span className="font-medium">{title}</span>
        {lines.map((l) => (
          <span key={l.label} className="flex items-center gap-1 text-xs text-zinc-500">
            <span className="inline-block h-0.5 w-4" style={{ backgroundColor: l.color }} />
            {l.label}
          </span>
        ))}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${height}`} className="h-auto w-full" role="img" aria-label={title}>
        {[lo, hi].map((v) => (
          <text key={v} x={W - PAD.right + 4} y={y(v) + 4} fontSize="11" className="fill-zinc-500">
            {format(v)}
          </text>
        ))}
        {guides.map((g) => (
          <line key={g} x1={PAD.left} x2={W - PAD.right} y1={y(g)} y2={y(g)} strokeWidth="1" strokeDasharray="3 3" className="stroke-zinc-300 dark:stroke-zinc-700" />
        ))}
        {lines.map((l) => (
          <path key={l.label} d={path(l.values)} fill="none" stroke={l.color} strokeWidth="1.5" strokeDasharray={l.dashed ? "4 3" : undefined} />
        ))}
        <text x={PAD.left} y={height - 4} fontSize="11" className="fill-zinc-500">{dates[0]}</text>
        <text x={W - PAD.right} y={height - 4} fontSize="11" textAnchor="end" className="fill-zinc-500">{dates[n - 1]}</text>
      </svg>
    </figure>
  );
}
