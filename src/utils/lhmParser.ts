import type { TelemetryData } from '../types/telemetry';

interface LhmNode {
  Text?: string;
  Value?: string;
  Children?: LhmNode[];
}

function parseNumericValue(raw?: string): number | null {
  if (!raw) return null;
  // Supporte virgule ou point décimal ("64,5 °C", "3,85 GHz", "42.1 %")
  const match = raw.replace(/\s/g, '').replace(',', '.').match(/-?\d+(\.\d+)?/);
  if (!match) return null;
  const val = parseFloat(match[0]);
  return Number.isFinite(val) ? val : null;
}

function walkTree(
  node: LhmNode,
  path: string[],
  visitor: (node: LhmNode, pathStr: string) => void
) {
  const nextPath = node.Text ? [...path, node.Text] : path;
  const pathStr = nextPath.join(' / ').toLowerCase();
  visitor(node, pathStr);
  if (Array.isArray(node.Children)) {
    for (const child of node.Children) {
      walkTree(child, nextPath, visitor);
    }
  }
}

/**
 * Parse soit un JSON plat personnalisé (ex: script Python psutil),
 * soit l'arborescence native de LibreHardwareMonitor / OpenHardwareMonitor (/data.json).
 */
export function parseBridgePayload(
  payload: unknown,
  prev: TelemetryData
): Partial<TelemetryData> | null {
  if (!payload || typeof payload !== 'object') return null;

  const obj = payload as Record<string, unknown>;

  // Format 1 : JSON plat (ex: script lcars_bridge.py)
  if (
    typeof obj.cpuLoad === 'number' ||
    typeof obj.cpuTemp === 'number' ||
    typeof obj.gpuLoad === 'number' ||
    typeof obj.ramPct === 'number'
  ) {
    const num = (k: string, fallback: number) =>
      typeof obj[k] === 'number' && Number.isFinite(obj[k] as number)
        ? (obj[k] as number)
        : fallback;

    const ramUsedGb = num('ramUsedGb', prev.ramUsedGb);
    const ramTotalGb = Math.max(1, num('ramTotalGb', prev.ramTotalGb));
    const ramPct =
      typeof obj.ramPct === 'number'
        ? obj.ramPct
        : Math.min(100, (ramUsedGb / ramTotalGb) * 100);

    const coreLoads = Array.isArray(obj.coreLoads)
      ? obj.coreLoads.filter((v): v is number => typeof v === 'number')
      : prev.coreLoads;

    const cpuTemp = num('cpuTemp', prev.cpuTemp);
    const gpuTemp = num('gpuTemp', prev.gpuTemp);

    return {
      cpuLoad: Math.max(0, Math.min(100, num('cpuLoad', prev.cpuLoad))),
      cpuTemp,
      cpuTempPeak: Math.max(prev.cpuTempPeak, cpuTemp),
      cpuClockGhz: num('cpuClockGhz', prev.cpuClockGhz),
      cpuPowerW: num('cpuPowerW', prev.cpuPowerW),
      cpuVoltage: num('cpuVoltage', prev.cpuVoltage),
      coreLoads: coreLoads.length ? coreLoads : prev.coreLoads,
      gpuLoad: Math.max(0, Math.min(100, num('gpuLoad', prev.gpuLoad))),
      gpuTemp,
      gpuTempPeak: Math.max(prev.gpuTempPeak, gpuTemp),
      gpuClockMhz: num('gpuClockMhz', prev.gpuClockMhz),
      vramUsedGb: num('vramUsedGb', prev.vramUsedGb),
      vramTotalGb: Math.max(1, num('vramTotalGb', prev.vramTotalGb)),
      gpuPowerW: num('gpuPowerW', prev.gpuPowerW),
      ramUsedGb,
      ramTotalGb,
      ramPct: Math.max(0, Math.min(100, ramPct)),
      fanCpuRpm: num('fanCpuRpm', prev.fanCpuRpm),
      fanCaseRpm: num('fanCaseRpm', prev.fanCaseRpm),
      fanGpuRpm: num('fanGpuRpm', prev.fanGpuRpm),
      moboTemp: num('moboTemp', prev.moboTemp),
      nvmeTemp: num('nvmeTemp', prev.nvmeTemp),
      diskReadMbps: num('diskReadMbps', prev.diskReadMbps),
      diskWriteMbps: num('diskWriteMbps', prev.diskWriteMbps),
      diskUsedPct: num('diskUsedPct', prev.diskUsedPct),
      netDownMbps: num('netDownMbps', prev.netDownMbps),
      netUpMbps: num('netUpMbps', prev.netUpMbps),
      pingMs: num('pingMs', prev.pingMs),
      sourceLabel: 'CAPTEURS RÉELS (PONT LOCAL)',
      bridgeConnected: true,
    };
  }

  // Format 2 : Arborescence LibreHardwareMonitor / OpenHardwareMonitor (/data.json)
  if (Array.isArray(obj.Children)) {
    const patch: Partial<TelemetryData> = {
      sourceLabel: 'LIBREHARDWAREMONITOR (RÉEL)',
      bridgeConnected: true,
    };
    const coreLoads: number[] = [];
    let ramUsedFound: number | null = null;
    let ramAvailFound: number | null = null;
    let foundAny = false;

    walkTree(obj as LhmNode, [], (node, pathStr) => {
      if (!node.Value || node.Value === 'Value') return;
      const val = parseNumericValue(node.Value);
      if (val === null) return;
      const label = (node.Text || '').toLowerCase();

      // CPU Load
      if (pathStr.includes('load') && label === 'cpu total') {
        patch.cpuLoad = Math.max(0, Math.min(100, val));
        foundAny = true;
      } else if (pathStr.includes('load') && /cpu core #\d+/.test(label)) {
        coreLoads.push(Math.max(0, Math.min(100, val)));
      }

      // CPU Temp
      if (
        pathStr.includes('temperatures') &&
        (label.includes('cpu package') ||
          label.includes('core (tctl/tdie)') ||
          label.includes('tctl') ||
          label === 'cpu' ||
          label.includes('core max'))
      ) {
        patch.cpuTemp = val;
        patch.cpuTempPeak = Math.max(prev.cpuTempPeak, val);
        foundAny = true;
      }

      // CPU Clock (MHz -> GHz)
      if (pathStr.includes('clocks') && pathStr.includes('cpu') && label.includes('core #1')) {
        patch.cpuClockGhz = Number((val > 50 ? val / 1000 : val).toFixed(2));
      }

      // CPU Power
      if (pathStr.includes('powers') && label.includes('cpu package')) {
        patch.cpuPowerW = Math.round(val);
      }

      // GPU Load / Temp / Clock / Power
      if (pathStr.includes('gpu') || pathStr.includes('nvidia') || pathStr.includes('radeon')) {
        if (pathStr.includes('load') && label === 'gpu core') {
          patch.gpuLoad = Math.max(0, Math.min(100, val));
          foundAny = true;
        }
        if (pathStr.includes('temperatures') && label === 'gpu core') {
          patch.gpuTemp = val;
          patch.gpuTempPeak = Math.max(prev.gpuTempPeak, val);
          foundAny = true;
        }
        if (pathStr.includes('clocks') && label === 'gpu core') {
          patch.gpuClockMhz = Math.round(val);
        }
        if (pathStr.includes('powers') && (label.includes('gpu package') || label.includes('gpu power'))) {
          patch.gpuPowerW = Math.round(val);
        }
        if (pathStr.includes('fans') && val >= 0) {
          patch.fanGpuRpm = Math.round(val);
        }
        if (label.includes('gpu memory used')) {
          patch.vramUsedGb = Number((val > 100 ? val / 1024 : val).toFixed(1));
        }
        if (label.includes('gpu memory total')) {
          patch.vramTotalGb = Number((val > 100 ? val / 1024 : val).toFixed(1));
        }
      }

      // RAM
      if (pathStr.includes('memory') && !pathStr.includes('gpu')) {
        if (pathStr.includes('load') && label === 'memory') {
          patch.ramPct = Math.max(0, Math.min(100, val));
          foundAny = true;
        }
        if (label === 'memory used') {
          ramUsedFound = val;
        }
        if (label === 'memory available') {
          ramAvailFound = val;
        }
      }

      // Fans (CPU / Case)
      if (pathStr.includes('fans') && !pathStr.includes('gpu') && val > 50) {
        if (label.includes('fan #1') || label.includes('cpu')) {
          patch.fanCpuRpm = Math.round(val);
        } else if (label.includes('fan #2') || label.includes('case') || label.includes('chassis')) {
          patch.fanCaseRpm = Math.round(val);
        }
      }

      // NVMe / SSD temp
      if (pathStr.includes('temperatures') && (pathStr.includes('nvme') || pathStr.includes('ssd'))) {
        patch.nvmeTemp = val;
      }

      // Network
      if (pathStr.includes('throughput')) {
        if (label.includes('download')) {
          patch.netDownMbps = Number(((val * 8) / 1000).toFixed(1));
        }
        if (label.includes('upload')) {
          patch.netUpMbps = Number(((val * 8) / 1000).toFixed(1));
        }
      }
    });

    if (coreLoads.length > 0) patch.coreLoads = coreLoads;
    if (ramUsedFound !== null && ramAvailFound !== null) {
      patch.ramUsedGb = Number((ramUsedFound as number).toFixed(1));
      patch.ramTotalGb = Number(((ramUsedFound as number) + (ramAvailFound as number)).toFixed(1));
    }

    return foundAny ? patch : null;
  }

  return null;
}

/**
 * Génère un petit script Python autonome (psutil) prêt à télécharger
 * pour envoyer les vraies métriques CPU/RAM/Disque/Réseau/Temp vers l'écran LCARS.
 */
export function generatePythonBridgeScript(): string {
  return `#!/usr/bin/env python3
"""
LCARS PC Monitor — Pont Capteurs Local
Installation : pip install psutil
Lancement    : python lcars_bridge.py
URL à saisir : http://127.0.0.1:8085/telemetry
"""
import json
import time
from http.server import HTTPServer, BaseHTTPRequestHandler
import psutil

PORT = 8085
last_net = psutil.net_io_counters()
last_disk = psutil.disk_io_counters()
last_ts = time.time()

def read_cpu_temp():
    try:
        temps = psutil.sensors_temperatures()
        for key in ("coretemp", "k10temp", "zenpower", "cpu_thermal"):
            if key in temps and temps[key]:
                return round(max(t.current for t in temps[key]), 1)
    except Exception:
        pass
    return None

def collect():
    global last_net, last_disk, last_ts
    now = time.time()
    dt = max(0.1, now - last_ts)

    net = psutil.net_io_counters()
    disk = psutil.disk_io_counters()

    down_mbps = ((net.bytes_recv - last_net.bytes_recv) * 8) / (dt * 1_000_000)
    up_mbps = ((net.bytes_sent - last_net.bytes_sent) * 8) / (dt * 1_000_000)
    read_mbs = (disk.read_bytes - last_disk.read_bytes) / (dt * 1_048_576) if disk and last_disk else 0
    write_mbs = (disk.write_bytes - last_disk.write_bytes) / (dt * 1_048_576) if disk and last_disk else 0

    last_net, last_disk, last_ts = net, disk, now

    vm = psutil.virtual_memory()
    freq = psutil.cpu_freq()
    cores = psutil.cpu_percent(percpu=True)
    cpu_load = round(sum(cores) / len(cores), 1) if cores else psutil.cpu_percent()
    temp = read_cpu_temp()

    payload = {
        "cpuLoad": cpu_load,
        "coreLoads": [round(c, 1) for c in cores],
        "cpuClockGhz": round((freq.current / 1000.0), 2) if freq else 0,
        "ramUsedGb": round(vm.used / (1024 ** 3), 1),
        "ramTotalGb": round(vm.total / (1024 ** 3), 1),
        "ramPct": round(vm.percent, 1),
        "netDownMbps": round(max(0, down_mbps), 1),
        "netUpMbps": round(max(0, up_mbps), 1),
        "diskReadMbps": round(max(0, read_mbs), 1),
        "diskWriteMbps": round(max(0, write_mbs), 1),
        "diskUsedPct": round(psutil.disk_usage("/").percent, 1),
    }
    if temp is not None:
        payload["cpuTemp"] = temp
    return payload

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/telemetry"):
            data = json.dumps(collect()).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(data)
        else:
            self.send_response(404)
            self.end_headers()

    def log_message(self, format, *args):
        return

if __name__ == "__main__":
    print(f"LCARS Bridge actif sur http://127.0.0.1:{PORT}/telemetry")
    HTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
`;
}
