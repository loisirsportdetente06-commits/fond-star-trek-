import { LcarsGauge } from './LcarsGauge';
import { SparklineChart } from './SparklineChart';
import type { HistoryPoint, TelemetryData } from '../types/telemetry';

interface MemoryDiskViewProps {
  telemetry: TelemetryData;
  history: HistoryPoint[];
}

export function MemoryDiskView({ telemetry, history }: MemoryDiskViewProps) {
  const freeGb = Math.max(0, telemetry.ramTotalGb - telemetry.ramUsedGb - telemetry.ramCachedGb);
  const usedShare = (telemetry.ramUsedGb / Math.max(1, telemetry.ramTotalGb)) * 100;
  const cachedShare = (telemetry.ramCachedGb / Math.max(1, telemetry.ramTotalGb)) * 100;

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-y-auto lcars-scroll px-5 py-5 lg:px-8">
      <div>
        <h2
          className="text-xl font-bold tracking-[0.14em] uppercase text-[#9999ff]"
          style={{ fontFamily: 'var(--font-lcars)' }}
        >
          Mémoire Vive & Stockage
        </h2>
        <p className="font-mono text-[11px] text-white/60">
          Répartition RAM active, mémoire cache, pagination et débits disque
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <LcarsGauge
          label="Mémoire RAM"
          value={telemetry.ramPct}
          max={100}
          unit="%"
          sublabel={`${telemetry.ramUsedGb.toFixed(1)} / ${telemetry.ramTotalGb.toFixed(0)} Go`}
          accentColor="#9999ff"
          warnAt={80}
          critAt={92}
        />
        <LcarsGauge
          label="Stockage Utilisé"
          value={telemetry.diskUsedPct}
          max={100}
          unit="%"
          sublabel="Volume principal"
          accentColor="#cc6666"
          warnAt={85}
          critAt={95}
        />
        <LcarsGauge
          label="Lecture Disque"
          value={telemetry.diskReadMbps}
          max={1200}
          unit="Mo/s"
          sublabel="NVMe / SSD"
          accentColor="#66ccff"
        />
        <LcarsGauge
          label="Écriture Disque"
          value={telemetry.diskWriteMbps}
          max={900}
          unit="Mo/s"
          sublabel="Flux continu"
          accentColor="#ff9900"
        />
      </div>

      {/* Barre de répartition mémoire */}
      <div className="rounded-xl border border-white/10 bg-black/55 px-4 py-3.5 backdrop-blur-[3px]">
        <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
          <span className="font-bold tracking-[0.1em] text-[#ffcc66]">
            CARTOGRAPHIE MÉMOIRE ({telemetry.ramTotalGb.toFixed(0)} Go)
          </span>
          <span className="text-white/60 tabular-nums">
            SWAP : {telemetry.swapUsedGb.toFixed(1)} / {telemetry.swapTotalGb.toFixed(0)} Go
          </span>
        </div>

        <div className="flex h-6 w-full overflow-hidden rounded-sm bg-white/10">
          <div
            className="h-full bg-[#9999ff] transition-[width] duration-500"
            style={{ width: `${Math.min(100, usedShare)}%` }}
            title={`Active: ${telemetry.ramUsedGb.toFixed(1)} Go`}
          />
          <div
            className="h-full bg-[#66ccff]/75 transition-[width] duration-500"
            style={{ width: `${Math.min(100 - usedShare, cachedShare)}%` }}
            title={`Cache: ${telemetry.ramCachedGb.toFixed(1)} Go`}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap gap-5 font-mono text-[11px] tabular-nums">
          <span className="flex items-center gap-2 text-white/80">
            <span className="inline-block h-2.5 w-2.5 bg-[#9999ff]" aria-hidden="true" />
            Active : <strong className="text-[#9999ff]">{telemetry.ramUsedGb.toFixed(1)} Go</strong>
          </span>
          <span className="flex items-center gap-2 text-white/80">
            <span className="inline-block h-2.5 w-2.5 bg-[#66ccff]/75" aria-hidden="true" />
            Cache : <strong className="text-[#66ccff]">{telemetry.ramCachedGb.toFixed(1)} Go</strong>
          </span>
          <span className="flex items-center gap-2 text-white/80">
            <span className="inline-block h-2.5 w-2.5 bg-white/20" aria-hidden="true" />
            Libre : <strong className="text-white">{freeGb.toFixed(1)} Go</strong>
          </span>
        </div>
      </div>

      <SparklineChart
        title="Débits Disque I/O (Mo/s)"
        series={[
          {
            label: 'LECTURE',
            values: history.map((h) => h.diskRead),
            color: '#66ccff',
            unit: 'Mo/s',
          },
          {
            label: 'ÉCRITURE',
            values: history.map((h) => h.diskWrite),
            color: '#ff9900',
            unit: 'Mo/s',
          },
        ]}
      />
    </div>
  );
}
