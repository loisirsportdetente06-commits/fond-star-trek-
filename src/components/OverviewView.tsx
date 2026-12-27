import { LcarsGauge } from './LcarsGauge';
import type { HardwareSpecs, TelemetryData, TempUnit } from '../types/telemetry';
import { formatTemp, formatUptime, tempUnitLabel } from '../utils/formatters';

interface OverviewViewProps {
  telemetry: TelemetryData;
  specs: HardwareSpecs;
  tempUnit: TempUnit;
  stationName: string;
  stationCode: string;
  warpActive: boolean;
  onSelectView: (view: 'cpu' | 'memory' | 'thermal' | 'system') => void;
}

export function OverviewView({
  telemetry,
  specs,
  tempUnit,
  stationName,
  stationCode,
  warpActive,
  onSelectView,
}: OverviewViewProps) {
  const unit = tempUnitLabel(tempUnit);
  const cpuTempVal = formatTemp(telemetry.cpuTemp, tempUnit, 1);
  const cpuTempPeak = formatTemp(telemetry.cpuTempPeak, tempUnit, 0);
  const gpuTempVal = formatTemp(telemetry.gpuTemp, tempUnit, 0);
  const tempMax = tempUnit === 'F' ? 220 : 105;
  const tempWarn = tempUnit === 'F' ? 167 : 75;
  const tempCrit = tempUnit === 'F' ? 190 : 88;

  const logLines = warpActive
    ? [
        'GÉOMÉTRIE DE DISTORSION : SYMÉTRIQUE',
        `FRÉQUENCE CPU : ${telemetry.cpuClockGhz.toFixed(2)} GHz · ${telemetry.cpuPowerW} W`,
        `REFROIDISSEMENT : ${telemetry.fanCpuRpm} RPM`,
      ]
    : [
        `PROCESSEUR : ${specs.logicalCores} CŒURS LOGIQUES · ${telemetry.cpuVoltage.toFixed(2)} V`,
        `GPU : ${specs.gpuRenderer.slice(0, 34)}`,
        `AFFICHAGE : ${specs.screenResolution} · ${telemetry.fps} FPS (${telemetry.frameTimeMs} ms)`,
      ];

  return (
    <div className="relative flex h-full w-full flex-col justify-between gap-4 overflow-y-auto lcars-scroll px-5 pt-5 pb-3 lg:px-8 lg:pt-6">
      {/* Réticule spatial subtil en arrière-plan */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed top-1/2 left-[56%] -z-0 hidden h-[min(36vw,36vh)] w-[min(36vw,36vh)] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-dashed transition-transform duration-700 md:flex ${
          warpActive
            ? 'scale-110 border-[#66ccff]/35'
            : 'scale-100 border-[#66ccff]/15'
        }`}
      >
        <div className="lcars-spin h-[70%] w-[70%] rounded-full border border-[#ff9900]/15" />
        <div className="lcars-spin-reverse absolute h-[42%] w-[42%] rounded-full border border-dotted border-[#9999ff]/20" />
      </div>

      {/* En-tête discret sur la vue principale */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div className="bg-black/45 px-3.5 py-2 backdrop-blur-[2px] border border-white/10 rounded-lg">
          <h1
            className="text-xl font-bold tracking-[0.14em] uppercase text-[#66ccff] sm:text-2xl"
            style={{ fontFamily: 'var(--font-lcars)' }}
          >
            {stationName} · {stationCode}
          </h1>
          <p className="mt-0.5 font-mono text-[11px] tracking-[0.1em] text-[#cc99cc]">
            {specs.osName} · {specs.logicalCores} cœurs · {specs.screenResolution} · Source :{' '}
            <span className={telemetry.bridgeConnected ? 'text-[#66ffbb]' : 'text-[#ffcc66]'}>
              {telemetry.sourceLabel}
            </span>
          </p>
        </div>

        <div className="hidden items-center gap-5 rounded-lg border border-white/10 bg-black/45 px-4 py-2 font-mono text-[11px] tabular-nums backdrop-blur-[2px] sm:flex">
          <div>
            <span className="text-white/45">SESSION</span>
            <div className="text-[#ffcc66]">{formatUptime(telemetry.uptimeSec)}</div>
          </div>
          <div className="h-6 w-px bg-white/10" aria-hidden="true" />
          <div>
            <span className="text-white/45">FPS</span>
            <div className="text-[#66ccff]">
              {telemetry.fps} <span className="text-[10px] text-white/45">({telemetry.frameTimeMs}ms)</span>
            </div>
          </div>
          <div className="h-6 w-px bg-white/10" aria-hidden="true" />
          <div>
            <span className="text-white/45">VENTILO CPU</span>
            <div className="text-[#cc99cc]">{telemetry.fanCpuRpm} RPM</div>
          </div>
        </div>
      </div>

      {/* Grille principale des 4 cadrans phares */}
      <div className="relative z-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onSelectView('cpu')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66ccff] rounded-xl cursor-pointer"
        >
          <LcarsGauge
            label="CPU · Charge"
            value={telemetry.cpuLoad}
            max={100}
            unit="%"
            sublabel={`${telemetry.cpuClockGhz.toFixed(2)} GHz · ${specs.logicalCores} threads`}
            detailRight={`${telemetry.cpuPowerW} W`}
            accentColor="#66ccff"
            warnAt={78}
            critAt={92}
            size="md"
          />
        </button>

        <button
          type="button"
          onClick={() => onSelectView('thermal')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9900] rounded-xl cursor-pointer"
        >
          <LcarsGauge
            label="Température CPU"
            value={cpuTempVal}
            min={tempUnit === 'F' ? 68 : 20}
            max={tempMax}
            unit={unit}
            decimals={1}
            sublabel={`CM ${formatTemp(telemetry.moboTemp, tempUnit)}${unit} · NVMe ${formatTemp(telemetry.nvmeTemp, tempUnit)}${unit}`}
            peakValue={cpuTempPeak}
            accentColor="#ff9900"
            warnAt={tempWarn}
            critAt={tempCrit}
            size="md"
          />
        </button>

        <button
          type="button"
          onClick={() => onSelectView('thermal')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#cc99cc] rounded-xl cursor-pointer"
        >
          <LcarsGauge
            label="GPU · Charge"
            value={telemetry.gpuLoad}
            max={100}
            unit="%"
            sublabel={`${gpuTempVal}${unit} · ${telemetry.gpuClockMhz} MHz`}
            detailRight={`VRAM ${telemetry.vramUsedGb.toFixed(1)}G`}
            accentColor="#cc99cc"
            warnAt={82}
            critAt={95}
            size="md"
          />
        </button>

        <button
          type="button"
          onClick={() => onSelectView('memory')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9999ff] rounded-xl cursor-pointer"
        >
          <LcarsGauge
            label="Mémoire RAM"
            value={telemetry.ramPct}
            max={100}
            unit="%"
            sublabel={`${telemetry.ramUsedGb.toFixed(1)} / ${telemetry.ramTotalGb.toFixed(0)} Go utilisés`}
            detailRight={`Cache ${telemetry.ramCachedGb.toFixed(1)}G`}
            accentColor="#9999ff"
            warnAt={80}
            critAt={92}
            size="md"
          />
        </button>
      </div>

      {/* Bandeau inférieur : Barres de sous-systèmes + Journal système */}
      <div className="relative z-10 flex flex-col justify-between gap-3.5 lg:flex-row lg:items-end">
        <div className="w-full max-w-md rounded-xl border border-[#9999ff]/25 bg-black/55 px-4 py-3 backdrop-blur-[3px]">
          <div className="space-y-2.5 font-mono text-[11px] tabular-nums">
            <div className="grid grid-cols-[105px_1fr_66px] items-center gap-2.5">
              <span className="text-[#ffcc66]">RÉSEAU ↓</span>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#66ccff] transition-[width] duration-500"
                  style={{ width: `${Math.min(100, (telemetry.netDownMbps / 350) * 100)}%` }}
                />
              </div>
              <span className="text-right text-white/85">{telemetry.netDownMbps.toFixed(1)} Mb/s</span>
            </div>

            <div className="grid grid-cols-[105px_1fr_66px] items-center gap-2.5">
              <span className="text-[#ffcc66]">RÉSEAU ↑</span>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#9999ff] transition-[width] duration-500"
                  style={{ width: `${Math.min(100, (telemetry.netUpMbps / 100) * 100)}%` }}
                />
              </div>
              <span className="text-right text-white/85">{telemetry.netUpMbps.toFixed(1)} Mb/s</span>
            </div>

            <div className="grid grid-cols-[105px_1fr_66px] items-center gap-2.5">
              <span className="text-[#ffcc66]">DISQUE I/O</span>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#ff9900] transition-[width] duration-500"
                  style={{
                    width: `${Math.min(100, ((telemetry.diskReadMbps + telemetry.diskWriteMbps) / 900) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-right text-white/85">{telemetry.diskReadMbps} Mo/s</span>
            </div>

            <div className="grid grid-cols-[105px_1fr_66px] items-center gap-2.5">
              <span className="text-[#ffcc66]">STOCKAGE</span>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#cc6666] transition-[width] duration-500"
                  style={{ width: `${Math.min(100, telemetry.diskUsedPct)}%` }}
                />
              </div>
              <span className="text-right text-white/85">{telemetry.diskUsedPct}%</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectView('system')}
          className="cursor-pointer rounded-lg border border-white/10 bg-black/50 px-4 py-2.5 text-right font-mono text-[11px] leading-relaxed text-[#66ccff]/90 backdrop-blur-[2px] transition-colors hover:border-[#66ccff]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66ccff]"
        >
          {logLines.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </button>
      </div>
    </div>
  );
}
