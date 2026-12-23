// تولید صدای فارسی با eSpeak-NG (رایگان، محلی) + زمان‌بندی کلمه‌ها + کش. بدون هیچ سرویس پولی.
// خروجی: cache/audio/<id>.wav (مونو، ۴۴٫۱kHz، سکوت دو سر بریده) و cache/audio/manifest.json
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUES } from '../timeline/script.draft.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIR = path.join(ROOT, 'cache/audio'); fs.mkdirSync(DIR, { recursive: true });
const VOICES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/audio/voices.json'), 'utf8'));
const hash = (...a) => crypto.createHash('sha1').update(a.join('|')).digest('hex').slice(0, 10);
const sh = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const dur = (f) => +sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim();

// وزن واج‌ها (Kirshenbaum از espeak -x): مصوت‌ها بلندتر از همخوان‌ها
const VOW = /[aeiouAEIOU@3V0I]/g;
const weight = (ph) => { const clean = ph.replace(/['",%=_]/g, ''); return (clean.match(VOW) || []).length * 1.7 + (clean.length - (clean.match(VOW) || []).length) + (ph.match(/:/g) || []).length * 0.6; };

export function wordsOf(text) { return text.split(/\s+/).map((w) => w.replace(/^[«»"،,.!؟?:؛…-]+|[«»"،,.!؟?:؛…-]+$/g, '')).filter(Boolean); }

const PIPER_JOBS = [];
const recFile = (cue) => path.join(ROOT, 'assets/voices/recorded', cue.id + '.wav'); // ضبط مالک (اولویت بر موتور)
export function synth(cue) {
  const v = VOICES[cue.who];
  const rec = fs.existsSync(recFile(cue)) ? recFile(cue) : null;
  const key = rec ? hash('rec', fs.statSync(rec).size, v.recordedFx || '') : hash(cue.text, v.engine, v.model || v.voice, v.length || v.speed, v.noise || v.pitch);
  const raw = rec || path.join(DIR, `${cue.id}-${key}.raw.wav`), out = path.join(DIR, `${cue.id}-${key}.wav`);
  if (!fs.existsSync(out)) {
    if (rec) { /* ضبط واقعی */ } else if (v.engine === 'piper') {
      if (!fs.existsSync(raw)) throw new Error(`خام ${cue.id} نیست؛ ابتدا prepare()`);
    } else sh('espeak-ng', ['-v', v.voice, '-p', String(v.pitch), '-s', String(v.speed), '-g', '0', '-w', raw, cue.text]);
    // سکوت دو سر را ببُر، مونو ۴۴٫۱k
    sh('ffmpeg', ['-nostdin', '-y', '-v', 'error', '-i', raw, '-ar', '44100', '-ac', '1', '-af',
      (rec && v.recordedFx ? v.recordedFx + ',' : '') + 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=stop_periods=-1:stop_duration=0.28:stop_threshold=-42dB:stop_silence=0.2', out]);
    if (!rec) fs.rmSync(raw, { force: true });
  }
  const d = dur(out);
  const ph = sh('espeak-ng', ['-v', 'fa', '-q', '-x', cue.text]).trim().split(/\s+/).filter(Boolean);
  const ws = wordsOf(cue.text);
  let words, method;
  if (ph.length === ws.length) {
    const wt = ph.map(weight); const sum = wt.reduce((a, b) => a + b, 0); let t = 0; method = 'phoneme-weighted';
    words = ws.map((w, i) => { const s = t; t += (wt[i] / sum) * d; return { w, s: +s.toFixed(3), e: +t.toFixed(3), ph: ph[i] }; });
  } else {
    const wt = ws.map((w) => w.length); const sum = wt.reduce((a, b) => a + b, 0); let t = 0; method = 'char-proportional(fallback)';
    words = ws.map((w, i) => { const s = t; t += (wt[i] / sum) * d; return { w, s: +s.toFixed(3), e: +t.toFixed(3) }; });
  }
  return { id: cue.id, who: cue.who, text: cue.text, file: path.relative(ROOT, out), dur: +d.toFixed(3), words, method };
}

// همهٔ خطوط Piper که هنوز کش ندارند را یک‌جا (یک بار بارگذاری مدل) می‌سازد
export function prepare() {
  const jobs = [];
  for (const cue of CUES) { const v = VOICES[cue.who]; if (v.engine !== 'piper' || fs.existsSync(recFile(cue))) continue;
    const key = hash(cue.text, v.engine, v.model || v.voice, v.length || v.speed, v.noise || v.pitch);
    const raw = path.join(DIR, `${cue.id}-${key}.raw.wav`), out = path.join(DIR, `${cue.id}-${key}.wav`);
    if (!fs.existsSync(out) && !fs.existsSync(raw)) jobs.push({ model: v.model, text: cue.text, out: raw, length: v.length, noise: v.noise, noisew: v.noisew }); }
  if (!jobs.length) return;
  const jf = path.join(DIR, 'piper-jobs.json'); fs.writeFileSync(jf, JSON.stringify(jobs));
  console.log(sh('python3', [path.join(ROOT, 'src/audio/piper_batch.py'), jf]).trim()); fs.rmSync(jf);
}
if (import.meta.url === `file://${process.argv[1]}`) {
  prepare();
  const manifest = CUES.map(synth);
  fs.writeFileSync(path.join(DIR, 'manifest.json'), JSON.stringify(manifest, null, 1));
  const fb = manifest.filter((m) => m.method !== 'phoneme-weighted');
  console.log(`✓ ${manifest.length} خط ساخته/کش شد | مجموع صدا ${manifest.reduce((a, m) => a + m.dur, 0).toFixed(1)}s | زمان‌بندی کلمه: ${manifest.length - fb.length} واجی، ${fb.length} جایگزین`);
  for (const m of manifest) { const c = CUES.find((x) => x.id === m.id); const slot = c.t1 - c.t0; if (m.dur > slot + 0.15) console.log(`  ⚠ ${m.id}: صدا ${m.dur}s > جا ${slot.toFixed(1)}s`); }
}
