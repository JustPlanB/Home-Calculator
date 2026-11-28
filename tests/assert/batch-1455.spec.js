// ۱.۴.۵۱ — صحت نمودار دستیار و دسته‌بندی خودکار: جمع دسته‌ها = جمع تراکنش‌های مبنا؛ هر ردیف در دستهٔ درست
// (ریشهٔ ایراد: دسته‌بند خودکار «شیر» را ابتدای «شیراز» می‌دید و «سفر شیراز» را خوراکی می‌کرد)؛ سهم‌ها، بازه، نوع، و نمودارِ پاسخ قبلی
const W = require('../lib/assistant-world.js');
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
/* مرجع مستقل از دستیار و دسته‌بند: دستهٔ درست هر شرحِ ساختگی، دست‌نویس */
const TRUTH = { 'نان': 'food', 'رستوران': 'food', 'کافه': 'food', 'بنزین': 'transport', 'اسنپ': 'transport', 'تپسی': 'transport', 'سفر شیراز': 'fun', 'اقامت هتل': 'fun', 'سفر کیش': 'fun', 'اقامت کیش': 'fun', 'سفر مشهد': 'fun', 'اقامت هتل مشهد': 'fun', 'سفر مهر': 'fun', 'قبض برق': 'bills', 'قبض آب': 'bills', 'دکتر': 'health', 'خرید لباس': 'clothing' };
(async () => {
  const w = await W.open(), { ROWS, ym } = W, I = w.info;
  const expected = (ymList) => { const m = {}; let tot = 0; ROWS.forEach((r) => { if (r[1] !== 'expense') return; let y, mo; if (typeof r[0] === 'string') { const my = 7 > I.cm ? I.cy - 1 : I.cy; y = r[0] === 'm:7p' ? my - 1 : my; mo = 7; } else { y = I.cy; mo = I.cm + r[0]; while (mo < 1) { mo += 12; y--; } } if (!ymList.some(([a, b]) => a === y && b === mo)) return; const c = TRUTH[r[2]]; m[c] = (m[c] || 0) + r[3]; tot += r[3]; }); return { m, tot }; };

  console.log('• دسته‌بند خودکار نرم‌افزار');
  const C = await w.page.evaluate((descs) => { const o = {}; descs.forEach((d) => { const c = HKCategorizer.classify(d); o[d] = c ? c.ids[0] : null; }); return o; }, Object.keys(TRUTH));
  const wrong = Object.keys(TRUTH).filter((d) => C[d] !== TRUTH[d]);
  ok(!wrong.length, 'هر شرح در دستهٔ درست (' + (wrong.length ? wrong.map((d) => d + '→' + C[d]).join('، ') : Object.keys(TRUTH).length + ' شرح') + ')');
  ok(C['سفر شیراز'] === 'fun', '«سفر شیراز» تفریح است، نه خوراکی («شیر» ابتدای «شیراز» نیست)');
  const S = await w.page.evaluate(() => { const r = {}; ['پیتزاها', 'شیر', 'شیرها', 'نان‌ها', 'آب معدنی‌ها', 'اسنپ فودها', 'شیرینی', 'شیرازی'].forEach((d) => { const c = HKCategorizer.classify(d); r[d] = c ? c.ids[0] : null; }); return r; });
  ok(S['پیتزاها'] === 'food' && S['شیرها'] === 'food' && S['آب معدنی‌ها'] === 'food' && S['اسنپ فودها'] === 'food', 'پسوند واقعی همچنان مچ می‌شود (پیتزاها، شیرها، آب معدنی‌ها، اسنپ فودها)');
  /* دستهٔ ذخیره‌شدهٔ کاربر بر حدس دیکشنری مقدم است (دادهٔ کاربر دست نمی‌خورد) */
  const kept = await w.page.evaluate(() => { const row = { desc: 'سفر شیراز', cats: ['food'], catKey: HKCategorizer.normalize('سفر شیراز') }; const c = HKCategorizer.classify(row.desc, row); return c && c.ids[0]; });
  ok(kept === 'food', 'دستهٔ ذخیره‌شده روی ردیف (انتخاب خود کاربر) دست نخورد');

  console.log('• نمودار هزینهٔ این ماه، ماه قبل و سال');
  const chart = async (qs) => { const out = await w.page.evaluate((qs) => { try { hkAsstChainReset(); } catch (e) {} _hkAsstCtx = null; let x; qs.forEach((q) => { x = hkAsstAsk(q); }); return { tool: x.tool, args: x.cmd && x.cmd.args, data: x.data, text: x.text }; }, qs); return out; };
  for (const [qs, yms, lbl] of [[['نمودار خرج این ماه'], [ym(I, 0)], 'این ماه'], [['نمودار هزینه ماه قبل'], [ym(I, -1)], 'ماه قبل'], [['خرج این ماه چقدره؟', 'نمودارش رو بکش'], [ym(I, 0)], 'نمودارِ پاسخ قبلی']]) {
    const R = await chart(qs), e = expected(yms), items = (R.data && R.data.items) || [];
    const sumItems = items.reduce((t, x) => t + x.sum, 0), byId = {}; items.forEach((x) => { byId[x.id] = x.sum; });
    const sameCats = Object.keys(e.m).every((k) => byId[k] === e.m[k]) && Object.keys(byId).every((k) => e.m[k] === byId[k]);
    const shareOk = items.every((x) => Math.abs(x.share - x.sum / R.data.total) < 1e-9) && Math.abs(items.reduce((t, x) => t + x.share, 0) - 1) < 1e-9;
    ok(R.tool === 'insights.chart' && R.data.tab === 'expense' && R.data.total === e.tot && sumItems === e.tot, lbl + ': جمع دسته‌ها = جمع کل = جمع تراکنش‌های مبنا (' + e.tot + ')');
    ok(sameCats, lbl + ': مبلغ هر دسته با مرجع مستقل برابر است ' + JSON.stringify(byId));
    ok(shareOk, lbl + ': سهم درصدی هر دسته = مبلغ ÷ کل و جمع سهم‌ها ۱');
  }
  const Y = await chart(['کل خرج امسال چقدره؟', 'نمودارش رو بکش']);
  const eY = expected([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => [I.cy, m]));
  ok(Y.data && Y.data.by === 'month' && Y.data.total === eY.tot && Y.data.items.reduce((t, x) => t + x.sum, 0) === eY.tot, 'نمودارِ «کل خرج امسال»: ماه‌به‌ماه همان سال، جمع ' + eY.tot);
  const Inc = await chart(['نمودار درآمد این ماه']);
  const eInc = ROWS.filter((r) => r[1] === 'income' && r[0] === 0).reduce((t, r) => t + r[3], 0);
  ok(Inc.data && Inc.data.tab === 'income' && Inc.data.total === eInc, 'نمودار درآمد: فقط درآمد، جمع ' + eInc);
  ok(!w.errs.length, 'بدون خطای صفحه ' + w.errs.join('|'));
  await w.close();
  console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
})();
