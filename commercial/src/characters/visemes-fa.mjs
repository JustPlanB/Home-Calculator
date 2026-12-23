// نگاشت واج‌های فارسیِ eSpeak (Kirshenbaum) به ۸ ویزم + زمان‌بندی هر ویزم از زمان‌بندی کلمه‌ها.
// ویزم‌ها: rest, MBP (ب/پ/م: لب بسته)، FV (ف/و: دندان-لب)، O (گرد: o/u/و)، AA (باز: a/A)، EE (کشیده: e/i)، TH-S (س/ز/ش/ژ: دندان نزدیک)، LNT (ل/ن/ت/د/ر/ک…: نیمه‌باز، زبان بالا)
export const VISEMES = ['rest', 'MBP', 'FV', 'O', 'AA', 'EE', 'TH-S', 'LNT'];
const MAP = { a: 'AA', A: 'AA', e: 'EE', i: 'EE', '1': 'EE', o: 'O', u: 'O', b: 'MBP', p: 'MBP', m: 'MBP', f: 'FV', v: 'FV', s: 'TH-S', z: 'TH-S', S: 'TH-S', Z: 'TH-S',
  d: 'LNT', t: 'LNT', n: 'LNT', l: 'LNT', R: 'LNT', r: 'LNT', k: 'LNT', g: 'LNT', q: 'LNT', x: 'LNT', h: 'AA', j: 'EE', '?': 'rest' };
const VOW = new Set(['a', 'A', 'e', 'i', 'o', 'u', '1']);
// تبدیل رشتهٔ واجیِ یک کلمه به فهرست [{v, w}] (w = وزن زمانی؛ ':' = طولانی‌تر کردن مصوت قبلی)
export function phonemesOf(ph) {
  const out = []; for (const ch of ph.replace(/['",%=_]/g, '')) {
    if (ch === ':') { if (out.length) out.at(-1).w += 0.6; continue; }
    const v = MAP[ch]; if (!v) { out.push({ v: 'rest', w: 0.5, ch, unmapped: true }); continue; }
    out.push({ v, w: VOW.has(ch) ? 1.7 : 1, ch });
  } return out;
}
// ویزم‌های یک کلمه در بازهٔ [s,e] (زمان مطلق یا نسبی؛ هر چه بدهید همان برمی‌گردد)
export function visemesForWord(ph, s, e) {
  const p = phonemesOf(ph), sum = p.reduce((a, x) => a + x.w, 0) || 1; let t = s; const d = e - s;
  return p.map((x) => { const a = t; t += (x.w / sum) * d; return { v: x.v, t0: +a.toFixed(3), t1: +t.toFixed(3), ch: x.ch }; });
}
// خط کامل: کلمه‌ها + بین کلمه‌ها «rest» کوتاه (۳۰ms) برای ننگرفتن دهان
export function visemesForCue(manifestCue, at) {
  const seq = []; for (const w of manifestCue.words) seq.push(...visemesForWord(w.ph || '', at + w.s, at + w.e)); return seq;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const fs = await import('node:fs'), path = await import('node:path'), { fileURLToPath } = await import('node:url');
  const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const man = JSON.parse(fs.readFileSync(path.join(R, 'cache/audio/manifest.json'), 'utf8'));
  const tl = JSON.parse(fs.readFileSync(path.join(R, 'src/timeline/timeline.generated.json'), 'utf8'));
  const out = []; let unmapped = 0, count = {};
  for (const c of tl.cues) { if (c.who !== 'T') continue; const m = man.find((x) => x.id === c.id); const seq = visemesForCue(m, c.at); for (const s of seq) count[s.v] = (count[s.v] || 0) + 1; out.push({ id: c.id, who: c.who, visemes: seq }); }
  for (const m of man) for (const w of m.words) unmapped += phonemesOf(w.ph || '').filter((x) => x.unmapped).length;
  fs.writeFileSync(path.join(R, 'src/timeline/visemes.generated.json'), JSON.stringify(out));
  console.log(`✓ ویزم برای ${out.length} خط توسعه‌دهنده | واج نگاشت‌نشده: ${unmapped} | توزیع:`, JSON.stringify(count));
}
