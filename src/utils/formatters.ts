import type { TempUnit } from '../types/telemetry';

export function formatTemp(celsius: number, unit: TempUnit, decimals = 0): number {
  const val = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function tempUnitLabel(unit: TempUnit): string {
  return unit === 'F' ? '°F' : '°C';
}

export function formatUptime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function computeStardate(date: Date): string {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86400000);
  const base = 41000 + (date.getFullYear() - 1987) * 1000;
  const frac = (dayOfYear / 365) * 1000;
  return (base + frac).toFixed(1);
}

export function formatClock(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatFrenchDate(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
