import { Download, X } from 'lucide-react';
import type { AppSettings, LcarsTheme, TempUnit } from '../types/telemetry';
import { generatePythonBridgeScript } from '../utils/lhmParser';

interface BridgeModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  bridgeConnected: boolean;
  bridgeError: string | null;
}

const THEME_OPTIONS: Array<{ id: LcarsTheme; label: string; swatch: string }> = [
  { id: 'tng', label: 'Classique TNG', swatch: '#ff9900' },
  { id: 'voyager', label: 'Voyager', swatch: '#ff9966' },
  { id: 'nemesis', label: 'Nemesis Bleu', swatch: '#5588ff' },
  { id: 'redalert', label: 'Alerte Rouge', swatch: '#ff4444' },
];

export function BridgeModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  bridgeConnected,
  bridgeError,
}: BridgeModalProps) {
  if (!open) return null;

  const handleDownloadScript = () => {
    const script = generatePythonBridgeScript();
    const blob = new Blob([script], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lcars_bridge.py';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lcars-config-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="lcars-scroll max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#ff9900]/50 bg-[#050810] p-5 text-[#ffcc66] shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête modal */}
        <div className="mb-5 flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2
              id="lcars-config-title"
              className="text-2xl font-bold tracking-[0.12em] uppercase text-[#ff9900]"
              style={{ fontFamily: 'var(--font-lcars)' }}
            >
              Configuration & Capteurs PC
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-white/60">
              Personnalisez l’affichage ou connectez les vraies sondes de votre ordinateur
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-white/80 transition-colors hover:border-[#ff9900] hover:text-[#ff9900]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Personnalisation visuelle */}
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-white/70">
                Nom du vaisseau / PC
              </span>
              <input
                type="text"
                value={settings.stationName}
                onChange={(e) => onUpdateSettings({ stationName: e.target.value })}
                placeholder="USS ENTERPRISE"
                className="w-full rounded-lg border border-white/15 bg-black/70 px-3 py-2 font-mono text-sm text-[#ffcc66] focus:border-[#66ccff] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-white/70">
                Matricule / Modèle
              </span>
              <input
                type="text"
                value={settings.stationCode}
                onChange={(e) => onUpdateSettings({ stationCode: e.target.value })}
                placeholder="NCC-1701-D"
                className="w-full rounded-lg border border-white/15 bg-black/70 px-3 py-2 font-mono text-sm text-[#ffcc66] focus:border-[#66ccff] focus:outline-none"
              />
            </label>
          </div>

          {/* Palette de couleurs LCARS */}
          <div className="space-y-2">
            <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-white/70">
              Palette LCARS
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {THEME_OPTIONS.map((opt) => {
                const active = settings.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: opt.id })}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 font-mono text-xs transition-colors ${
                      active
                        ? 'border-white bg-white/10 text-white'
                        : 'border-white/15 bg-black/40 text-white/65 hover:border-white/35'
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-sm"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unité température + intervalle */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-white/70">
                Unité thermique
              </span>
              <div className="flex gap-2">
                {(['C', 'F'] as TempUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUpdateSettings({ tempUnit: u })}
                    className={`flex-1 cursor-pointer rounded-lg border py-2 font-mono text-xs font-semibold transition-colors ${
                      settings.tempUnit === u
                        ? 'border-[#ff9900] bg-[#ff9900] text-black'
                        : 'border-white/15 bg-black/40 text-white/70 hover:border-white/35'
                    }`}
                  >
                    {u === 'C' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-white/70">
                Rafraîchissement
              </span>
              <select
                value={settings.pollIntervalMs}
                onChange={(e) => onUpdateSettings({ pollIntervalMs: Number(e.target.value) })}
                className="w-full cursor-pointer rounded-lg border border-white/15 bg-black/70 px-3 py-2 font-mono text-xs text-[#ffcc66] focus:border-[#66ccff] focus:outline-none"
              >
                <option value={800}>Rapide (0,8 s)</option>
                <option value={1200}>Normal (1,2 s)</option>
                <option value={2000}>Économe (2 s)</option>
                <option value={3000}>Tranquille (3 s)</option>
              </select>
            </div>
          </div>

          {/* Source des données matérielles */}
          <div className="space-y-3 rounded-xl border border-[#66ccff]/30 bg-[#0b1324]/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3
                  className="text-base font-bold tracking-[0.1em] uppercase text-[#66ccff]"
                  style={{ fontFamily: 'var(--font-lcars)' }}
                >
                  Source des mesures (CPU / Température / GPU / RAM)
                </h3>
                <p className="font-mono text-[11px] text-white/60">
                  Par sécurité, un navigateur ne lit pas directement les sondes de la carte mère.
                  Branchez un pont local pour obtenir vos vraies températures.
                </p>
              </div>
              <span
                className="font-mono text-[11px] font-semibold"
                style={{ color: bridgeConnected ? '#66ffbb' : '#ffcc66' }}
              >
                {bridgeConnected ? '● PONT CONNECTÉ' : 'SIMULATION ACTIVE'}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ dataSource: 'simulation' })}
                className={`flex-1 cursor-pointer rounded-lg border py-2 font-mono text-xs font-semibold transition-colors ${
                  settings.dataSource === 'simulation'
                    ? 'border-[#ffcc66] bg-[#ffcc66] text-black'
                    : 'border-white/15 bg-black/50 text-white/75 hover:border-white/35'
                }`}
              >
                Simulation animée
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ dataSource: 'bridge' })}
                className={`flex-1 cursor-pointer rounded-lg border py-2 font-mono text-xs font-semibold transition-colors ${
                  settings.dataSource === 'bridge'
                    ? 'border-[#66ccff] bg-[#66ccff] text-black'
                    : 'border-white/15 bg-black/50 text-white/75 hover:border-white/35'
                }`}
              >
                Pont PC Réel (Local)
              </button>
            </div>

            {settings.dataSource === 'bridge' && (
              <div className="space-y-3 pt-1">
                <label className="block space-y-1.5">
                  <span className="font-mono text-[11px] text-white/70">
                    URL JSON locale (LibreHardwareMonitor ou script Python)
                  </span>
                  <input
                    type="url"
                    value={settings.bridgeUrl}
                    onChange={(e) => onUpdateSettings({ bridgeUrl: e.target.value })}
                    placeholder="http://127.0.0.1:8085/data.json"
                    className="w-full rounded-lg border border-white/20 bg-black/75 px-3 py-2 font-mono text-xs text-[#66ccff] focus:border-[#66ccff] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ bridgeUrl: 'http://127.0.0.1:8085/data.json' })
                    }
                    className="cursor-pointer rounded-md border border-white/15 bg-black/60 px-2.5 py-1.5 font-mono text-[10px] text-white/75 hover:border-[#66ccff] hover:text-[#66ccff]"
                  >
                    LibreHardwareMonitor (:8085/data.json)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ bridgeUrl: 'http://127.0.0.1:8085/telemetry' })
                    }
                    className="cursor-pointer rounded-md border border-white/15 bg-black/60 px-2.5 py-1.5 font-mono text-[10px] text-white/75 hover:border-[#66ccff] hover:text-[#66ccff]"
                  >
                    Script Python (:8085/telemetry)
                  </button>
                </div>

                {bridgeError && (
                  <p className="rounded-lg border border-[#ff6666]/40 bg-[#ff4444]/10 px-3 py-2 font-mono text-[11px] text-[#ff9999]">
                    {bridgeError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <p className="font-mono text-[11px] text-white/65">
                    Pas de LibreHardwareMonitor ? Lancez notre petit script Python (psutil) :
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadScript}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#ff9900]/60 bg-[#ff9900]/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#ffcc66] transition-colors hover:bg-[#ff9900] hover:text-black"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Télécharger lcars_bridge.py
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-[#ff9900] px-5 py-2 font-mono text-xs font-bold uppercase tracking-[0.08em] text-black transition-colors hover:brightness-110"
          >
            Valider
          </button>
        </div>
      </div>
    </div>
  );
}
