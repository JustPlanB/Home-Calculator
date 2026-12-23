// موسیقی پس‌زمینهٔ اصیل (سنتز محلی، بدون سرویس و بدون کپی از قطعهٔ موجود).
// حال‌وهوا: ارگِ پادِ آرام، باس عمیق، آرپژ هشتایی که کم‌کم وارد می‌شود و تا بخش D اوج می‌گیرد، در E آرام می‌شود.
// قطعی (بدون Math.random)؛ خروجی خشک: cache/audio/music-dry.wav (استریو).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { SR, writeWav } from './wav.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const DUR = +(process.env.HK_MUSIC_DUR || 150);
const K = DUR / 78.6; // منحنی‌ها برای فیلم ۷۸٫۶ ثانیه‌ای: اوج در تایم‌لپس (۲۲٫۶–۳۲٫۶) و فرود بعدش
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// پیشرفت آکوردی (Dm – Bbmaj7 – F – Csus/add9)، هر آکورد ۷٫۵ث
const CH = [
  { root: 38, notes: [50, 57, 60, 64, 65] },       // Dm(add11)
  { root: 34, notes: [46, 57, 60, 62, 65] },       // Bbmaj7/…
  { root: 29, notes: [48, 57, 60, 65, 69] },       // F
  { root: 36, notes: [48, 55, 60, 62, 67] },       // Csus2/add9
];
const CHORD_LEN = 7.5;
// منحنی‌های شدت (زمان→مقدار)، درون‌یابی خطی هموار
const curve = (pts) => (t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [t0, v0] = pts[i - 1], [t1, v1] = pts[i]; const x = (t - t0) / (t1 - t0); return v0 + (v1 - v0) * x * x * (3 - 2 * x); } return pts.at(-1)[1]; };
const PAD = curve([[0, 0.0], [3, 0.35], [12, 0.45], [20, 0.65], [25, 0.95], [32, 1.0], [38, 0.55], [50, 0.45], [66, 0.55], [72, 0.5], [78.6, 0.1]].map(([a, b]) => [a * K, b]));
const ARP = curve([[0, 0], [10, 0], [16, 0.3], [22, 0.8], [26, 1.0], [32, 0.9], [37, 0.3], [45, 0.15], [60, 0.2], [66, 0.3], [72, 0.15], [78.6, 0]].map(([a, b]) => [a * K, b]));
const BASS = curve([[0, 0.0], [3, 0.5], [14, 0.6], [22, 1.0], [33, 1.0], [38, 0.5], [70, 0.5], [78.6, 0.2]].map(([a, b]) => [a * K, b]));

export function synth() {
  const n = Math.round(DUR * SR), L = new Float32Array(n), R = new Float32Array(n);
  const H = [1, 0.55, 0.34, 0.22, 0.12]; // هارمونیک‌های ارگ
  // پاد ارگ: هر نُت یک پوشش با آتک ۱٫۶ث و ریلیز ۲٫۲ث، هم‌پوشانی آکوردها
  const nChords = Math.ceil(DUR / CHORD_LEN);
  for (let k = 0; k < nChords; k++) {
    const c = CH[k % CH.length], t0 = k * CHORD_LEN - 1.2, t1 = (k + 1) * CHORD_LEN + 1.2, a = 1.6, r = 2.2;
    const i0 = Math.max(0, Math.floor(t0 * SR)), i1 = Math.min(n, Math.floor((t1 + r) * SR));
    for (const [ni, m] of c.notes.entries()) {
      const amp = 0.05 / (1 + ni * 0.25);
      for (const [dc, pan] of [[-4, 0.62], [0, 0.5], [4, 0.38]]) {
        const f = mtof(m) * Math.pow(2, dc / 1200), w = 2 * Math.PI * f / SR; let ph = 0;
        for (let i = i0; i < i1; i++, ph += w) {
          const t = i / SR; const env = Math.min(1, Math.max(0, (t - t0) / a)) * Math.min(1, Math.max(0, (t1 + r - t) / r));
          if (env <= 0) continue; let s = 0; for (let h = 0; h < H.length; h++) s += H[h] * Math.sin(ph * (h + 1));
          const v = s * amp * env * PAD(t); L[i] += v * (1 - pan) * 1.3; R[i] += v * pan * 1.3;
        }
      }
    }
    // باس عمیق (ریشهٔ آکورد، دو اکتاو پایین)، سینوسی خالص
    const f = mtof(c.root - 12), w = 2 * Math.PI * f / SR; let ph = 0;
    for (let i = i0; i < i1; i++, ph += w) { const t = i / SR; const env = Math.min(1, Math.max(0, (t - t0) / 2)) * Math.min(1, Math.max(0, (t1 + r - t) / r)); const v = Math.sin(ph) * 0.16 * env * BASS(t); L[i] += v; R[i] += v; }
  }
  // آرپژ هشتایی (۹۶bpm → ۰٫۳۱۲۵ث)، پلاک نرم
  const STEP = 60 / 96 / 2, PAT = [0, 2, 4, 2, 1, 3, 4, 3, 0, 2, 4, 2, 3, 1, 4, 2];
  for (let s = 0; s * STEP < DUR; s++) {
    const t = s * STEP, g = ARP(t); if (g < 0.02) continue;
    const c = CH[Math.floor(t / CHORD_LEN) % CH.length], m = c.notes[PAT[s % PAT.length]] + 12 * (1 + (s % 8 > 3 ? 1 : 0));
    const f = mtof(m), w = 2 * Math.PI * f / SR, i0 = Math.floor(t * SR), len = Math.floor(1.1 * SR), pan = s % 2 ? 0.58 : 0.42;
    for (let j = 0, ph = 0; j < len && i0 + j < n; j++, ph += w) {
      const env = Math.exp(-j / SR / 0.32) * Math.min(1, j / (0.006 * SR)); const v = (Math.sin(ph) + 0.35 * Math.sin(2 * ph) + 0.12 * Math.sin(3 * ph)) * 0.035 * env * g;
      L[i0 + j] += v * (1 - pan) * 2; R[i0 + j] += v * pan * 2;
    }
  }
  return [L, R];
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const t = Date.now(); const [L, R] = synth(); fs.mkdirSync(path.join(ROOT, 'cache/audio'), { recursive: true });
  writeWav(path.join(ROOT, 'cache/audio/music-dry.wav'), [L, R]); console.log(`✓ music-dry.wav (${DUR}s) در ${((Date.now() - t) / 1000).toFixed(1)}s`);
}
