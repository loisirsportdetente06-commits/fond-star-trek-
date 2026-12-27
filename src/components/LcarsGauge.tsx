interface LcarsGaugeProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  unit: string;
  sublabel?: string;
  detailRight?: string;
  accentColor?: string;
  warnAt?: number; // Seuil d'alerte (ex: 75°C ou 80%)
  critAt?: number; // Seuil critique (ex: 88°C ou 92%)
  peakValue?: number;
  decimals?: number;
  size?: 'sm' | 'md' | 'lg';
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export function LcarsGauge({
  label,
  value,
  min = 0,
  max,
  unit,
  sublabel,
  detailRight,
  accentColor = '#66ccff',
  warnAt,
  critAt,
  peakValue,
  decimals = 0,
  size = 'md',
}: LcarsGaugeProps) {
  const clamped = Math.max(min, Math.min(max, value));
  const ratio = (clamped - min) / Math.max(1e-6, max - min);

  // Arc de 250° (-125° à +125°)
  const startAngle = -125;
  const endAngle = 125;
  const totalSweep = endAngle - startAngle;
  const activeEnd = startAngle + totalSweep * ratio;

  const isCrit = typeof critAt === 'number' && value >= critAt;
  const isWarn = !isCrit && typeof warnAt === 'number' && value >= warnAt;

  const activeColor = isCrit ? '#ff4d4d' : isWarn ? '#ffaa33' : accentColor;
  const statusText = isCrit ? 'CRITIQUE' : isWarn ? 'ÉLEVÉ' : 'NOMINAL';

  const cx = 100;
  const cy = 104;
  const radius = 74;
  const tickInner = 60;
  const tickOuter = 66;
  const tickCount = 20;

  // Graduations
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const tRatio = i / tickCount;
    const angle = startAngle + tRatio * totalSweep;
    const isMajor = i % 5 === 0;
    const p1 = polarToCartesian(cx, cy, isMajor ? tickInner - 4 : tickInner, angle);
    const p2 = polarToCartesian(cx, cy, tickOuter, angle);
    return { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, isMajor, reached: tRatio <= ratio };
  });

  // Marqueur de pic (optionnel)
  const peakMarker = (() => {
    if (typeof peakValue !== 'number') return null;
    const pRatio = Math.max(0, Math.min(1, (peakValue - min) / Math.max(1e-6, max - min)));
    const pAngle = startAngle + pRatio * totalSweep;
    const pOuter = polarToCartesian(cx, cy, radius + 9, pAngle);
    const pInner = polarToCartesian(cx, cy, radius - 9, pAngle);
    return { x1: pInner.x, y1: pInner.y, x2: pOuter.x, y2: pOuter.y };
  })();

  // Aiguille subtile sur l'arc
  const needlePos = polarToCartesian(cx, cy, radius, activeEnd);

  const dims =
    size === 'lg'
      ? 'max-w-[270px]'
      : size === 'sm'
      ? 'max-w-[155px]'
      : 'max-w-[210px]';

  const valueTextClass =
    size === 'lg'
      ? 'text-[38px]'
      : size === 'sm'
      ? 'text-[26px]'
      : 'text-[32px]';

  const displayValue =
    decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString();

  return (
    <div
      className="relative flex flex-col justify-between rounded-xl border border-white/10 bg-black/55 px-3 pt-2.5 pb-2.5 backdrop-blur-[3px] transition-colors hover:border-white/20"
    >
      {/* En-tête cadran */}
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.12em]">
        <span
          className="truncate uppercase"
          style={{ color: activeColor, fontFamily: 'var(--font-lcars)' }}
        >
          {label}
        </span>
        {(warnAt !== undefined || critAt !== undefined) && (
          <span
            className="shrink-0 font-mono text-[9px] tracking-[0.08em]"
            style={{
              color: isCrit ? '#ff6666' : isWarn ? '#ffcc66' : 'rgba(255,204,102,0.58)',
            }}
          >
            {isCrit ? '▲ ' : isWarn ? '● ' : ''}
            {statusText}
          </span>
        )}
        {warnAt === undefined && critAt === undefined && detailRight && (
          <span className="shrink-0 font-mono text-[10px] text-white/60 tabular-nums">
            {detailRight}
          </span>
        )}
      </div>

      {/* Cadran SVG */}
      <div className={`mx-auto w-full ${dims}`}>
        <svg viewBox="0 0 200 176" className="w-full h-auto overflow-visible">
          {/* Piste d'arrière-plan */}
          <path
            d={describeArc(cx, cy, radius, startAngle, endAngle)}
            fill="none"
            stroke="rgba(255, 255, 255, 0.1)"
            strokeWidth={size === 'sm' ? 11 : 13}
            strokeLinecap="butt"
          />

          {/* Zone d'alerte discrète sur l'anneau extérieur */}
          {typeof critAt === 'number' && critAt < max && (
            <path
              d={describeArc(
                cx,
                cy,
                radius + 10,
                startAngle + ((Math.max(min, critAt) - min) / (max - min)) * totalSweep,
                endAngle
              )}
              fill="none"
              stroke="rgba(255, 77, 77, 0.55)"
              strokeWidth="2.5"
            />
          )}

          {/* Arc actif */}
          {ratio > 0.005 && (
            <path
              d={describeArc(cx, cy, radius, startAngle, activeEnd)}
              fill="none"
              stroke={activeColor}
              strokeWidth={size === 'sm' ? 11 : 13}
              strokeLinecap="butt"
              style={{
                transition: 'stroke 0.25s ease',
              }}
            />
          )}

          {/* Graduations */}
          {ticks.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={
                t.reached
                  ? activeColor
                  : t.isMajor
                  ? 'rgba(255, 255, 255, 0.35)'
                  : 'rgba(255, 255, 255, 0.15)'
              }
              strokeWidth={t.isMajor ? 2 : 1}
            />
          ))}

          {/* Marqueur de pic */}
          {peakMarker && (
            <line
              x1={peakMarker.x1}
              y1={peakMarker.y1}
              x2={peakMarker.x2}
              y2={peakMarker.y2}
              stroke="#ffcc66"
              strokeWidth="2.2"
            />
          )}

          {/* Repère lumineux en bout d'arc */}
          <circle
            cx={needlePos.x}
            cy={needlePos.y}
            r={size === 'sm' ? 4 : 4.5}
            fill="#ffffff"
          />

          {/* Valeur centrale */}
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fill="#fff8eb"
            className={`font-mono font-bold tabular-nums ${valueTextClass}`}
          >
            {displayValue}
          </text>
          <text
            x={cx}
            y={cy + 25}
            textAnchor="middle"
            fill={activeColor}
            className="font-mono text-[12px] font-semibold tracking-[0.14em]"
          >
            {unit}
          </text>

          {/* Bornes min / max */}
          <text
            x="40"
            y="165"
            textAnchor="middle"
            fill="rgba(255,255,255,0.42)"
            className="font-mono text-[10px] tabular-nums"
          >
            {min}
          </text>
          <text
            x="160"
            y="165"
            textAnchor="middle"
            fill="rgba(255,255,255,0.42)"
            className="font-mono text-[10px] tabular-nums"
          >
            {max}
          </text>
        </svg>
      </div>

      {/* Pied de cadran */}
      <div className="mt-0.5 flex items-center justify-between gap-2 border-t border-white/10 pt-1.5 font-mono text-[10px] text-white/70 tabular-nums">
        <span className="truncate">{sublabel || '—'}</span>
        {peakValue !== undefined ? (
          <span className="shrink-0 text-[#ffcc66]">
            MAX {decimals > 0 ? peakValue.toFixed(decimals) : Math.round(peakValue)}
            {unit}
          </span>
        ) : (
          detailRight && (warnAt !== undefined || critAt !== undefined) && (
            <span className="shrink-0 text-white/60">{detailRight}</span>
          )
        )}
      </div>
    </div>
  );
}
