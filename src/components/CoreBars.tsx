interface CoreBarsProps {
  coreLoads: number[];
  accentColor?: string;
}

export function CoreBars({ coreLoads, accentColor = '#66ccff' }: CoreBarsProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/55 px-3.5 py-3 backdrop-blur-[3px]">
      <div className="mb-2.5 flex items-center justify-between">
        <span
          className="text-xs font-bold tracking-[0.12em] uppercase text-[#ffcc66]"
          style={{ fontFamily: 'var(--font-lcars)' }}
        >
          Répartition par cœur logique ({coreLoads.length})
        </span>
        <span className="font-mono text-[10px] text-white/55">
          CHARGE INDIVIDUELLE (%)
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        {coreLoads.map((load, idx) => {
          const color = load >= 88 ? '#ff5555' : load >= 70 ? '#ffaa33' : accentColor;
          return (
            <div key={idx} className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                <span className="text-white/60">C{String(idx + 1).padStart(2, '0')}</span>
                <span style={{ color }}>{Math.round(load)}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-[2px] bg-white/10">
                <div
                  className="h-full transition-[width] duration-300 ease-out"
                  style={{ width: `${Math.max(2, Math.min(100, load))}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
