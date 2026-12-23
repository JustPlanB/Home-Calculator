// زمان‌بندی «واقعی»: طول صدای ساخته‌شده + فاصله‌های پیش‌نویس. خروجی: timeline.generated.json (+ زیرنویس‌ها).
// هر صحنه از زمان شروع پیش‌نویس خودش لنگر می‌خورد؛ اگر صدا جا نشود، گزارش می‌دهیم (فیلم‌نامه باید کوتاه شود، نه صدا سریع‌تر).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { SCENES, CUES, TOTAL_END } from './script.draft.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const man = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'cache/audio/manifest.json'), 'utf8')).map((m) => [m.id, m]));

// ── زیرنویس (قواعد Skill §۶٫۲): قطعه‌بندی کلمه‌ها، ≤ ۲ خط، عرض ≈۹۴۰ از ۱۰۸۰ (~۳۸ نویسه در خط ⇒ ≤ ۷۰ در قطعه)، حداقل ۰٫۷ث ──
export function chunkSubs(cueAt, m) {
  const ws = m.words.map((w) => ({ w: w.w, s: cueAt + w.s, e: cueAt + w.e }));
  const chunks = []; let cur = [];
  const flush = () => { if (cur.length) { chunks.push(cur); cur = []; } };
  for (let i = 0; i < ws.length; i++) {
    cur.push(ws[i]);
    const len = cur.map((x) => x.w).join(' ').length, next = ws[i + 1];
    const sentEnd = /[.!؟?]$/.test(m.text.split(/\s+/)[i] || '');
    if (!next) break;
    if ((sentEnd && len > 14) || next.s - ws[i].e > 0.5 || len + next.w.length + 1 > 70) flush();
  }
  flush();
  return chunks.map((c, k) => ({ text: c.map((x) => x.w).join(' '), t0: Math.max(0, c[0].s - 0.03), t1: c.at(-1).e + (k === chunks.length - 1 ? 0.42 : 0.32), words: c }));
}

export function build() {
  const out = []; let cursor = 0; const sceneReport = [];
  for (const sc of SCENES) {
    const cs = CUES.filter((c) => c.t0 >= sc.t0 && c.t0 < sc.t1); let prev = null; const first = out.length;
    // ۱) چیدن با کمترین فاصله (فاصله‌های بلندِ عمدی ‑ مثل مونتاژ ‑ حفظ می‌شود)
    const gaps = []; const startAt = Math.max(sc.t0 + (cs[0].t0 - sc.t0), cursor + 0.3);
    cs.forEach((c, i) => { if (!i) return; const dg = c.t0 - cs[i - 1].t1; gaps.push(dg > 1.2 ? dg : Math.min(0.55, Math.max(0.22, dg))); });
    // ۲) جای خالیِ صحنه را بین فاصله‌های «معمولی» پخش کن (حداکثر ۱٫۰ث هر فاصله) تا هوای مرده نماند
    const natural = startAt + cs.reduce((a, c) => a + man[c.id].dur, 0) + gaps.reduce((a, b) => a + b, 0);
    const slack = Math.max(0, sc.t1 - 0.6 - natural), flex = gaps.map((g) => g <= 1.2);
    const nflex = flex.filter(Boolean).length || 1, add = Math.min(slack / nflex, 1.0 - 0.55);
    let at = startAt;
    cs.forEach((c, i) => {
      const m = man[c.id]; if (i) at = cursor + gaps[i - 1] + (flex[i - 1] ? add : 0);
      out.push({ id: c.id, who: c.who, at: +at.toFixed(3), end: +(at + m.dur).toFixed(3), dur: m.dur, draftAt: c.t0, drift: +(at - c.t0).toFixed(2), file: m.file });
      cursor = at + m.dur; prev = c;
    });
    sceneReport.push({ scene: sc.id, plannedEnd: sc.t1, lastVoiceEnd: +cursor.toFixed(2), overrun: +(cursor - sc.t1).toFixed(2), extraGap: +add.toFixed(2) });
  }
  for (const o of out) o.subs = chunkSubs(o.at, man[o.id]).map((s) => ({ ...s, t0: +s.t0.toFixed(3), t1: +s.t1.toFixed(3), words: s.words.map((w) => ({ w: w.w, s: +w.s.toFixed(3), e: +w.e.toFixed(3) })) }));
  // ≥ ۰٫۷ث و بدون هم‌پوشانی
  const all = out.flatMap((o) => o.subs.map((s) => Object.assign(s, { id: o.id })));
  all.sort((a, b) => a.t0 - b.t0);
  for (let i = 0; i < all.length; i++) { const n = all[i + 1]; if (all[i].t1 - all[i].t0 < 0.7) all[i].t1 = all[i].t0 + 0.7; if (n && all[i].t1 > n.t0 - 0.03) all[i].t1 = Math.max(all[i].t0 + 0.3, n.t0 - 0.03); }
  return { out, all, sceneReport, end: Math.max(...out.map((o) => o.end)) };
}

const srtT = (t) => { const ms = Math.round(t * 1000), p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3.6e6))}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1e3) % 60)},${p(ms % 1000, 3)}`; };

if (import.meta.url === `file://${process.argv[1]}`) {
  const { out, all, sceneReport, end } = build();
  fs.writeFileSync(path.join(ROOT, 'src/timeline/timeline.generated.json'), JSON.stringify({ totalPlanned: TOTAL_END, lastVoiceEnd: end, cues: out, sceneReport }, null, 1));
  const RLE = '‫', PDF = '‬'; // نمایش درست راست‌به‌چپ در پخش‌کننده‌ها
  fs.mkdirSync(path.join(ROOT, 'renders/previews'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'renders/previews/subtitles-fa.srt'), all.map((s, i) => `${i + 1}\n${srtT(s.t0)} --> ${srtT(s.t1)}\n${RLE}${s.text}${PDF}\n`).join('\n'));
  fs.writeFileSync(path.join(ROOT, 'src/timeline/subtitles-fa.json'), JSON.stringify(all, null, 1));
  console.log(`آخرین صدا در ${end.toFixed(1)}s (برنامه ${TOTAL_END}s) | ${all.length} قطعه زیرنویس`);
  for (const r of sceneReport) console.log(`  صحنه ${r.scene}: پایان صدا ${r.lastVoiceEnd}s، برنامه ${r.plannedEnd}s ${r.overrun > 0.05 ? '⚠ سرریز ' + r.overrun + 's' : '✓'} (مکث افزوده بین جمله‌ها ${r.extraGap}s)`);
  const lastLogo = TOTAL_END - end; console.log(lastLogo < 1.5 ? `⚠ فقط ${lastLogo.toFixed(1)}s برای لوگو` : `لوگو ${lastLogo.toFixed(1)}s`);
}
