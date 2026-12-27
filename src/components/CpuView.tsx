import { CoreBars } from './CoreBars';
import { LcarsGauge } from './LcarsGauge';
import { SparklineChart } from './SparklineChart';
import type { HardwareSpecs, HistoryPoint, TelemetryData, TempUnit } from '../types/telemetry';
import { formatTemp, tempUnitLabel } from '../utils/formatters';

interface CpuViewProps {
  telemetry: TelemetryData;
  history: HistoryPoint[];
  specs: HardwareSpecs;
  tempUnit: TempUnit;
  onResetPeaks: () => void;
}

export function CpuView({
  telemetry,
  history,
  specs,
  tempUnit,
  onResetPeaks,
}: CpuViewProps) {
  const unit = tempUnitLabel(tempUnit);
  const cpuTempVal = formatTemp(telemetry.cpuTemp, tempUnit, 1);
  const tempHistory = history.map((h) => formatTemp(h.cpuTemp, tempUnit, 1));

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-y-auto lcars-scroll px-5 py-5 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className="text-xl font-bold tracking-[0.14em] uppercase text-[#66ccff]"
            style={{ fontFamily: 'var(--font-lcars)' }}
          >
            Diagnostic Processeur
          </h2>
          <p className="font-mono text-[11px] text-white/60">
            Architecture {specs.architecture} · {specs.logicalCores} threads logiques détectés
          </p>
        </div>

        <button
          type="button"
          onClick={onResetPeaks}
          className="cursor-pointer rounded-md border border-[#ffcc66]/40 bg-black/60 px-3 py-1.5 font-mono text-[11px] text-[#ffcc66] transition-colors hover:bg-[#ffcc66] hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffcc66]"
        >
          Réinitialiser les pics
        </button>
      </div>

      {/* Cadrans CPU principaux */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <LcarsGauge
          label="Charge CPU Globale"
          value={telemetry.cpuLoad}
          max={100}
          unit="%"
          sublabel="Utilisation moyenne"
          accentColor="#66ccff"
          warnAt={78}
          critAt={92}
        />
        <LcarsGauge
          label="Température CPU"
          value={cpuTempVal}
          min={tempUnit === 'F' ? 68 : 20}
          max={tempUnit === 'F' ? 220 : 105}
          unit={unit}
          decimals={1}
          peakValue={formatTemp(telemetry.cpuTempPeak, tempUnit, 1)}
          sublabel="Sonde Package"
          accentColor="#ff9900"
          warnAt={tempUnit === 'F' ? 167 : 75}
          critAt={tempUnit === 'F' ? 190 : 88}
        />
        <LcarsGauge
          label="Fréquence Horloge"
          value={telemetry.cpuClockGhz}
          min={1}
          max={6}
          decimals={2}
          unit="GHz"
          sublabel={`Tension ${telemetry.cpuVoltage.toFixed(2)} V`}
          accentColor="#ffcc66"
        />
        <LcarsGauge
          label="Puissance (TDP)"
          value={telemetry.cpuPowerW}
          max={180}
          unit="W"
          sublabel={`Ventilateur ${telemetry.fanCpuRpm} RPM`}
          accentColor="#cc6666"
          warnAt={125}
          critAt={155}
        />
      </div>

      {/* Courbe en direct */}
      <SparklineChart
        title={`Historique Charge & Température CPU (36s)`}
        max={tempUnit === 'F' ? 220 : 105}
        series={[
          {
            label: 'CHARGE',
            values: history.map((h) => h.cpuLoad),
            color: '#66ccff',
            unit: '%',
          },
          {
            label: 'TEMP',
            values: tempHistory,
            color: '#ff9900',
            unit,
          },
        ]}
      />

      {/* Détail par cœur */}
      <CoreBars coreLoads={telemetry.coreLoads} accentColor="#66ccff" />
    </div>
  );
}
