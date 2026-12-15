#!/usr/bin/env node
'use strict';
/* ۱.۴.۵۴: اندازه‌گیری کارایی روی مجموعهٔ ساختگی بزرگ (۲۴ ماه × ۳۰۰ ردیف). محیط شبیه‌سازی (Chromium headless)؛ جایگزین WebView/دستگاه واقعی نیست.
   اجرا: NODE_PATH=$(npm root -g) node tests/nlu-regress/tools/perf.js [--rows-per-month 300] [--out f.json] */
const F = require('../../lib/assistant-core-fx.js');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const PER = +opt('rows-per-month', 300), WORDS = ['نان', 'اسنپ', 'کافه', 'بنزین', 'رستوران', 'دارو', 'کتاب', 'سینما', 'قبض', 'اجاره', 'حقوق', 'پاداش', 'مصالح', 'کارگر', 'طراحی'];
const rows = []; let k = 0;
for (let mi = 0; mi < 24; mi++) { const y = 1404 + Math.floor((mi + 3) / 12), m = ((mi + 3) % 12) + 1;
  for (let i = 0; i < PER; i++) { k++; const inc = i % 17 === 0, w = WORDS[(k * 7) % WORDS.length] + (k % 5 === 0 ? ' ' + (k % 40) : ''); rows.push([y, m, 1 + (k % 28), inc ? 'income' : 'expense', w, 1000 * (1 + (k * 13) % 900), i % 11 === 0 ? 'تنخواه' + (1 + k % 4) : undefined]); } }
const SPEC = { code: 'PERF11', rows: rows.filter((r) => true).map((r) => r[6] ? r : r.slice(0, 6)), projects: [1, 2, 3, 4].map((i) => ({ id: 'pp' + i, name: 'تنخواه' + i })) };
const QS = ['خرج این ماه چقدر شد؟', 'اسنپ چقدر شد', '۵ تا بیشترین خرج', 'مقایسه خرج مهر و آبان', 'چقدر برای تنخواه تنخواه1 خرج کردم؟', 'به تفکیک دسته', 'سلام', 'برو به منوی قرض', 'چه تاریخی است؟', 'چطور کمتر خرج کنم؟'];
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length, p95 = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * 0.95)];
(async () => {
  const h = await F.open(); const t0 = Date.now(); await h.load(SPEC); const loadMs = Date.now() - t0;
  const res = { rows: rows.length, load_ms: loadMs, chromium: 'headless (simulation, not a real device)' };
  res.legacy = await h.page.evaluate((QS) => { hkNluExpSet(false); const t = []; QS.forEach((q) => { for (let i = 0; i < 3; i++) { hkAsstChainReset(); _hkAsstCtx = null; const a = performance.now(); hkAsstAsk(q); t.push(performance.now() - a); } }); return t; }, QS);
  const parts = await h.page.evaluate((QS) => { hkNluExpSet(true); const o = { world: [], analyze: [], route: [], turn: [] };
    const mem0 = performance.memory ? performance.memory.usedJSHeapSize : null;
    QS.forEach((q) => { for (let i = 0; i < 3; i++) { hkConvReset('perf'); let a = performance.now(); HKNLU.worldFromApp(); o.world.push(performance.now() - a); a = performance.now(); hkAsstAnalyze(q, { prev: null }); o.analyze.push(performance.now() - a); a = performance.now(); hkRoute(q, hkConvGet()); o.route.push(performance.now() - a); a = performance.now(); hkAsstAsk(q); o.turn.push(performance.now() - a); } });
    o.heap_before = mem0; o.heap_after = performance.memory ? performance.memory.usedJSHeapSize : null; return o; }, QS);
  const S = (a) => ({ n: a.length, avg_ms: +avg(a).toFixed(2), p95_ms: +p95(a).toFixed(2), max_ms: +Math.max.apply(null, a).toFixed(2) });
  res.legacy_turn = S(res.legacy); delete res.legacy;
  res.core = { worldFromApp: S(parts.world), hkAsstAnalyze: S(parts.analyze), hkRoute: S(parts.route), hkCoreAsk_turn: S(parts.turn), heap_before_mb: parts.heap_before && +(parts.heap_before / 1048576).toFixed(1), heap_after_mb: parts.heap_after && +(parts.heap_after / 1048576).toFixed(1) };
  console.log(JSON.stringify(res, null, 1)); const out = opt('out', ''); if (out) require('fs').writeFileSync(out, JSON.stringify(res, null, 1));
  await h.close();
})().catch((e) => { console.error(e); process.exit(1); });
