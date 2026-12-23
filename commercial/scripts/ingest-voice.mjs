// ضبط‌های مالک → فایل‌های جمله‌به‌جمله در assets/voices/recorded/<id>.wav
//   node scripts/ingest-voice.mjs T ضبط.m4a      (یک ضبط پیوسته با سکوت ≥ ~۱٫۲ث بین جمله‌ها)
//   node scripts/ingest-voice.mjs --dir پوشه      (فایل‌هایی به نام شناسه: a01.m4a …)
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { CUES } from '../src/timeline/script.draft.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'assets/voices/recorded'); fs.mkdirSync(OUT, { recursive: true });
const ff = (args) => spawnSync('ffmpeg', ['-nostdin', '-hide_banner', ...args], { encoding: 'utf8' });
const norm = ['-ar', '44100', '-ac', '1', '-af', 'highpass=f=70,loudnorm=I=-20:TP=-3:LRA=11'];
const a = process.argv.slice(2);
if (a[0] === '--dir') {
  let n = 0; for (const f of fs.readdirSync(a[1])) { const id = path.parse(f).name; if (!CUES.some((c) => c.id === id)) continue; ff(['-y', '-i', path.join(a[1], f), ...norm, path.join(OUT, id + '.wav')]); n++; }
  console.log(`✓ ${n} جمله`); process.exit(0);
}
const [role, file] = a; const cues = CUES.filter((c) => c.who === role);
if (!cues.length || !file) { console.error('استفاده: ingest-voice.mjs T|C فایل  یا  --dir پوشه'); process.exit(1); }
const r = ff(['-i', file, '-af', 'silencedetect=noise=-38dB:d=0.9', '-f', 'null', '-']);
const starts = [...r.stderr.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]), ends = [...r.stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
const total = +(r.stderr.match(/Duration: (\d+):(\d+):([\d.]+)/) || []).slice(1).reduce((s, v, i) => s + +v * [3600, 60, 1][i], 0).toFixed(2);
const segs = []; let t = 0; for (let i = 0; i <= starts.length; i++) { const e = i < starts.length ? starts[i] : total; if (e - t > 0.25) segs.push([t, e]); t = ends[i] ?? total; }
console.log(`جمله‌های یافت‌شده: ${segs.length} | انتظار برای ${role}: ${cues.length}`);
if (segs.length !== cues.length) { segs.forEach((s, i) => console.log(`  ${i + 1}: ${s[0].toFixed(1)}–${s[1].toFixed(1)}s (${(s[1] - s[0]).toFixed(1)}s)`)); console.error('✗ تعداد نمی‌خورد (جملهٔ تکراری/سکوت کوتاه؟). فهرست بالا را بررسی کنید.'); process.exit(2); }
segs.forEach(([s, e], i) => { ff(['-y', '-ss', String(Math.max(0, s - 0.12)), '-to', String(e + 0.12), '-i', file, ...norm, path.join(OUT, cues[i].id + '.wav')]); });
console.log(`✓ ${segs.length} جمله در assets/voices/recorded/`);
