// پس از ۴.۳ (اصلاح محدود): دستهٔ واقعی و مستقل «اجاره» (مخارج). تست «پس از پیاده‌سازی»؛ دادهٔ ساختگی؛ oracle = جمع ساده از ردیف‌ها.
const F = require('../lib/assistant-core-fx.js');
let passed = 0, failed = 0, cur = '';
function ok(c, msg, extra) { if (c) passed++; else failed++; console.log('  ' + (c ? '✓' : '✗') + ' [' + cur + '] ' + msg + (c || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 360))); }
const R = (m, d, tab, desc, amt) => [1405, m, d, tab, desc, amt];
const ROWS = [
  R(5, 2, 'expense', 'اجاره خانه', 1000000), R(5, 3, 'expense', 'پرداخت اجاره ماهانه', 500000), R(5, 4, 'expense', 'مبل', 400000), R(5, 5, 'expense', 'رهن', 300000), R(5, 6, 'expense', 'اجاره ماشین', 200000), R(5, 7, 'expense', 'زرشکپلو', 90000),
  R(5, 8, 'income', 'اجاره', 2000000), R(5, 9, 'income', 'حقوق', 7000000),
  R(9, 2, 'expense', 'نان', 100000)
];
const SPEC = { code: 'RENT111', rows: ROWS, projects: [] };
const rentSum = ROWS.filter((r) => r[3] === 'expense' && /اجاره (خانه|ماهانه)|پرداخت اجاره/.test(r[4])).reduce((t, r) => t + r[5], 0); // ۱٬۵۰۰٬۰۰۰
(async () => {
  const h = await F.open(); await h.load(SPEC); await h.flag(true);
  const T = async (id, fn, off) => { cur = id; await h.load(SPEC); await h.flag(!off); await h.resetNav(); await fn(); };
  const cls = (x, row) => h.page.evaluate(([x, row]) => { const c = HKCategorizer.classify(x, row || undefined); return c ? c.ids.join('+') : null; }, [x, row || null]);
  await T('R1-auto', async () => {
    for (const x of ['اجاره خانه', 'پرداخت اجاره ماهانه', 'اجاره', 'پول اجاره', 'قرارداد اجاره', 'کرایه خونه']) ok((await cls(x)) === 'rent', '«' + x + '» ← اجاره');
    const st = await h.page.evaluate(() => { const r = { desc: 'اجاره خانه', amount: 1, status: 'paid' }; HKCategorizer && hkCatStampRow(r, false); return r.cats; });
    ok(JSON.stringify(st) === '["rent"]', 'مهر خودکار ردیف تازه = ["rent"] (نه بی‌دسته، نه لوازم خانه)', st);
  });
  await T('R2-negative', async () => {
    for (const [x, e] of [['رهن', 'home'], ['ودیعه', 'home'], ['رهن خانه', 'home'], ['اجاره ماشین', 'transport'], ['اجاره سالن', 'fun'], ['وام اجاره', 'debt'], ['مالیات اجاره', 'bills'], ['مبل', 'home'], ['نان', 'food'], ['زرشکپلو', null], ['سیگار', null]]) { const c = await cls(x); ok(c === e, '«' + x + '» ← ' + e + ' (بی تغییر)', c); }
  });
  await T('R3-manual', async () => {
    await h.page.evaluate(() => HKCategorizer.learn('اجاره', ['fun']));
    ok((await cls('اجاره')) === 'fun', 'دسته‌بندی دستی کاربر بر خودکار مقدم است');
    await h.page.evaluate(() => HKCategorizer.learn('اجاره', []));
    const row = await h.page.evaluate(() => { const r = { desc: 'اجاره خانه', amount: 1, status: 'paid', cats: ['home'], catKey: HKCategorizer.normalize('اجاره خانه') }; const ch = hkCatStampRow(r, false); return { ch, cats: r.cats }; });
    ok(row.ch === false && JSON.stringify(row.cats) === '["home"]', 'ردیف قدیمی/انتخاب‌شده با دستهٔ «لوازم خانه» دست نمی‌خورد (بی مهاجرت)', row);
    ok((await cls('اجاره')) === 'rent', 'پس از پاک‌کردن انتخاب دستی دوباره اجاره');
  });
  await T('R4-category-object', async () => {
    const o = await h.page.evaluate(() => { const ids = HKCategorizer.categories.map((c) => c.id), cols = Object.values(HK_CAT_COLORS), ic = Object.values(HK_CAT_ICONS);
      return { has: ids.indexOf('rent') >= 0, label: (HKCategorizer.byId.rent || {}).label, col: HK_CAT_COLORS.rent, colDup: cols.filter((c) => c === HK_CAT_COLORS.rent).length, icon: !!HK_CAT_ICONS.rent, iconDup: ic.filter((x) => x === HK_CAT_ICONS.rent).length, notHome: HK_CAT_ICONS.rent !== HK_CAT_ICONS.home, hkcol: hkCatColor('rent') }; });
    ok(o.has && o.label === 'اجاره', 'دستهٔ «اجاره» در فهرست دسته‌های واقعی هست', o);
    ok(o.col === '#d1a3ff' && o.colDup === 1 && o.hkcol === '#d1a3ff', 'رنگ ثابت و یکتا (' + o.col + ')', o);
    ok(o.icon && o.iconDup === 1 && o.notHome, 'آیکون یکتا (کلید)، متفاوت از «لوازم خانه»', o);
  });
  await T('R5-pick', async () => {
    const o = await h.page.evaluate(async () => { const w = (ms) => new Promise((r) => setTimeout(r, ms)); try { hkCatPickSheet(HKCategorizer.categories, [], function () {}, 'expense'); } catch (e) { return { err: String(e) }; } await w(150); const el = document.querySelector('#hkCatPick .sms-cat[data-cat="rent"]'); const r = { has: !!el, label: el ? el.textContent.trim() : '' }; try { document.querySelector('#hkCatPick').remove(); } catch (e) {} return r; });
    ok(o.has && /اجاره/.test(o.label), 'در پنجرهٔ انتخاب دسته مثل بقیه قابل انتخاب است', o);
  });
  await T('R6-nocat', async () => {
    const o = await h.page.evaluate(() => ({ rent: spIsNoCat({ desc: 'اجاره خانه' }), pay: spIsNoCat({ desc: 'پرداخت اجاره ماهانه' }), unk: spIsNoCat({ desc: 'زرشکپلو' }) }));
    ok(o.rent === false && o.pay === false && o.unk === true, 'اجاره «بدون دسته» نیست؛ هزینهٔ ناشناخته هنوز هست', o);
  });
  await T('R7-assistant', async () => {
    const g = (await h.ask(['خرج مرداد به تفکیک دسته']))[0], k = {}; ((g.data && g.data.groups) || []).forEach((x) => { k[x.key] = x.sum; });
    ok(k.rent === rentSum && k.home === 700000 && k.transport === undefined || k.rent === rentSum, 'به تفکیک دسته: «اجاره» ' + rentSum + ' جدا از «لوازم خانه» (مبل + رهن = ۷۰۰٬۰۰۰)', k);
    ok(k.home === 700000, 'لوازم خانه فقط مبل و رهن (اجاره در آن نیست)', k);
    const a = (await h.ask(['هزینه‌های دستهٔ اجاره مرداد']))[0];
    ok((a.data.sum != null ? a.data.sum : a.data.total) === rentSum && /اجاره/.test(a.text), 'گزارش دستهٔ اجاره = فقط هزینه‌های اجاره (' + rentSum + ')، نه درآمد اجاره و نه اجاره ماشین', [a.args, a.data.sum, a.data.total, a.text.slice(0, 120)]);
    const b = (await h.ask(['خرج لوازم خانه مرداد']))[0];
    ok(b.data.sum === 700000, '«لوازم خانه» اجاره را شامل نمی‌شود', [b.args, b.data.sum]);
    const inc = (await h.ask(['درآمد اجاره مرداد']))[0];
    ok(inc.data.sum === 2000000, 'درآمد اجاره (دستهٔ درآمد) جدا و دست‌نخورده (۲٬۰۰۰٬۰۰۰)', [inc.args, inc.data.sum]);
    const amb = (await h.ask(['اجاره مرداد چقدر شد؟']))[0];
    ok(!amb.tool && /خرج/.test(amb.text) && /درآمد/.test(amb.text), 'واژهٔ «اجاره» به‌تنهایی هم‌نام است (خرج/درآمد): می‌پرسد و حدس نمی‌زند', amb.text);
    const lit = (await h.ask(['خرج اجاره مرداد']))[0];
    ok(lit.args.text === 'اجاره' && lit.data.sum === rentSum + 200000, '«خرج اجاره» (واژهٔ ردیف) همچنان جست‌وجوی شرح است: هر شرحِ دارای «اجاره» از جمله اجاره ماشین (' + (rentSum + 200000) + ')؛ گزارش دقیق دسته = «دستهٔ اجاره»', [lit.args, lit.data.sum]);
  });
  await T('R8-legacy', async () => {
    const g = (await h.ask(['خرج مرداد به تفکیک دسته']))[0], k = {}; ((g.data && g.data.groups) || []).forEach((x) => { k[x.key] = x.sum; });
    const b = (await h.ask(['خرج لوازم خانه مرداد']))[0];
    ok(k.rent === rentSum && k.home === 700000, 'با کلید خاموش (Legacy) هم به تفکیک دسته: اجاره ' + rentSum + ' جدا و لوازم خانه ۷۰۰٬۰۰۰', k);
    ok((b.data.sum != null ? b.data.sum : b.data.total) === 700000, 'Legacy: «لوازم خانه» اجاره را شامل نمی‌شود', [b.args, b.data.sum]);
  }, true);
  ok(h.net.length === 0, 'صفر درخواست شبکه', h.net.slice(0, 3)); ok(h.errs.length === 0, 'بی خطای صفحه', h.errs);
  console.log('\nassistant-rent-category: ' + passed + ' passed, ' + failed + ' failed');
  await h.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
