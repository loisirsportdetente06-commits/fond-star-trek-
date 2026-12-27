import { LcarsGauge } from './LcarsGauge';
import { SparklineChart } from './SparklineChart';
import type { HardwareSpecs, HistoryPoint, TelemetryData, TempUnit } from '../types/telemetry';
import { formatTemp, tempUnitLabel } from '../utils/formatters';

interface ThermalGpuViewProps {
  telemetry: TelemetryData;
  history: HistoryPoint[];
  specs: HardwareSpecs;
  tempUnit: TempUnit;
}

export function ThermalGpuView({
  telemetry,
  history,
  specs,
  tempUnit,
}: ThermalGpuViewProps) {
  const unit = tempUnitLabel(tempUnit);
  const maxTemp = tempUnit === 'F' ? 220 : 105;
  const minTemp = tempUnit === 'F' ? 68 : 20;
  const warnTemp = tempUnit === 'F' ? 167 : 75;
  const critTemp = tempUnit === 'F' ? 190 : 88;

  const zones = [
    { name: 'CPU Package', val: telemetry.cpuTemp, color: '#ff9900' },
    { name: 'GPU Core', val: telemetry.gpuTemp, color: '#cc99cc' },
    { name: 'SSD / NVMe', val: telemetry.nvmeTemp, color: '#66ccff' },
    { name: 'Carte Mère / VRM', val: telemetry.moboTemp, color: '#9999ff' },
  ];

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-y-auto lcars-scroll px-5 py-5 lg:px-8">
      <div>
        <h2
          className="text-xl font-bold tracking-[0.14em] uppercase text-[#cc99cc]"
          style={{ fontFamily: 'var(--font-lcars)' }}
        >
          Thermique, GPU & Ventilation
        </h2>
        <p className="truncate font-mono text-[11px] text-white/60">
          Carte graphique : {specs.gpuRenderer}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <LcarsGauge
          label="GPU · Charge"
          value={telemetry.gpuLoad}
          max={100}
          unit="%"
          sublabel={`${telemetry.gpuClockMhz} MHz · ${telemetry.gpuPowerW} W`}
          accentColor="#cc99cc"
          warnAt={82}
          critAt={95}
        />
        <LcarsGauge
          label="Température GPU"
          value={formatTemp(telemetry.gpuTemp, tempUnit, 1)}
          min={minTemp}
          max={maxTemp}
          decimals={1}
          unit={unit}
          peakValue={formatTemp(telemetry.gpuTempPeak, tempUnit, 1)}
          sublabel={`VRAM ${telemetry.vramUsedGb.toFixed(1)} / ${telemetry.vramTotalGb.toFixed(0)} Go`}
          accentColor="#ff9900"
          warnAt={warnTemp}
          critAt={critTemp}
        />
        <LcarsGauge
          label="Ventilateur CPU"
          value={telemetry.fanCpuRpm}
          max={2800}
          unit="RPM"
          sublabel={`Châssis : ${telemetry.fanCaseRpm} RPM`}
          accentColor="#66ccff"
        />
        <LcarsGauge
          label="Ventilateur GPU"
          value={telemetry.fanGpuRpm}
          max={3000}
          unit="RPM"
          sublabel={telemetry.fanGpuRpm === 0 ? 'Mode silencieux (0 RPM)' : 'Refroidissement actif'}
          accentColor="#9999ff"
        />
      </div>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.4fr_1fr]">
        <SparklineChart
          title={`Courbes Thermiques (${unit})`}
          min={minTemp}
          max={maxTemp}
          series={[
            {
              label: 'CPU',
              values: history.map((h) => formatTemp(h.cpuTemp, tempUnit, 1)),
              color: '#ff9900',
              unit,
            },
            {
              label: 'GPU',
              values: history.map((h) => formatTemp(h.gpuTemp, tempUnit, 1)),
              color: '#cc99cc',
              unit,
            },
          ]}
        />

        <div className="rounded-xl border border-white/10 bg-black/55 px-4 py-3.5 backdrop-blur-[3px]">
          <div
            className="mb-3 text-xs font-bold tracking-[0.12em] uppercase text-[#ffcc66]"
            style={{ fontFamily: 'var(--font-lcars)' }}
          >
            Sondes thermiques par zone
          </div>

          <div className="space-y-3 font-mono text-[11px] tabular-nums">
            {zones.map((z) => {
              const display = formatTemp(z.val, tempUnit, 1);
              const pct = Math.max(0, Math.min(100, ((z.val - 20) / 85) * 100));
              const stateColor = z.val >= 88 ? '#ff5555' : z.val >= 75 ? '#ffaa33' : z.color;
              return (
                <div key={z.name} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-white/75">{z.name}</span>
                    <span style={{ color: stateColor }}>
                      {display.toFixed(1)} {unit}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-sm bg-white/10">
                    <div
                      className="h-full transition-[width] duration-500"
                      style={{ width: `${pct}%`, backgroundColor: stateColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
