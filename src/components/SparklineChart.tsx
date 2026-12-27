import { useState } from 'react';

interface SparklineSeries {
  label: string;
  values: number[];
  color: string;
  unit: string;
}

interface SparklineChartProps {
  title: string;
  series: SparklineSeries[];
  min?: number;
  max?: number;
  height?: number;
}

export function SparklineChart({
  title,
  series,
  min = 0,
  max,
  height = 148,
}: SparklineChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 560;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 22;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const allVals = series.flatMap((s) => s.values);
  const computedMax =
    max !== undefined
      ? max
      : Math.max(10, Math.ceil((Math.max(...allVals, 10) * 1.18) / 10) * 10);

  const pointCount = Math.max(2, ...series.map((s) => s.values.length));

  const getX = (i: number) => padL + (i / (pointCount - 1)) * plotW;
  const getY = (v: number) => {
    const ratio = (Math.max(min, Math.min(computedMax, v)) - min) / Math.max(1e-6, computedMax - min);
    return padT + plotH - ratio * plotH;
  };

  const gridLines = 4;

  const handleMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(padL, Math.min(width - padR, relX));
    const idx = Math.round(((clampedX - padL) / plotW) * (pointCount - 1));
    setHoverIdx(Math.max(0, Math.min(pointCount - 1, idx)));
  };

  return (
    <div className="rounded-xl border border-white/10 bg-black/55 px-3.5 py-3 backdrop-blur-[3px]">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span
          className="text-xs font-bold tracking-[0.12em] uppercase text-[#ffcc66]"
          style={{ fontFamily: 'var(--font-lcars)' }}
        >
          {title}
        </span>

        <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] tabular-nums">
          {series.map((s) => {
            const val =
              hoverIdx !== null && s.values[hoverIdx] !== undefined
                ? s.values[hoverIdx]
                : s.values[s.values.length - 1] ?? 0;
            return (
              <span key={s.label} className="flex items-center gap-1.5 text-white/80">
                <span
                  className="inline-block h-2 w-3"
                  style={{ backgroundColor: s.color }}
                  aria-hidden="true"
                />
                <span className="text-white/55">{s.label}</span>
                <strong style={{ color: s.color }}>
                  {val.toFixed(val % 1 === 0 ? 0 : 1)} {s.unit}
                </strong>
              </span>
            );
          })}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto cursor-crosshair select-none"
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Lignes de grille */}
        {Array.from({ length: gridLines + 1 }, (_, i) => {
          const y = padT + (i / gridLines) * plotH;
          const labelVal = Math.round(computedMax - (i / gridLines) * (computedMax - min));
          return (
            <g key={i}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill="rgba(255,255,255,0.42)"
                className="font-mono text-[9px] tabular-nums"
              >
                {labelVal}
              </text>
            </g>
          );
        })}

        {/* Courbes */}
        {series.map((s) => {
          if (s.values.length < 2) return null;
          const linePath = s.values
            .map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`)
            .join(' ');
          const areaPath = `${linePath} L ${getX(s.values.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

          return (
            <g key={s.label}>
              <path d={areaPath} fill={s.color} fillOpacity="0.11" />
              <path
                d={linePath}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* Réticule interactif au survol */}
        {hoverIdx !== null && (
          <g>
            <line
              x1={getX(hoverIdx)}
              y1={padT}
              x2={getX(hoverIdx)}
              y2={padT + plotH}
              stroke="rgba(255,204,102,0.55)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            {series.map((s) => {
              const v = s.values[hoverIdx];
              if (v === undefined) return null;
              return (
                <circle
                  key={s.label}
                  cx={getX(hoverIdx)}
                  cy={getY(v)}
                  r="3.5"
                  fill="#000"
                  stroke={s.color}
                  strokeWidth="2"
                />
              );
            })}
          </g>
        )}

        <text
          x={padL}
          y={height - 4}
          fill="rgba(255,255,255,0.38)"
          className="font-mono text-[9px]"
        >
          -36s
        </text>
        <text
          x={width - padR}
          y={height - 4}
          textAnchor="end"
          fill="rgba(255,255,255,0.38)"
          className="font-mono text-[9px]"
        >
          MAINTENANT
        </text>
      </svg>
    </div>
  );
}
