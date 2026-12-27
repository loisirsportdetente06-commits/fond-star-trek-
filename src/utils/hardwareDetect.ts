import type { HardwareSpecs } from '../types/telemetry';

interface NavigatorWithExtras extends Navigator {
  deviceMemory?: number;
  connection?: {
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
    type?: string;
  };
  getBattery?: () => Promise<{
    level: number;
    charging: boolean;
  }>;
  userAgentData?: {
    platform?: string;
    architecture?: string;
  };
}

function parseOS(ua: string, platformHint?: string): string {
  if (platformHint) {
    if (platformHint.toLowerCase().includes('win')) return 'Windows';
    if (platformHint.toLowerCase().includes('mac')) return 'macOS';
    if (platformHint.toLowerCase().includes('linux')) return 'Linux';
  }
  if (/Windows NT 10\.0/i.test(ua)) return 'Windows 10 / 11';
  if (/Windows NT 6\.3/i.test(ua)) return 'Windows 8.1';
  if (/Mac OS X/i.test(ua)) return 'macOS';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPad/i.test(ua)) return 'iOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Système inconnu';
}

function parseBrowser(ua: string): string {
  if (/Edg\//i.test(ua)) return 'Microsoft Edge';
  if (/OPR\//i.test(ua)) return 'Opera';
  if (/Firefox\//i.test(ua)) return 'Mozilla Firefox';
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Google Chrome / Chromium';
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Apple Safari';
  return 'Navigateur Web';
}

function detectWebGLGpu(): { renderer: string; vendor: string } {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      return { renderer: 'Non exposé par le navigateur', vendor: '—' };
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || 'Inconnu');
      const vendor = String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || 'Inconnu');
      // Nettoyer la chaîne ANGLE verbose pour un affichage propre
      const cleanRenderer = renderer
        .replace(/^ANGLE \((?:[^,]+,\s*)?/, '')
        .replace(/Direct3D.*$/i, '')
        .replace(/OpenGL.*$/i, '')
        .replace(/\)$/, '')
        .trim();
      return { renderer: cleanRenderer || renderer, vendor };
    }

    return {
      renderer: String(gl.getParameter(gl.RENDERER) || 'WebGL Standard'),
      vendor: String(gl.getParameter(gl.VENDOR) || '—'),
    };
  } catch {
    return { renderer: 'Accès WebGL restreint', vendor: '—' };
  }
}

export function detectHardwareSpecs(): HardwareSpecs {
  const nav = navigator as NavigatorWithExtras;
  const ua = nav.userAgent || '';
  const gpu = detectWebGLGpu();
  const conn = nav.connection;

  let arch = 'x86_64 / ARM';
  if (/arm64|aarch64/i.test(ua)) arch = 'ARM64';
  else if (/WOW64|Win64|x64|x86_64|amd64/i.test(ua)) arch = 'x86_64 (64-bit)';
  else if (nav.userAgentData?.architecture) arch = nav.userAgentData.architecture;

  const logicalCores = Math.max(1, nav.hardwareConcurrency || 8);

  return {
    osName: parseOS(ua, nav.userAgentData?.platform),
    browserName: parseBrowser(ua),
    architecture: arch,
    logicalCores,
    deviceMemoryHintGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    gpuRenderer: gpu.renderer,
    gpuVendor: gpu.vendor,
    screenResolution: `${window.screen.width} × ${window.screen.height}`,
    viewportSize: `${window.innerWidth} × ${window.innerHeight}`,
    pixelRatio: Number((window.devicePixelRatio || 1).toFixed(2)),
    colorDepth: window.screen.colorDepth || 24,
    connectionType: conn?.type || conn?.effectiveType?.toUpperCase() || 'Non exposé',
    downlinkHintMbps: typeof conn?.downlink === 'number' ? conn.downlink : null,
    rttHintMs: typeof conn?.rtt === 'number' ? conn.rtt : null,
    language: nav.language || 'fr-FR',
    online: nav.onLine,
    batteryLevelPct: null,
    batteryCharging: null,
  };
}

export async function readBatteryInfo(): Promise<{ level: number; charging: boolean } | null> {
  const nav = navigator as NavigatorWithExtras;
  if (typeof nav.getBattery !== 'function') return null;
  try {
    const bat = await nav.getBattery();
    return {
      level: Math.round(bat.level * 100),
      charging: bat.charging,
    };
  } catch {
    return null;
  }
}
