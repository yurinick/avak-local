// Fixed-length, bounded RMS history. Silence stays flat; no synthetic motion.
export const METER_BARS = 32;
export const METER_INTERVAL_MS = 60;

export function rmsToBar(rms) {
  const valid = Number.isFinite(rms) ? Math.max(0, rms) : 0;
  if (valid <= 0.003) return 0;
  const db = 20 * Math.log10(valid);
  return Math.min(1, Math.max(0, (db + 50) / 42));
}

export class WaveHistory {
  constructor(count = METER_BARS) {
    this.values = Array(count).fill(0);
    this.peak = 0;
  }
  offer(rms) { this.peak = Math.max(this.peak, rmsToBar(rms)); }
  advance() {
    this.values.shift();
    this.values.push(this.peak);
    this.peak = 0;
    return this.values;
  }
  reset() { this.values.fill(0); this.peak = 0; }
}
