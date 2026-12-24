// موسیقی به سبک ریلزهای موررفی (طبق اسکیل dev-claude-reel §10): پدِ سینتی‌سایزرِ آرام، تریانگل‌های کمی ناهم‌کوک، تغییر آکورد کند، پایین‌گذر ملایم؛
// زیر دیالوگ‌ها پایین می‌رود (ducking). «بستر» است نه آهنگ؛ بدون قطعهٔ کپی‌رایت‌دار. خروجی: cache/audio/pad.wav
import fs from 'node:fs'; import path from 'node:path'; import { SHOTS, TOTAL } from '../src/timeline/storyboard.mjs';
const SR = 44100, N = Math.round(TOTAL * SR), L = new Float32Array(N), R = new Float32Array(N), ROOT = path.resolve(import.meta.dirname, '..');
const F = (m) => 440 * Math.pow(2, (m - 69) / 12), CH = [[57, 64, 69, 72, 76], [53, 60, 65, 69, 76], [60, 64, 67, 71, 74], [55, 62, 67, 71, 74]], LEN = 8.5; // Am9 Fmaj7 Cmaj9 Gsus
const lap = SHOTS.find((s) => s.cam === 'pan'), sw = (t) => 1 + .5 * Math.exp(-(((t - (lap.t0 + lap.t1) / 2) / 7) ** 2)); // کمی پررنگ‌تر در تایم‌لپس
const duck = new Float32Array(N).fill(1); for (const s of SHOTS) if (s.speechStart !== undefined) for (let i = Math.round(s.speechStart * SR); i < Math.min(N, Math.round(s.speechEnd * SR)); i++) duck[i] = .42;
{ let g = 1; for (let i = 0; i < N; i++) { const tg = duck[i], a = tg < g ? 1 - Math.exp(-1 / (.08 * SR)) : 1 - Math.exp(-1 / (.7 * SR)); g += (tg - g) * a; duck[i] = g; } }
const nC = Math.ceil(TOTAL / LEN); let lpL = 0, lpR = 0;
for (let c = 0; c < nC; c++) { const t0 = c * LEN, ch = CH[c % 4]; ch.forEach((m, k) => { for (const [det, pan] of [[-6, .35], [0, .5], [6, .65]]) { const f = F(m) * Math.pow(2, det / 1200) * (k === 0 ? .5 : 1), amp = k === 0 ? .09 : .045; let ph = 0, w = 2 * Math.PI * f / SR; const i0 = Math.round(t0 * SR), i1 = Math.min(N, Math.round((t0 + LEN + 3) * SR));
  for (let i = i0; i < i1; i++, ph += w) { const t = i / SR, e = Math.min(1, (t - t0) / 3) * Math.min(1, (t0 + LEN + 3 - t) / 3), tri = (2 / Math.PI) * Math.asin(Math.sin(ph)); const v = (tri * .7 + Math.sin(ph) * .3) * amp * e; L[i] += v * (1 - pan) * 2; R[i] += v * pan * 2; } } }); }
for (let i = 0; i < N; i++) { const t = i / SR, k = Math.min(1, t / 2.5) * Math.min(1, (TOTAL - t) / 3), a = 1 - Math.exp(-2 * Math.PI * (700 + 500 * (sw(t) - 1)) / SR); lpL += (L[i] - lpL) * a; lpR += (R[i] - lpR) * a; L[i] = lpL * duck[i] * k * sw(t); R[i] = lpR * duck[i] * k * sw(t); }
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
fs.mkdirSync(path.join(ROOT, 'cache/audio'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'cache/audio/pad.wav'), buf); console.log('✓ pad.wav', TOTAL, 's');
