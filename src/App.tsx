/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Maximize2, Minimize2, Settings2 } from 'lucide-react';
import { BridgeModal } from './components/BridgeModal';
import { CpuView } from './components/CpuView';
import { MemoryDiskView } from './components/MemoryDiskView';
import { OverviewView } from './components/OverviewView';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { SystemNetworkView } from './components/SystemNetworkView';
import { ThermalGpuView } from './components/ThermalGpuView';
import { WallpaperView } from './components/WallpaperView';
import { useTelemetry } from './hooks/useTelemetry';
import type { AppSettings, ViewId } from './types/telemetry';
import { computeStardate, formatClock, formatTemp, tempUnitLabel } from './utils/formatters';

const STORAGE_KEY = 'lcars_pc_monitor_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'tng',
  tempUnit: 'C',
  stationName: 'USS ENTERPRISE',
  stationCode: 'NCC-1701-D',
  dataSource: 'simulation',
  bridgeUrl: 'http://127.0.0.1:8085/data.json',
  pollIntervalMs: 1200,
};

function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface NavBlock {
  id: ViewId;
  label: string;
  code: string;
  bgVar: string;
  growClass: string;
}

const NAV_BLOCKS: NavBlock[] = [
  { id: 'overview', label: 'PONT PRINCIPAL', code: '01-A', bgVar: 'var(--lcars-amber)', growClass: 'flex-[0.85]' },
  { id: 'cpu', label: 'PROCESSEUR', code: 'CPU', bgVar: 'var(--lcars-secondary)', growClass: 'flex-[1.25]' },
  { id: 'thermal', label: 'THERMIQUE / GPU', code: 'THM', bgVar: 'var(--lcars-coral)', growClass: 'flex-[1.05]' },
  { id: 'memory', label: 'MÉMOIRE / DISQUE', code: 'RAM', bgVar: 'var(--lcars-accent)', growClass: 'flex-[1]' },
  { id: 'system', label: 'RÉSEAU / PC', code: 'SYS', bgVar: 'var(--lcars-violet)', growClass: 'flex-[0.9]' },
  { id: 'wallpaper', label: 'FOND D’ÉCRAN', code: '404', bgVar: 'var(--lcars-primary)', growClass: 'flex-[0.8]' },
];

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [warpActive, setWarpActive] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { telemetry, history, specs, bridgeError, handleFpsSample, resetPeaks } =
    useTelemetry(settings, warpActive);

  // Sauvegarde des préférences dans localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignorer si quota dépassé
    }
  }, [settings]);

  // Horloge en direct (1s)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Raccourci clavier Espace pour Warp (sauf quand modal ouverte ou champ texte actif)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setWarpActive((prev) => !prev);
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  // Suivi plein écran
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Certaines iframes restreignent le plein écran
    }
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const tempLabel = `${formatTemp(telemetry.cpuTemp, settings.tempUnit, 0)}${tempUnitLabel(settings.tempUnit)}`;

  return (
    <div
      data-lcars-theme={settings.theme}
      className="relative h-screen w-screen overflow-hidden bg-black text-[var(--lcars-amber)] select-none"
    >
      {/* Champ d'étoiles 3D animé */}
      <StarfieldCanvas warpActive={warpActive} onFpsSample={handleFpsSample} />

      {/* Coque LCARS principale */}
      <div
        className="relative z-10 grid h-screen w-screen p-2.5 sm:p-4"
        style={{
          gridTemplateColumns: 'var(--lcars-sidebar-w) 1fr',
          gridTemplateRows: 'var(--lcars-bar-h) 1fr var(--lcars-bar-h)',
        }}
      >
        {/* Coude supérieur gauche */}
        <div
          className="flex items-end justify-start rounded-tl-[38px] px-3.5 pb-1.5 text-black font-bold tracking-[0.08em]"
          style={{
            backgroundColor: 'var(--lcars-primary)',
            fontFamily: 'var(--font-lcars)',
            fontSize: 'clamp(0.78rem, 1.1vw, 0.98rem)',
          }}
        >
          LCARS 47-9
        </div>

        {/* Barre supérieure */}
        <header className="flex items-start gap-[6px] pl-[6px]">
          <div
            className="h-[64%] flex-1"
            style={{ backgroundColor: 'var(--lcars-primary)' }}
          />
          <div
            className="flex h-[64%] shrink-0 items-center gap-3.5 border-b-2 bg-black/70 px-3.5 font-mono text-[clamp(0.74rem,1.05vw,0.98rem)] font-semibold tracking-[0.08em] tabular-nums"
            style={{ borderColor: 'rgba(255, 153, 0, 0.4)' }}
          >
            <span className="hidden md:inline text-[var(--lcars-amber)]">
              STARDATE {computeStardate(now)}
            </span>
            <span className="text-white">{formatClock(now)}</span>
            <span className="hidden sm:inline text-[var(--lcars-accent)]">
              CPU {telemetry.cpuLoad}% · {tempLabel}
            </span>
          </div>
          <div
            className="flex h-[64%] shrink-0 items-center justify-center rounded-r-full px-3.5 text-[clamp(0.68rem,0.9vw,0.85rem)] font-bold tracking-[0.08em] text-black whitespace-nowrap"
            style={{
              backgroundColor: warpActive ? 'var(--lcars-accent)' : 'var(--lcars-violet)',
              fontFamily: 'var(--font-lcars)',
            }}
          >
            {warpActive ? 'WARP 9.2' : 'IMPULSE'}
          </div>
        </header>

        {/* Barre latérale gauche interactive */}
        <aside
          aria-label="Navigation LCARS"
          className="flex flex-col gap-[6px] py-[6px]"
        >
          {NAV_BLOCKS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`${item.growClass} group relative flex w-full cursor-pointer flex-col items-end justify-end overflow-hidden px-3 py-2 text-right text-black transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isActive ? 'brightness-115 pl-1' : 'opacity-82 hover:opacity-100 hover:brightness-105'
                }`}
                style={{
                  backgroundColor: item.bgVar,
                  fontFamily: 'var(--font-lcars)',
                }}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1.5 bg-white"
                  />
                )}
                <span className="font-mono text-[9px] font-bold tracking-[0.08em] opacity-65">
                  {item.code}
                </span>
                <span className="truncate text-[clamp(0.68rem,0.95vw,0.88rem)] font-bold leading-tight tracking-[0.06em]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Écran central (Viewscreen) */}
        <main className="relative overflow-hidden">
          {/* Courbes intérieures concaves */}
          <div className="lcars-curve-tl pointer-events-none absolute top-0 left-0 z-20 h-[28px] w-[28px]" />
          <div className="lcars-curve-bl pointer-events-none absolute bottom-0 left-0 z-20 h-[28px] w-[28px]" />

          <div className="h-full w-full pl-[18px]">
            {activeView === 'overview' && (
              <OverviewView
                telemetry={telemetry}
                specs={specs}
                tempUnit={settings.tempUnit}
                stationName={settings.stationName}
                stationCode={settings.stationCode}
                warpActive={warpActive}
                onSelectView={(v) => setActiveView(v)}
              />
            )}
            {activeView === 'cpu' && (
              <CpuView
                telemetry={telemetry}
                history={history}
                specs={specs}
                tempUnit={settings.tempUnit}
                onResetPeaks={resetPeaks}
              />
            )}
            {activeView === 'thermal' && (
              <ThermalGpuView
                telemetry={telemetry}
                history={history}
                specs={specs}
                tempUnit={settings.tempUnit}
              />
            )}
            {activeView === 'memory' && (
              <MemoryDiskView telemetry={telemetry} history={history} />
            )}
            {activeView === 'system' && (
              <SystemNetworkView
                telemetry={telemetry}
                history={history}
                specs={specs}
                onOpenBridge={() => setModalOpen(true)}
              />
            )}
            {activeView === 'wallpaper' && (
              <WallpaperView
                now={now}
                telemetry={telemetry}
                tempUnit={settings.tempUnit}
                stationName={settings.stationName}
                warpActive={warpActive}
              />
            )}
          </div>
        </main>

        {/* Coude inférieur gauche */}
        <div
          className="flex items-start justify-start rounded-bl-[38px] px-3.5 pt-1.5 text-black font-bold tracking-[0.08em]"
          style={{
            backgroundColor: 'var(--lcars-secondary)',
            fontFamily: 'var(--font-lcars)',
            fontSize: 'clamp(0.76rem, 1.05vw, 0.95rem)',
          }}
        >
          SEC-04
        </div>

        {/* Barre inférieure */}
        <footer className="flex items-end gap-[6px] pl-[6px]">
          <div
            className="h-[64%] flex-1"
            style={{ backgroundColor: 'var(--lcars-secondary)' }}
          />

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            title="Configurer capteurs PC & thème"
            className="flex h-[64%] shrink-0 cursor-pointer items-center gap-1.5 px-3 text-[clamp(0.68rem,0.9vw,0.82rem)] font-bold tracking-[0.06em] text-black transition-all hover:brightness-110 whitespace-nowrap"
            style={{
              backgroundColor: 'var(--lcars-amber)',
              fontFamily: 'var(--font-lcars)',
            }}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {telemetry.bridgeConnected ? 'CAPTEURS RÉELS' : 'CONFIG / SONDES'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title="Plein écran (touche F)"
            className="flex h-[64%] shrink-0 cursor-pointer items-center gap-1.5 px-3 text-[clamp(0.68rem,0.9vw,0.82rem)] font-bold tracking-[0.06em] text-black transition-all hover:brightness-110 whitespace-nowrap"
            style={{
              backgroundColor: 'var(--lcars-violet)',
              fontFamily: 'var(--font-lcars)',
            }}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">
              {isFullscreen ? 'QUITTER' : 'PLEIN ÉCRAN'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWarpActive((prev) => !prev)}
            className="h-[64%] shrink-0 cursor-pointer rounded-r-full px-4 sm:px-5 text-[clamp(0.72rem,0.95vw,0.88rem)] font-bold tracking-[0.1em] text-black transition-all hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
            style={{
              backgroundColor: warpActive ? 'var(--lcars-coral)' : 'var(--lcars-accent)',
              boxShadow: warpActive ? '0 0 18px rgba(204, 102, 102, 0.55)' : undefined,
              fontFamily: 'var(--font-lcars)',
            }}
          >
            {warpActive ? 'STOP WARP' : 'ENGAGE WARP'}
          </button>
        </footer>
      </div>

      {/* Modal de configuration & pont capteurs réels */}
      <BridgeModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        bridgeConnected={telemetry.bridgeConnected}
        bridgeError={bridgeError}
      />
    </div>
  );
}
