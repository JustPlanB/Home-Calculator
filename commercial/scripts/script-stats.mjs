// بررسی منطق فیلم‌نامه (بدون رندر): هم‌پوشانی، مدت، نسبت نمایش محصول، کلمات/نویسه‌ها، کفایت زمان هر خط.
import { SCENES, CUES, SLOTS, TOTAL_END } from '../src/timeline/script.draft.mjs';
const WPS = 2.9; // سرعت برآوردیِ گفتار محاوره‌ای (کلمه/ثانیه)
let bad = 0; const fail = (m) => { bad++; console.log('✗', m); };
const words = (s) => s.trim().split(/\s+/).filter(Boolean).length;
let prev = null, spoken = 0, wTotal = 0, cTotal = 0;
for (const c of CUES) {
  if (c.t1 <= c.t0) fail(`${c.id}: پایان قبل از شروع`);
  if (prev && c.t0 < prev.t1) fail(`${c.id}: هم‌پوشانی با ${prev.id}`);
  const w = words(c.text), need = w / WPS + 0.2, have = c.t1 - c.t0;
  if (have < need * 0.9) fail(`${c.id}: ${have.toFixed(1)}s برای ${w} کلمه کم است (حدود ${need.toFixed(1)}s لازم)`);
  if (w > 15) fail(`${c.id}: بیش از ۱۵ کلمه`);
  spoken += have; wTotal += w; cTotal += c.text.replace(/\s/g, '').length; prev = c;
}
if (TOTAL_END < 120 || TOTAL_END > 150) fail('مدت کل خارج از ۱۲۰–۱۵۰');
const sc = Object.fromEntries(SCENES.map((s) => [s.id, s.t1 - s.t0]));
const show = SLOTS.reduce((a, s) => a + s.t1 - s.t0, 0);
if (show < 50) fail(`نمایش محصول ${show}s < ۵۰s`);
for (let i = 1; i < SLOTS.length; i++) if (SLOTS[i].t0 !== SLOTS[i - 1].t1) fail('شکاف بین اسلات‌ها');
const lastEnd = CUES.at(-1).t1;
console.log(`مدت کل: ${TOTAL_END}s | گفتار: ${spoken.toFixed(1)}s (${CUES.length} خط، ${wTotal} کلمه، ${cTotal} نویسه) | میانگین ${(wTotal / CUES.length).toFixed(1)} کلمه/خط`);
console.log('بخش‌ها:', Object.entries(sc).map(([k, v]) => `${k}=${v}s`).join(' '), '| نمایش محصول (اسلات‌ها):', show + 's');
console.log(`آخرین کلمه ${lastEnd}s → لوگو ${(TOTAL_END - lastEnd).toFixed(1)}s تا برش`);
console.log(bad ? `✗ ${bad} مشکل` : '✓ زمان‌بندی منسجم است');
process.exit(bad ? 1 : 0);
