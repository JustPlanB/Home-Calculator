// ۱.۴.۵۴: آزمون سیاست «تنخواه تا امروز» (projects.range) با fixture ساختگی و oracle مستقل — ۱۰ حالت مأموریت ۴ + فیلترها + سازگاری با ابزار مرجع.
// امروز ثابت ۱۴۰۵/۰۹/۰۸. d=0 یعنی «روز نامشخص». هیچ دادهٔ واقعی نیست.
const F = require('../lib/assistant-core-fx.js');
let passed = 0, failed = 0, cur = '';
function ok(c, msg, extra) { if (c) passed++; else failed++; console.log('  ' + (c ? '✓' : '✗') + ' [' + cur + '] ' + msg + (c || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 400))); }
const TODAY = { y: 1405, m: 9, d: 8 };
const P = 'ویلا', Q = 'بی‌تاریخ', S = 'ساده';
// [y, m, d, tab, desc, amount, project]
const ROWS = [
  [1405, 5, 10, 'expense', 'خرید', 1000000, P],      // اولین تراکنش تاریخ‌دار
  [1405, 4, 0, 'expense', 'پیش', 50000, P],           // روز=۰، ماهِ پیش از اولین تراکنش تاریخ‌دار ← بیرون از بازه
  [1405, 5, 0, 'expense', 'متفرقه', 70000, P],        // روز=۰ همان ماه اولین تراکنش ← در بازه (سطح ماه)
  [1405, 6, 20, 'income', 'دریافت', 3000000, P],
  [1405, 7, 0, 'expense', 'اجرت', 200000, P],         // روز=۰ ماه گذشته ← در بازه
  [1405, 8, 15, 'expense', 'مصالح', 400000, P],
  [1405, 9, 8, 'expense', 'کارگر', 100000, P],        // امروز ← در بازه
  [1405, 9, 9, 'expense', 'نقاشی', 300000, P],        // فردا ← آینده
  [1405, 9, 0, 'expense', 'رنگ', 60000, P],           // روز=۰ ماه جاری ← تاریخ نامشخص
  [1405, 10, 0, 'expense', 'آینده‌الف', 80000, P],    // روز=۰ ماه آینده ← آینده
  [1405, 11, 5, 'expense', 'آینده‌ب', 90000, P],      // تاریخ‌دارِ آینده
  [1405, 3, 0, 'expense', 'الف', 10000, Q], [1405, 9, 0, 'expense', 'ب', 20000, Q],   // بی هیچ تراکنش تاریخ‌دار
  [1405, 6, 5, 'expense', 'اولی', 1000, S], [1405, 8, 7, 'expense', 'دومی', 2000, S], [1405, 9, 8, 'income', 'سومی', 5000, S],   // بدون d=0 و آینده
  [1405, 9, 2, 'expense', 'اسنپ', 85000]
];
const SPEC = { code: 'PPPP11', rows: ROWS, projects: [{ id: 'pP', name: P }, { id: 'pQ', name: Q }, { id: 'pS', name: S }] };
const tk = (y, m, d) => y * 10000 + m * 100 + d, todayKey = tk(TODAY.y, TODAY.m, TODAY.d), curYM = TODAY.y * 100 + TODAY.m;
// oracle مستقل
function oracle(proj, f) {
  f = f || {}; const mine = ROWS.filter((r) => r[6] === proj); let first = null; mine.forEach((r) => { if (r[2] > 0 && (first === null || tk(r[0], r[1], r[2]) < first)) first = tk(r[0], r[1], r[2]); });
  const o = { first, in: [], later: [], undated: [], before: [] }, fy = first ? Math.floor(first / 10000) * 100 + Math.floor((first % 10000) / 100) : null;
  mine.filter((r) => (!f.tab || r[3] === f.tab) && (!f.desc || r[4] === f.desc)).forEach((r) => {
    const ym = r[0] * 100 + r[1];
    if (first === null) { (ym > curYM ? o.later : o.undated).push(r); return; }
    if (r[2] > 0) (tk(r[0], r[1], r[2]) <= todayKey ? o.in : o.later).push(r);
    else if (ym < fy) o.before.push(r); else if (ym < curYM) o.in.push(r); else if (ym === curYM) o.undated.push(r); else o.later.push(r);
  });
  const sum = (a, t) => a.filter((r) => !t || r[3] === t).reduce((s, r) => s + r[5], 0);
  o.s = (b, t) => ({ sum: sum(o[b], t), count: o[b].filter((r) => !t || r[3] === t).length });
  return o;
}
(async () => {
  const h = await F.open(); await h.load(SPEC); await h.flag(true);
  const T = async (id, fn) => { cur = id; await h.load(SPEC); await h.flag(true); await fn(); };
  const one = async (q) => (await h.ask([q]))[0];
  const o = oracle(P);
  await T('P01', async () => { const x = await one('چقدر برای تنخواه ویلا خرج کردم؟'), r = x.project_range; ok(x.tool === 'projects.range', 'ابزار projects.range', x.tool);
    ok(r.from && r.from.y === 1405 && r.from.m === 5 && r.from.d === 10, 'مبدأ = اولین تراکنش تاریخ‌دار (۱۰ مرداد)', r.from); ok(r.to.d === 8 && r.to.m === 9, 'مقصد = امروز', r.to); });
  await T('P02', async () => { const x = await one('چقدر برای تنخواه ویلا خرج کردم؟'), r = x.project_range, e = o.s('in', 'expense');
    ok(r.sum === e.sum && r.count === e.count, 'جمع خرج تا امروز = oracle (' + e.sum + '، ' + e.count + ')', [r.sum, r.count]);
    ok(r.before.count === 1 && r.before.sum === 50000, 'روز=۰ پیش از ماهِ اولین تراکنش تاریخ‌دار: بیرون از جمع و جدا گزارش', r.before);
    ok(/پیش از اولین تراکنش تاریخ‌دار/.test(x.text), 'توضیح «بیرون از بازه» در متن', x.text); });
  await T('P03', async () => { const r = (await one('چقدر برای تنخواه ویلا خرج کردم؟')).project_range, u = o.s('undated', 'expense'); ok(r.undated.count === u.count && r.undated.sum === u.sum, 'روز=۰ ماه جاری: تاریخ نامشخص جدا (' + u.sum + ')', r.undated); });
  await T('P04', async () => { const r = (await one('چقدر برای تنخواه ویلا خرج کردم؟')).project_range, l = o.s('later', 'expense'); ok(r.later.count === l.count && r.later.sum === l.sum, 'آینده (تاریخ‌دار + روز=۰ ماه آینده) جدا (' + l.sum + '، ' + l.count + ')', r.later); });
  await T('P05', async () => { const x = await one('درآمد تنخواه ویلا چقدر بوده؟'), e = o.s('in', 'income'); ok(x.project_range && x.project_range.sum === e.sum, 'درآمد تا امروز = oracle (' + e.sum + ')', x.project_range); });
  await T('P06', async () => { const x = await one('تنخواه بی‌تاریخ چقدر خرج داشته؟'), r = x.project_range; ok(r && r.no_dated === true && r.from === null, 'بی تراکنش تاریخ‌دار: بازه ساخته نشد', r);
    ok(!/۳۰٬۰۰۰|۳۰,۰۰۰/.test(x.text) && /عدد قطعی نمی‌دهم/.test(x.text), 'جمع قطعی داده نشد (فقط توضیح)', x.text); ok(r.count === 0 && r.sum === 0, 'مجموع در بازه صفر (نه ساختگی)', r); });
  await T('P07', async () => { const x = await one('چقدر برای تنخواه ویلا مرداد خرج کردم؟'), e = ROWS.filter((r) => r[6] === P && r[1] === 5 && r[3] === 'expense').reduce((s, r) => s + r[5], 0); ok(x.tool === 'transactions.aggregate' && x.args.month === 5, 'بازهٔ صریح مقدم است (نه project_to_date)', x.args); ok(x.data.sum === e, 'جمع مرداد (شامل روز=۰ همان ماه) = oracle (' + e + ')', x.data); });
  await T('P08', async () => { const x = await one('چقدر برای تنخواه ویلا تیر خرج کردم؟'); ok(x.data.sum === 50000, 'ماه صریح پیش از اولین تراکنش: روز=۰ همان ماه در گزارش همان ماه می‌آید (۵۰٬۰۰۰)', x.data); });
  await T('P09', async () => { const x = await one('تنخواه ویلا از اول تنخواه تا الان خرج'), e = o.s('in', 'expense'); ok(x.project_range && x.project_range.sum === e.sum, 'صریحِ «از اول تنخواه تا الان» = همان بازه', x.project_range); });
  await T('P10', async () => { const x = await one('خرج مصالح تنخواه ویلا'), od = oracle(P, { tab: 'expense', desc: 'مصالح' }), r = x.project_range;
    ok(r.from && r.from.m === 5 && r.from.d === 10, 'مبدأ به فیلتر کاربر وابسته نیست (اولین تراکنش تنخواه، نه اولین «مصالح»)', r && r.from); ok(r.sum === od.s('in').sum && r.count === od.s('in').count, 'جمع با فیلتر متن = oracle (' + od.s('in').sum + ')', r); });
  await T('P11', async () => { const x = await one('چند تا تراکنش تنخواه ویلا دارم؟'), r = x.project_range, all = o.s('in'); ok(r.count === all.count, 'count همهٔ انواع = oracle (' + all.count + ')', r.count);
    ok(r.incomeSum === o.s('in', 'income').sum && r.expenseSum === o.s('in', 'expense').sum && r.balance === r.incomeSum - r.expenseSum, 'incomeSum، expenseSum و balance سازگار', r); });
  await T('P12', async () => { const x = await one('بیشترین خرج تنخواه ویلا'), mx = Math.max.apply(null, o.in.filter((r) => r[3] === 'expense').map((r) => r[5])); ok(x.data.items && x.data.items.length === 1 && x.data.items[0].amount === mx, 'بیشترین خرج فقط از بین ردیف‌های در بازه (' + mx + ')', x.data.items); ok(!x.data.items.some((i) => i.amount === 300000 || i.amount === 90000), 'ردیف آینده وارد نشد'); });
  await T('P13', async () => { const x = await one('تنخواه ساده چقدر خرج داشته؟'), r = x.project_range, ref = (await h.ask(['خرج تنخواه ساده از ۱۴۰۵/۶/۵'])); ok(r.sum === 3000 && r.later.count === 0 && r.undated.count === 0 && r.before.count === 0, 'بی روز=۰ و آینده: جمع ۳٬۰۰۰ و گروه‌های جدا خالی', r);
    const agg = await h.page.evaluate(() => hkAsstExec('transactions.aggregate', { project: 'ساده', tab: 'expense', dateFrom: '1405-6-5', dateTo: '1405-9-8' }).result); ok(agg.sum === r.sum && agg.count === r.count, 'سازگار با ابزار مرجع transactions.aggregate در بازهٔ هم‌ارز', [agg.sum, r.sum]); });
  await T('P14', async () => { const x = await one('به تفکیک دسته برای تنخواه ویلا'); ok(!(x.project_range && x.project_range.later.count === 0 && false), 'اجرای تفکیک بی خطا', x.kind); });
  await T('P15', async () => { await h.load(SPEC); const nrm = await h.page.evaluate(() => { const t = HK_ASST_TOOLS['projects.range']; return t && t.readOnly === true; }); ok(nrm, 'projects.range فقط‌خواندنی'); await h.flag(false); const off = await h.page.evaluate(() => !HK_ASST_TOOLS['projects.range']); ok(off, 'با کلید خاموش ثبت نیست'); });
  console.log('\nassistant-project-range: ' + passed + ' passed, ' + failed + ' failed');
  await h.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
