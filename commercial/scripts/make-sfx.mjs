// صداهای کوچک فیلم (ترکیب ساده؛ قطعی): کیبورد، تیک شمارنده، پینگ پیامک، ووش مونتاژ، ضربه‌ها، خرخر گربه، زنگ لوگو. خروجی: cache/audio/sfx.wav
import fs from 'node:fs'; import path from 'node:path'; import { SHOTS, TOTAL } from '../src/timeline/storyboard.mjs';
const SR = 44100, N = Math.round(TOTAL * SR), L = new Float32Array(N), R = new Float32Array(N), ROOT = path.resolve(import.meta.dirname, '..');
const h = (a) => { const v = Math.sin(a * 12.9898) * 43758.5453; return v - Math.floor(v); };
const add = (t, f, pan = .5) => { const i0 = Math.max(0, Math.round(t * SR)); for (let i = 0; ; i++) { const v = f(i / SR); if (v === null || i0 + i >= N) break; L[i0 + i] += v * (1 - pan) * 1.4; R[i0 + i] += v * pan * 1.4; } };
const click = (t, g = .12, f0 = 2400, pan = .5) => add(t, (x) => (x > .035 ? null : (Math.sin(2 * Math.PI * f0 * x) * .5 + (h(x * 9e3 + t) - .5)) * Math.exp(-x / .004) * g), pan);
const tick = (t, g = .1) => add(t, (x) => (x > .05 ? null : (Math.sin(2 * Math.PI * 900 * x) + .5 * Math.sin(2 * Math.PI * 1800 * x)) * Math.exp(-x / .008) * g), .62);
const tone = (t, f, d, g, pan = .5) => add(t, (x) => (x > d ? null : Math.sin(2 * Math.PI * f * x) * Math.exp(-x / (d / 4)) * g * Math.min(1, x / .004)), pan);
const whoosh = (t, d, g, up = true) => { let lp = 0; add(t, (x) => { if (x > d) return null; const k = x / d, e = Math.sin(Math.PI * k) ** 2, a = up ? .02 + .5 * k : .5 - .48 * k; lp += (h(x * 7e4 + t) - .5 - lp) * a; return lp * e * g; }, .5); };
const pop = (t, g = .08) => add(t, (x) => (x > .06 ? null : Math.sin(2 * Math.PI * (420 - 2200 * x) * x) * Math.exp(-x / .015) * g), .5);
const lap = SHOTS.find((s) => s.cam === 'pan'), mont = SHOTS.find((s) => s.img === 'montage'), cat = SHOTS.find((s) => s.cam === 'catEye'), logo = SHOTS.find((s) => s.cam === 'logo');
for (let t = 0; t < TOTAL; t += .5) { /* هوای اتاق: نویز خیلی کم */ }
{ let lp = 0, lp2 = 0; add(0, (x) => { if (x > TOTAL) return null; lp += (h(x * 3e4) - .5 - lp) * .02; lp2 += (lp - lp2) * .05; return lp2 * .05 * Math.min(1, x / 1) * Math.min(1, (TOTAL - x) / 1.5); }, .5); }
// تایم‌لپس: کیبورد پرسرعت + تیک شمارنده + ووش ورود
whoosh(lap.t0 - .15, .9, .2); const d = lap.t1 - lap.t0;
for (let t = lap.t0 + .6; t < lap.t1 - .3; t += .055 + .06 * h(t * 17)) click(t, .07 + .05 * h(t * 5), 1800 + 1200 * h(t * 3), .4 + .2 * h(t));
for (let i = 0; i < 70; i++) tick(lap.t0 + .3 + (d - .6) * Math.pow(i / 69, .85), .06);
const after = SHOTS.find((s) => s.counter && s.counter[1] === 853); if (after) { tone(after.t0 + .2, 880, .6, .12); tone(after.t0 + .32, 1320, .8, .1); }
// پیامک: پینگ دو نتی + ضربهٔ لمس
const sms = SHOTS.find((s) => (s.img || '').startsWith('pending:device-notification')); if (sms) { tone(sms.t0 + .15, 1175, .5, .16, .6); tone(sms.t0 + .3, 1568, .7, .14, .6); }
for (const s of SHOTS.filter((x) => /pending:device-write|ui:video\/search|tour-home|tour-balance/.test(x.img || ''))) { pop(s.t0 + .5, .1); }
// مونتاژ: ووش ورود، ضربهٔ همبرگری، ووش منو، پاپ‌های درگ
if (mont) { const D = mont.t1 - mont.t0; whoosh(mont.t0 + .1, 1.4, .18); pop(mont.t0 + .42 * D, .14); whoosh(mont.t0 + .44 * D, .9, .16, false); for (let i = 0; i < 17; i++) pop(mont.t0 + (.56 + i * .011 + .12) * D, .06); whoosh(mont.t0 + .88 * D, .8, .14, false); }
// گربه: خرخر ملایم؛ لوگو: زنگ
if (cat) { let lp = 0; add(cat.t0, (x) => { if (x > cat.t1 - cat.t0) return null; lp += (h(x * 5e4) - .5 - lp) * .08; return lp * (.5 + .5 * Math.sin(2 * Math.PI * 24 * x)) * .12 * Math.min(1, x / .3); }, .5); }
if (logo) { tone(logo.t0 + .05, 659, 1.2, .14); tone(logo.t0 + .05, 988, 1.3, .1); tone(logo.t0 + .2, 1318, 1.1, .08); }
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(Math.tanh(L[i]) * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(Math.tanh(R[i]) * 32767))), 46 + i * 4); }
fs.mkdirSync(path.join(ROOT, 'cache/audio'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'cache/audio/sfx.wav'), buf); console.log('✓ sfx.wav', TOTAL, 's');
