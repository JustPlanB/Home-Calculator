// میکس پیش‌نمایش صدا: صدای دو شخصیت + موسیقی (با دکینگ) + سکوت اتاق → −14 LUFS، TP ≤ −1.5 (Skill §۱۰).
// ورودی: cache/audio/manifest.json، src/timeline/timeline.generated.json، music-dry.wav. خروجی: renders/previews/audio-preview.m4a
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { SR, writeWav, readAudio, dB, fromDb } from './wav.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const A = (p) => path.join(ROOT, p);
const VOICES = JSON.parse(fs.readFileSync(A('src/audio/voices.json'), 'utf8'));
const TL = JSON.parse(fs.readFileSync(A('src/timeline/timeline.generated.json'), 'utf8'));
const TOTAL = 150, N = TOTAL * SR;
const MUSIC_DB = +(process.env.MUSIC_DB ?? -34), ROOM_DB = -47, DUCK_DB = -7;
const ff = (args) => execFileSync('ffmpeg', ['-nostdin', '-y', '-v', 'error', ...args], { maxBuffer: 1 << 28 });

// ── ۱) باس هر گوینده ──
const bus = { T: [new Float32Array(N), new Float32Array(N)], C: [new Float32Array(N), new Float32Array(N)] };
const mask = new Float32Array(N); const stat = [];
for (const c of TL.cues) {
  const [x] = readAudio(A(c.file), 1); let e = 0, k = 0; for (const v of x) if (Math.abs(v) > 0.02) { e += v * v; k++; }
  const rms = Math.sqrt(e / Math.max(k, 1)), g = fromDb(VOICES[c.who].targetRmsDb) / rms, i0 = Math.round(c.at * SR);
  const pan = c.who === 'T' ? 0.56 : 0.44, fi = Math.round(0.008 * SR), fo = Math.round(0.03 * SR);
  for (let i = 0; i < x.length && i0 + i < N; i++) { const f = Math.min(1, i / fi, (x.length - i) / fo); const v = x[i] * g * f; bus[c.who][0][i0 + i] += v * (1 - pan) * 2; bus[c.who][1][i0 + i] += v * pan * 2; mask[i0 + i] = 1; }
  stat.push({ id: c.id, gainDb: +dB(g).toFixed(1) });
}
writeWav(A('cache/audio/voiceT.wav'), bus.T); writeWav(A('cache/audio/voiceC.wav'), bus.C);

// ── ۲) موسیقی: پژواک (afir با IR قطعی) → دکینگ → تراز ──
const ir = [new Float32Array(Math.round(2.8 * SR)), new Float32Array(Math.round(2.8 * SR))]; let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
for (let c = 0; c < 2; c++) { let lp = 0; for (let i = 0; i < ir[c].length; i++) { lp += 0.35 * (rnd() - lp); ir[c][i] = lp * Math.exp(-i / SR / 0.7) * (i < SR * 0.02 ? i / (SR * 0.02) : 1); } }
writeWav(A('cache/audio/ir.wav'), ir);
ff(['-i', A('cache/audio/music-dry.wav'), '-i', A('cache/audio/ir.wav'), '-filter_complex', '[0:a]asplit=2[d][w];[w][1:a]afir=gtype=gn:dry=0:wet=1[wr];[d][wr]amix=inputs=2:weights=1 0.7:normalize=0,lowpass=f=5500,highpass=f=40[o]', '-map', '[o]', '-ar', String(SR), '-c:a', 'pcm_f32le', A('cache/audio/music-wet.wav')]);
const [mL, mR] = readAudio(A('cache/audio/music-wet.wav'), 2); let gate = 1; const aC = 1 - Math.exp(-1 / (0.15 * SR)), rC = 1 - Math.exp(-1 / (0.6 * SR)), dg = fromDb(DUCK_DB);
let sum = 0; const M = [new Float32Array(N), new Float32Array(N)];
for (let i = 0; i < N; i++) { const tgt = mask[i] ? dg : 1; gate += (tgt - gate) * (tgt < gate ? aC : rC); const l = (mL[i] ?? 0) * gate, r = (mR[i] ?? 0) * gate; M[0][i] = l; M[1][i] = r; sum += l * l + r * r; }
const mScale = fromDb(MUSIC_DB) / Math.sqrt(sum / (2 * N)); for (let i = 0; i < N; i++) { M[0][i] *= mScale; M[1][i] *= mScale; }
const tailFade = Math.round(0.35 * SR); for (let i = 0; i < tailFade; i++) { const g = i / tailFade; M[0][N - 1 - i] *= g; M[1][N - 1 - i] *= g; }
writeWav(A('cache/audio/music.wav'), M);

// ── ۳) سکوت اتاق (نویز قطعی، فیلتر‌شده) ──
const room = [new Float32Array(N), new Float32Array(N)]; let s2 = 99, l1 = 0, l2 = 0, rs = 0;
for (let c = 0; c < 2; c++) { l1 = 0; l2 = 0; for (let i = 0; i < N; i++) { s2 = (s2 * 1664525 + 1013904223) >>> 0; const w = (s2 / 4294967296) * 2 - 1; l1 += 0.08 * (w - l1); l2 += 0.002 * (l1 - l2); room[c][i] = l1 - l2; rs += room[c][i] ** 2; } }
const rg = fromDb(ROOM_DB) / Math.sqrt(rs / (2 * N)); for (const ch of room) for (let i = 0; i < N; i++) ch[i] *= rg;
writeWav(A('cache/audio/room.wav'), room);

// ── ۴) زنجیرهٔ صدا + میکس + لودنس ──
const voiceChain = 'highpass=f=85,lowpass=f=9500,acompressor=threshold=0.045:ratio=2.6:attack=8:release=140:makeup=2';
const graph = `[0:a]${voiceChain}[vt];[1:a]${voiceChain}[vc];[vt][vc]amix=inputs=2:normalize=0[v];[v]asplit[v1][v2];[v2]aecho=0.8:0.5:41|79|133:0.26|0.18|0.1,lowpass=f=3400,volume=0.6[vr];[v1][vr]amix=inputs=2:weights=1 0.6:normalize=0[vv];[vv][2:a][3:a]amix=inputs=3:normalize=0:duration=longest,atrim=0:${TOTAL},afade=t=in:d=0.08,apad=whole_dur=${TOTAL},acompressor=threshold=0.06:ratio=3:attack=5:release=150:makeup=3,alimiter=limit=0.42:level=0`;
const inputs = ['-i', A('cache/audio/voiceT.wav'), '-i', A('cache/audio/voiceC.wav'), '-i', A('cache/audio/music.wav'), '-i', A('cache/audio/room.wav')];
ff([...inputs, '-filter_complex', graph + '[pre]', '-map', '[pre]', '-c:a', 'pcm_f32le', A('cache/audio/mix-pre.wav')]);
const meas = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-i', A('cache/audio/mix-pre.wav'), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const j = JSON.parse(meas.slice(meas.lastIndexOf('{'), meas.lastIndexOf('}') + 1));
fs.mkdirSync(A('renders/previews'), { recursive: true });
const out = A('renders/previews/audio-preview.m4a');
ff(['-i', A('cache/audio/mix-pre.wav'), '-af', `loudnorm=I=-14:TP=-1.5:LRA=9:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,alimiter=limit=0.72:level=0`, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]);
// اعتبارسنجی نهایی
const v = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const sm = v.slice(v.lastIndexOf('Summary:')); const I = /I:\s+(-?[\d.]+) LUFS/.exec(sm)?.[1], P = /Peak:\s+(-?[\d.]+) dBFS/.exec(sm)?.[1];
const d = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], { encoding: 'utf8' });
console.log(`✓ ${path.relative(ROOT, out)} | مدت ${d.toFixed(2)}s | لودنس ${I} LUFS | اوج واقعی ${P} dBFS | موسیقی ${MUSIC_DB}dB، دکینگ ${DUCK_DB}dB`);
