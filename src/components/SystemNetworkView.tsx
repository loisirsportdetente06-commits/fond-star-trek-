import { LcarsGauge } from './LcarsGauge';
import { SparklineChart } from './SparklineChart';
import type { HardwareSpecs, HistoryPoint, TelemetryData } from '../types/telemetry';
import { formatUptime } from '../utils/formatters';

interface SystemNetworkViewProps {
  telemetry: TelemetryData;
  history: HistoryPoint[];
  specs: HardwareSpecs;
  onOpenBridge: () => void;
}

export function SystemNetworkView({
  telemetry,
  history,
  specs,
  onOpenBridge,
}: SystemNetworkViewProps) {
  const specRows: Array<{ label: string; value: string; real?: boolean }> = [
    { label: 'Système d’exploitation', value: specs.osName, real: true },
    { label: 'Architecture', value: specs.architecture, real: true },
    { label: 'Navigateur / Moteur', value: specs.browserName, real: true },
    { label: 'Cœurs CPU logiques', value: `${specs.logicalCores} threads`, real: true },
    {
      label: 'Processeur graphique (WebGL)',
      value: specs.gpuRenderer,
      real: true,
    },
    {
      label: 'Indice RAM (Navigateur)',
      value: specs.deviceMemoryHintGb
        ? `≥ ${specs.deviceMemoryHintGb} Go (plafonné par le navigateur)`
        : 'Non exposé par le navigateur',
      real: true,
    },
    {
      label: 'Résolution d’écran',
      value: `${specs.screenResolution} (${specs.colorDepth}-bit · DPR ${specs.pixelRatio}×)`,
      real: true,
    },
    { label: 'Zone d’affichage active', value: specs.viewportSize, real: true },
    {
      label: 'Connexion réseau',
      value: `${specs.online ? 'En ligne' : 'Hors ligne'} · ${specs.connectionType}${
        specs.downlinkHintMbps !== null ? ` (~${specs.downlinkHintMbps} Mb/s)` : ''
      }`,
      real: true,
    },
    {
      label: 'Batterie',
      value:
        specs.batteryLevelPct !== null
          ? `${specs.batteryLevelPct}% (${specs.batteryCharging ? 'En charge' : 'Sur batterie'})`
          : 'Alimentation secteur / Non exposée',
      real: true,
    },
    { label: 'Durée de session LCARS', value: formatUptime(telemetry.uptimeSec), real: true },
    { label: 'Fréquence d’images', value: `${telemetry.fps} FPS (${telemetry.frameTimeMs} ms)`, real: true },
  ];

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-y-auto lcars-scroll px-5 py-5 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className="text-xl font-bold tracking-[0.14em] uppercase text-[#66ccff]"
            style={{ fontFamily: 'var(--font-lcars)' }}
          >
            Réseau & Spécifications PC Réelles
          </h2>
          <p className="font-mono text-[11px] text-white/60">
            Informations matérielles détectées directement depuis votre poste
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenBridge}
          className="cursor-pointer rounded-md border border-[#66ccff]/50 bg-[#66ccff]/15 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#66ccff] transition-colors hover:bg-[#66ccff] hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66ccff]"
        >
          Configurer capteurs réels
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <LcarsGauge
          label="Réseau Descendant"
          value={telemetry.netDownMbps}
          max={400}
          decimals={1}
          unit="Mb/s"
          sublabel="Réception"
          accentColor="#66ccff"
        />
        <LcarsGauge
          label="Réseau Montant"
          value={telemetry.netUpMbps}
          max={120}
          decimals={1}
          unit="Mb/s"
          sublabel="Émission"
          accentColor="#9999ff"
        />
        <LcarsGauge
          label="Latence (Ping)"
          value={telemetry.pingMs}
          max={120}
          unit="ms"
          sublabel={specs.rttHintMs ? `RTT navigateur ~${specs.rttHintMs} ms` : 'Connexion active'}
          accentColor="#ffcc66"
          warnAt={60}
          critAt={95}
        />
      </div>

      <SparklineChart
        title="Trafic Réseau en direct (Mb/s)"
        series={[
          {
            label: 'DOWNLOAD',
            values: history.map((h) => h.netDown),
            color: '#66ccff',
            unit: 'Mb/s',
          },
          {
            label: 'UPLOAD',
            values: history.map((h) => h.netUp),
            color: '#9999ff',
            unit: 'Mb/s',
          },
        ]}
      />

      {/* Tableau des specs détectées */}
      <div className="rounded-xl border border-white/10 bg-black/55 px-4 py-3.5 backdrop-blur-[3px]">
        <div
          className="mb-3 text-xs font-bold tracking-[0.12em] uppercase text-[#ffcc66]"
          style={{ fontFamily: 'var(--font-lcars)' }}
        >
          Identité matérielle détectée
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-2 md:grid-cols-2">
          {specRows.map((row) => (
            <div
              key={row.label}
              className="flex items-baseline justify-between gap-4 border-b border-white/8 py-1.5 font-mono text-[11px]"
            >
              <span className="shrink-0 text-white/55">{row.label}</span>
              <span className="truncate text-right text-[#ffcc66]">{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
