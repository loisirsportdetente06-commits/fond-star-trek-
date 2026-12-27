import { LcarsGauge } from './LcarsGauge';
import type { TelemetryData, TempUnit } from '../types/telemetry';
import {
  computeStardate,
  formatClock,
  formatFrenchDate,
  formatTemp,
  tempUnitLabel,
} from '../utils/formatters';

interface WallpaperViewProps {
  now: Date;
  telemetry: TelemetryData;
  tempUnit: TempUnit;
  stationName: string;
  warpActive: boolean;
}

export function WallpaperView({
  now,
  telemetry,
  tempUnit,
  stationName,
  warpActive,
}: WallpaperViewProps) {
  const unit = tempUnitLabel(tempUnit);

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between px-6 py-8">
      {/* Espace central lumineux laissant le champ d'étoiles respirer */}
      <div className="my-auto flex flex-col items-center text-center">
        <p className="font-mono text-xs tracking-[0.28em] uppercase text-[#66ccff]/85">
          {stationName} · Date stellaire {computeStardate(now)}
        </p>

        <div
          className="mt-2 font-mono text-[clamp(3.6rem,11vw,8.2rem)] font-bold leading-none tracking-[0.06em] text-[#fff6e5] tabular-nums"
          style={{ textShadow: '0 0 36px rgba(102, 204, 255, 0.25)' }}
        >
          {formatClock(now)}
        </div>

        <p
          className="mt-3 text-lg font-medium tracking-[0.14em] uppercase text-[#ffcc66]/90 sm:text-xl"
          style={{ fontFamily: 'var(--font-lcars)' }}
        >
          {formatFrenchDate(now)}
        </p>

        {warpActive && (
          <p className="mt-2 font-mono text-xs tracking-[0.22em] text-[#66ccff]">
            VITESSE DE DISTORSION · FACTEUR 9.2
          </p>
        )}
      </div>

      {/* Quatre cadrans compacts alignés en bas */}
      <div className="grid w-full max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
        <LcarsGauge
          label="CPU"
          value={telemetry.cpuLoad}
          max={100}
          unit="%"
          sublabel={`${telemetry.cpuClockGhz.toFixed(2)} GHz`}
          accentColor="#66ccff"
          warnAt={78}
          critAt={92}
          size="sm"
        />
        <LcarsGauge
          label="Temp. CPU"
          value={formatTemp(telemetry.cpuTemp, tempUnit, 0)}
          min={tempUnit === 'F' ? 68 : 20}
          max={tempUnit === 'F' ? 220 : 105}
          unit={unit}
          sublabel={`Pic ${formatTemp(telemetry.cpuTempPeak, tempUnit, 0)}${unit}`}
          accentColor="#ff9900"
          warnAt={tempUnit === 'F' ? 167 : 75}
          critAt={tempUnit === 'F' ? 190 : 88}
          size="sm"
        />
        <LcarsGauge
          label="GPU"
          value={telemetry.gpuLoad}
          max={100}
          unit="%"
          sublabel={`${formatTemp(telemetry.gpuTemp, tempUnit, 0)}${unit}`}
          accentColor="#cc99cc"
          warnAt={82}
          critAt={95}
          size="sm"
        />
        <LcarsGauge
          label="RAM"
          value={telemetry.ramPct}
          max={100}
          unit="%"
          sublabel={`${telemetry.ramUsedGb.toFixed(1)} / ${telemetry.ramTotalGb.toFixed(0)} Go`}
          accentColor="#9999ff"
          warnAt={80}
          critAt={92}
          size="sm"
        />
      </div>
    </div>
  );
}
