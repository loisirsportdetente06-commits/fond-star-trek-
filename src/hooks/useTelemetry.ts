import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppSettings,
  HardwareSpecs,
  HistoryPoint,
  TelemetryData,
} from '../types/telemetry';
import { detectHardwareSpecs, readBatteryInfo } from '../utils/hardwareDetect';
import { parseBridgePayload } from '../utils/lhmParser';

const HISTORY_LENGTH = 36;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createInitialTelemetry(coreCount: number, ramHintGb: number | null): TelemetryData {
  const ramTotal = ramHintGb && ramHintGb >= 4 ? Math.max(16, ramHintGb * 2) : 32;
  const ramUsed = Number((ramTotal * 0.42).toFixed(1));
  return {
    cpuLoad: 24,
    cpuTemp: 46,
    cpuTempPeak: 51,
    cpuClockGhz: 3.85,
    cpuPowerW: 48,
    cpuVoltage: 1.18,
    coreLoads: Array.from({ length: Math.min(coreCount, 16) }, (_, i) =>
      Math.round(18 + ((i * 7) % 24))
    ),
    gpuLoad: 19,
    gpuTemp: 41,
    gpuTempPeak: 45,
    gpuClockMhz: 1420,
    vramUsedGb: 2.6,
    vramTotalGb: 12,
    gpuPowerW: 44,
    ramUsedGb: ramUsed,
    ramTotalGb: ramTotal,
    ramCachedGb: Number((ramTotal * 0.14).toFixed(1)),
    ramPct: Math.round((ramUsed / ramTotal) * 100),
    swapUsedGb: 0.4,
    swapTotalGb: 8,
    moboTemp: 34,
    nvmeTemp: 39,
    fanCpuRpm: 1120,
    fanCaseRpm: 840,
    fanGpuRpm: 920,
    diskReadMbps: 42,
    diskWriteMbps: 18,
    diskUsedPct: 58,
    netDownMbps: 24.6,
    netUpMbps: 4.8,
    pingMs: 14,
    uptimeSec: 0,
    fps: 60,
    frameTimeMs: 16.6,
    sourceLabel: 'SIMULATION',
    bridgeConnected: false,
    lastUpdated: Date.now(),
  };
}

function createInitialHistory(base: TelemetryData): HistoryPoint[] {
  const now = Date.now();
  return Array.from({ length: HISTORY_LENGTH }, (_, i) => {
    const wave = Math.sin(i * 0.45) * 4 + Math.cos(i * 0.2) * 3;
    return {
      t: now - (HISTORY_LENGTH - i) * 1000,
      cpuLoad: clamp(Math.round(base.cpuLoad + wave), 5, 99),
      cpuTemp: clamp(Math.round(base.cpuTemp + wave * 0.4), 32, 95),
      gpuLoad: clamp(Math.round(base.gpuLoad + wave * 0.9), 4, 99),
      gpuTemp: clamp(Math.round(base.gpuTemp + wave * 0.35), 30, 92),
      ramPct: clamp(Math.round(base.ramPct + wave * 0.15), 20, 96),
      netDown: clamp(Number((base.netDownMbps + wave * 1.4).toFixed(1)), 0.2, 1000),
      netUp: clamp(Number((base.netUpMbps + wave * 0.4).toFixed(1)), 0.1, 500),
      diskRead: clamp(Math.round(base.diskReadMbps + Math.abs(wave) * 4), 2, 1500),
      diskWrite: clamp(Math.round(base.diskWriteMbps + Math.abs(wave) * 2), 1, 900),
    };
  });
}

export function useTelemetry(settings: AppSettings, warpActive: boolean) {
  const [specs, setSpecs] = useState<HardwareSpecs>(() => detectHardwareSpecs());
  const [telemetry, setTelemetry] = useState<TelemetryData>(() => {
    const initialSpecs = detectHardwareSpecs();
    return createInitialTelemetry(initialSpecs.logicalCores, initialSpecs.deviceMemoryHintGb);
  });
  const [history, setHistory] = useState<HistoryPoint[]>(() =>
    createInitialHistory(telemetry)
  );
  const [bridgeError, setBridgeError] = useState<string | null>(null);

  const warpRef = useRef(warpActive);
  const fpsRef = useRef({ fps: 60, frameTimeMs: 16.6 });
  const startTsRef = useRef(Date.now());
  const latestTelemetryRef = useRef(telemetry);

  useEffect(() => {
    warpRef.current = warpActive;
  }, [warpActive]);

  useEffect(() => {
    latestTelemetryRef.current = telemetry;
  }, [telemetry]);

  const handleFpsSample = useCallback((fps: number, frameTimeMs: number) => {
    fpsRef.current = { fps, frameTimeMs };
  }, []);

  // Détection batterie + redimensionnement écran
  useEffect(() => {
    const updateViewport = () => {
      setSpecs((prev) => ({
        ...prev,
        screenResolution: `${window.screen.width} × ${window.screen.height}`,
        viewportSize: `${window.innerWidth} × ${window.innerHeight}`,
        online: navigator.onLine,
      }));
    };

    const loadBattery = async () => {
      const bat = await readBatteryInfo();
      if (bat) {
        setSpecs((prev) => ({
          ...prev,
          batteryLevelPct: bat.level,
          batteryCharging: bat.charging,
        }));
      }
    };

    loadBattery();
    const batTimer = window.setInterval(loadBattery, 15000);
    window.addEventListener('resize', updateViewport);
    window.addEventListener('online', updateViewport);
    window.addEventListener('offline', updateViewport);

    return () => {
      window.clearInterval(batTimer);
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('online', updateViewport);
      window.removeEventListener('offline', updateViewport);
    };
  }, []);

  // Boucle de simulation fluide (mode démo / fallback si pont déconnecté)
  const stepSimulation = useCallback((prev: TelemetryData): TelemetryData => {
    const isWarp = warpRef.current;
    const targetCpu = isWarp ? 84 + Math.random() * 11 : 19 + Math.random() * 18;
    const targetGpu = isWarp ? 88 + Math.random() * 9 : 14 + Math.random() * 18;
    const cpuLoad = Math.round(prev.cpuLoad + (targetCpu - prev.cpuLoad) * 0.28);
    const gpuLoad = Math.round(prev.gpuLoad + (targetGpu - prev.gpuLoad) * 0.26);

    // Inertie thermique réaliste
    const targetCpuTemp = 34 + cpuLoad * 0.54 + (isWarp ? 5 : 0);
    const cpuTemp = Number((prev.cpuTemp + (targetCpuTemp - prev.cpuTemp) * 0.16).toFixed(1));

    const targetGpuTemp = 31 + gpuLoad * 0.52 + (isWarp ? 4 : 0);
    const gpuTemp = Number((prev.gpuTemp + (targetGpuTemp - prev.gpuTemp) * 0.15).toFixed(1));

    const cpuClockGhz = Number(
      clamp((isWarp ? 4.85 : 3.25) + (cpuLoad / 100) * 1.15 + (Math.random() - 0.5) * 0.16, 1.8, 5.6).toFixed(2)
    );
    const cpuPowerW = Math.round(clamp(22 + cpuLoad * 1.28, 18, 165));
    const cpuVoltage = Number(clamp(0.95 + (cpuClockGhz - 2.2) * 0.13, 0.85, 1.42).toFixed(2));

    const coreLoads = prev.coreLoads.map((val, idx) => {
      const bias = ((idx % 4) - 1.5) * 4.5;
      const target = clamp(cpuLoad + bias + (Math.random() - 0.5) * 18, 3, 100);
      return Math.round(val + (target - val) * 0.35);
    });

    const gpuClockMhz = Math.round(clamp(920 + gpuLoad * 17.5 + (Math.random() - 0.5) * 40, 400, 2780));
    const gpuPowerW = Math.round(clamp(28 + gpuLoad * 2.25, 22, 290));
    const vramUsedGb = Number(clamp(prev.vramUsedGb + ((isWarp ? 8.4 : 2.8) - prev.vramUsedGb) * 0.12, 1.4, prev.vramTotalGb - 0.4).toFixed(1));

    const ramTargetPct = isWarp ? 69 + Math.random() * 6 : 41 + Math.random() * 5;
    const ramPct = Math.round(prev.ramPct + (ramTargetPct - prev.ramPct) * 0.1);
    const ramUsedGb = Number(((prev.ramTotalGb * ramPct) / 100).toFixed(1));
    const ramCachedGb = Number((prev.ramTotalGb * (0.12 + (isWarp ? 0.04 : 0))).toFixed(1));

    const moboTemp = Number((30 + (cpuTemp - 35) * 0.22).toFixed(1));
    const nvmeTemp = Number((35 + (isWarp ? 12 : 4) + Math.random() * 1.5).toFixed(1));

    const fanCpuRpm = Math.round(clamp(680 + (cpuTemp - 30) * 32, 550, 2600));
    const fanCaseRpm = Math.round(clamp(540 + (moboTemp - 26) * 28, 450, 1800));
    const fanGpuRpm = Math.round(clamp(gpuTemp < 42 ? 0 : 720 + (gpuTemp - 38) * 38, 0, 2800));

    const diskReadMbps = Math.round(
      clamp((isWarp ? 260 : 28) + Math.random() * (isWarp ? 420 : 65), 1, 2200)
    );
    const diskWriteMbps = Math.round(
      clamp((isWarp ? 140 : 14) + Math.random() * (isWarp ? 210 : 38), 1, 1400)
    );

    const netDownMbps = Number(
      clamp((isWarp ? 185 : 18) + Math.random() * (isWarp ? 140 : 35), 0.4, 980).toFixed(1)
    );
    const netUpMbps = Number(
      clamp((isWarp ? 36 : 4) + Math.random() * (isWarp ? 28 : 11), 0.2, 480).toFixed(1)
    );
    const pingMs = Math.round(clamp((isWarp ? 19 : 13) + (Math.random() - 0.5) * 6, 6, 95));

    return {
      ...prev,
      cpuLoad,
      cpuTemp,
      cpuTempPeak: Math.max(prev.cpuTempPeak, cpuTemp),
      cpuClockGhz,
      cpuPowerW,
      cpuVoltage,
      coreLoads,
      gpuLoad,
      gpuTemp,
      gpuTempPeak: Math.max(prev.gpuTempPeak, gpuTemp),
      gpuClockMhz,
      vramUsedGb,
      gpuPowerW,
      ramUsedGb,
      ramCachedGb,
      ramPct,
      moboTemp,
      nvmeTemp,
      fanCpuRpm,
      fanCaseRpm,
      fanGpuRpm,
      diskReadMbps,
      diskWriteMbps,
      netDownMbps,
      netUpMbps,
      pingMs,
      uptimeSec: Math.floor((Date.now() - startTsRef.current) / 1000),
      fps: fpsRef.current.fps,
      frameTimeMs: fpsRef.current.frameTimeMs,
      sourceLabel: 'SIMULATION',
      bridgeConnected: false,
      lastUpdated: Date.now(),
    };
  }, []);

  // Boucle de rafraîchissement (Simulation OU Pont capteurs local)
  useEffect(() => {
    let cancelled = false;
    const interval = Math.max(500, settings.pollIntervalMs || 1200);

    const pushHistory = (next: TelemetryData) => {
      setHistory((prevHist) => [
        ...prevHist.slice(-(HISTORY_LENGTH - 1)),
        {
          t: next.lastUpdated,
          cpuLoad: next.cpuLoad,
          cpuTemp: next.cpuTemp,
          gpuLoad: next.gpuLoad,
          gpuTemp: next.gpuTemp,
          ramPct: next.ramPct,
          netDown: next.netDownMbps,
          netUp: next.netUpMbps,
          diskRead: next.diskReadMbps,
          diskWrite: next.diskWriteMbps,
        },
      ]);
    };

    const tick = async () => {
      if (settings.dataSource === 'bridge' && settings.bridgeUrl.trim()) {
        try {
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 1800);
          const res = await fetch(settings.bridgeUrl.trim(), {
            signal: controller.signal,
            cache: 'no-store',
          });
          window.clearTimeout(timeoutId);

          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }

          const json = await res.json();
          const patch = parseBridgePayload(json, latestTelemetryRef.current);
          if (!patch) {
            throw new Error('Format JSON non reconnu');
          }

          if (!cancelled) {
            setBridgeError(null);
            setTelemetry((prev) => {
              const next: TelemetryData = {
                ...prev,
                ...patch,
                uptimeSec: Math.floor((Date.now() - startTsRef.current) / 1000),
                fps: fpsRef.current.fps,
                frameTimeMs: fpsRef.current.frameTimeMs,
                lastUpdated: Date.now(),
              };
              pushHistory(next);
              return next;
            });
          }
          return;
        } catch (err) {
          if (!cancelled) {
            const msg = err instanceof Error ? err.message : 'Connexion refusée';
            setBridgeError(
              `Pont local inaccessible (${msg}). Bascule en simulation.`
            );
            setTelemetry((prev) => {
              const next = stepSimulation(prev);
              pushHistory(next);
              return next;
            });
          }
          return;
        }
      }

      if (!cancelled) {
        setBridgeError(null);
        setTelemetry((prev) => {
          const next = stepSimulation(prev);
          pushHistory(next);
          return next;
        });
      }
    };

    const id = window.setInterval(tick, interval);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [settings.dataSource, settings.bridgeUrl, settings.pollIntervalMs, stepSimulation]);

  const resetPeaks = useCallback(() => {
    setTelemetry((prev) => ({
      ...prev,
      cpuTempPeak: prev.cpuTemp,
      gpuTempPeak: prev.gpuTemp,
    }));
  }, []);

  return {
    telemetry,
    history,
    specs,
    bridgeError,
    handleFpsSample,
    resetPeaks,
  };
}
