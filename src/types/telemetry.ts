export type LcarsTheme = 'tng' | 'nemesis' | 'voyager' | 'redalert';

export type ViewId =
  | 'overview'
  | 'cpu'
  | 'memory'
  | 'thermal'
  | 'system'
  | 'wallpaper';

export type TempUnit = 'C' | 'F';

export type DataSourceMode = 'simulation' | 'bridge';

export interface HistoryPoint {
  t: number;
  cpuLoad: number;
  cpuTemp: number;
  gpuLoad: number;
  gpuTemp: number;
  ramPct: number;
  netDown: number;
  netUp: number;
  diskRead: number;
  diskWrite: number;
}

export interface TelemetryData {
  // CPU
  cpuLoad: number; // %
  cpuTemp: number; // °C
  cpuTempPeak: number; // °C
  cpuClockGhz: number; // GHz
  cpuPowerW: number; // W
  cpuVoltage: number; // V
  coreLoads: number[]; // % par cœur logique

  // GPU
  gpuLoad: number; // %
  gpuTemp: number; // °C
  gpuTempPeak: number; // °C
  gpuClockMhz: number; // MHz
  vramUsedGb: number; // Go
  vramTotalGb: number; // Go
  gpuPowerW: number; // W

  // RAM
  ramUsedGb: number; // Go
  ramTotalGb: number; // Go
  ramCachedGb: number; // Go
  ramPct: number; // %
  swapUsedGb: number; // Go
  swapTotalGb: number; // Go

  // Thermique & Ventilation
  moboTemp: number; // °C
  nvmeTemp: number; // °C
  fanCpuRpm: number; // RPM
  fanCaseRpm: number; // RPM
  fanGpuRpm: number; // RPM

  // Disque & Réseau
  diskReadMbps: number; // Mo/s
  diskWriteMbps: number; // Mo/s
  diskUsedPct: number; // %
  netDownMbps: number; // Mb/s
  netUpMbps: number; // Mb/s
  pingMs: number; // ms

  // État système
  uptimeSec: number;
  fps: number;
  frameTimeMs: number;
  sourceLabel: string;
  bridgeConnected: boolean;
  lastUpdated: number;
}

export interface HardwareSpecs {
  osName: string;
  browserName: string;
  architecture: string;
  logicalCores: number;
  deviceMemoryHintGb: number | null;
  gpuRenderer: string;
  gpuVendor: string;
  screenResolution: string;
  viewportSize: string;
  pixelRatio: number;
  colorDepth: number;
  connectionType: string;
  downlinkHintMbps: number | null;
  rttHintMs: number | null;
  language: string;
  online: boolean;
  batteryLevelPct: number | null;
  batteryCharging: boolean | null;
}

export interface AppSettings {
  theme: LcarsTheme;
  tempUnit: TempUnit;
  stationName: string;
  stationCode: string;
  dataSource: DataSourceMode;
  bridgeUrl: string;
  pollIntervalMs: number;
}
