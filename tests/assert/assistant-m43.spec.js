// ۱.۴.۵۴ (مأموریت ۴.۳): تست «پس از پیاده‌سازی» (نه مستقل واقعی) برای پنج تصمیم محصولی. دادهٔ ساختگی؛ oracle همین‌جا با جمع ساده از ردیف‌ها.
const F = require('../lib/assistant-core-fx.js');
let passed = 0, failed = 0, cur = '';
function ok(c, msg, extra) { if (c) passed++; else failed++; console.log('  ' + (c ? '✓' : '✗') + ' [' + cur + '] ' + msg + (c || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 360))); }
const R = (m, d, tab, desc, amt) => [1405, m, d, tab, desc, amt];
const ROWS = [
  R(5, 2, 'expense', 'اجاره', 1000000), R(5, 3, 'expense', 'مبل', 400000),
  R(6, 1, 'income', 'حقوق', 3110000), R(6, 1, 'income', 'پیتزا', 90000), R(6, 2, 'expense', 'نان', 400000), R(6, 3, 'expense', 'کافه', 300000), R(6, 4, 'expense', 'بنزین', 360000), R(6, 5, 'expense', 'پیتزا', 40000),
  R(7, 1, 'income', 'حقوق', 4300000), R(7, 2, 'expense', 'نان', 700000), R(7, 3, 'expense', 'کافه', 400000), R(7, 4, 'expense', 'بنزین', 600000), R(7, 5, 'expense', 'مبل', 500000), R(7, 6, 'expense', 'پیتزا', 100000),
  R(8, 1, 'income', 'حقوق', 5400000), R(8, 2, 'expense', 'نان', 800000), R(8, 4, 'expense', 'بنزین', 700000), R(8, 5, 'expense', 'کتاب', 1000000), R(8, 6, 'expense', 'کفش', 1000000),
  R(9, 1, 'income', 'حقوق', 8800000), R(9, 2, 'income', 'پیتزا', 500000), R(9, 2, 'expense', 'نان', 900000), R(9, 3, 'expense', 'کافه', 600000), R(9, 4, 'expense', 'بنزین', 1000000), R(9, 5, 'expense', 'مبل', 4000000), R(9, 6, 'expense', 'پیتزا', 60000), R(9, 7, 'expense', 'کتاب', 540000)
];
const SPEC = { code: 'M43111', rows: ROWS, projects: [] };
const OTHER = { code: 'M43222', rows: [R(9, 2, 'expense', 'پیتزا', 1000), R(9, 3, 'income', 'پیتزا', 2000), R(7, 2, 'expense', 'پیتزا', 3000), R(7, 3, 'income', 'پیتزا', 4000)], projects: [] };
const tot = (m, tab, f) => ROWS.filter((r) => r[1] === m && r[3] === tab && (!f || f(r))).reduce((t, r) => t + r[5], 0);
const avg3 = (m, tab) => [m - 2, m - 1, m].reduce((t, k) => t + tot(k, tab), 0) / 3;
const faD = (s) => String(s).replace(/[0-9]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'[+c]);
const mil = (n) => faD((Math.round(n / 1e5) / 10).toFixed(1).replace('.', '٫')) + ' میلیون';
const noTool = (x) => !x.tool && (!x.exec || x.exec.real === 0);
(async () => {
  const h = await F.open(); await h.load(SPEC); await h.flag(true);
  const openM = (m) => h.page.evaluate((m) => { currentYear = 1405; currentMonth = m; const k = periodKey(1405, m); periodData = JSON.parse(JSON.stringify(archive[k] || emptyPeriodData())); return currentMonth; }, m);
  const T = async (id, fn, o) => { cur = id; await h.load(o && o.spec || SPEC); await h.flag(!(o && o.off)); await h.resetNav(); await openM(o && o.open || 9); await fn(); };
  const cls = (x, row) => h.page.evaluate(([x, row]) => { const c = HKCategorizer.classify(x, row || undefined); return c ? c.ids.join('+') : null; }, [x, row || null]);
  const alias = () => h.page.evaluate(() => JSON.stringify(hkConvGet().alias || {}));

  // ===== D1: اجاره ← «سایر» (بی دسته)، نه «لوازم خانه» =====
  await T('D1a', async () => {
    for (const x of ['اجاره', 'اجاره خانه', 'اجاره خونه', 'اجاره ماهانه', 'اجاره بها', 'پول اجاره', 'قرارداد اجاره', 'رهن', 'ودیعه', 'کرایه خونه', 'پیش پرداخت اجاره']) { const c = await cls(x); ok(c === null, '«' + x + '» ← بی دسته (سایر)', c); }
    const home = [['اجاره و مبل', 'home'], ['اجاره مبل', 'home'], ['مبل', 'home'], ['اجاره ماشین', 'transport'], ['اجاره سالن', 'fun'], ['وام اجاره', 'debt']];
    for (const [x, e] of home) { const c = await cls(x); ok(c === e, '«' + x + '» همچنان ' + e, c); }
  });
  await T('D1b', async () => {
    const r = (await h.ask(['خرج مرداد به تفکیک دسته']))[0], g = {}; ((r.data && r.data.groups) || []).forEach((x) => { g[x.key] = x.sum; });
    ok(g.other === 1000000 && g.home === 400000, 'مرداد: اجاره ۱٬۰۰۰٬۰۰۰ در «سایر»، مبل ۴۰۰٬۰۰۰ در «لوازم خانه» (نه ۱٬۴۰۰٬۰۰۰ در خانه)', g);
  });
  await T('D1c', async () => {
    const id = await h.page.evaluate(() => { const c = HKCategorizer.addCustom('اجاره'); return c && c.id; });
    const c = await cls('اجاره خانه'); ok(id && c === id, 'اگر دستهٔ اختصاصی «اجاره» ساخته شده باشد همان گرفته می‌شود', [id, c]);
    await h.page.evaluate((id) => { try { HKCategorizer.removeCat(id); } catch (e) {} }, id);
    ok((await cls('اجاره خانه')) === null, 'پس از حذف آن دسته دوباره سایر', await cls('اجاره خانه'));
  });
  await T('D1d', async () => {
    await h.page.evaluate(() => HKCategorizer.learn('اجاره', ['home']));
    const c = await cls('اجاره'); ok(c === 'home', 'انتخاب خود کاربر (دیکشنری شخصی) بر قاعدهٔ پیش‌فرض مقدم است', c);
    await h.page.evaluate(() => HKCategorizer.learn('اجاره', []));
    ok((await cls('اجاره')) === null, 'پس از پاک‌کردن انتخاب کاربر دوباره سایر');
    const st = await cls('اجاره', { cats: ['home'], catKey: await h.page.evaluate(() => HKCategorizer.normalize('اجاره')) });
    ok(st === 'home', 'ردیفی که پیش‌تر «لوازم خانه» مهر شده دست‌نخورده می‌ماند (بازنویسی داده نیست)', st);
  });

  await T('D1e', async () => {
    const r = (await h.ask(['خرج اجاره مرداد']))[0];
    ok(r.args && r.args.text === 'اجاره' && !r.args.cats && r.data.sum === 1000000, '«خرج اجاره» از شرح ردیف حساب می‌شود (۱٬۰۰۰٬۰۰۰)، نه دستهٔ «لوازم خانه»', [r.args, r.data.sum]);
    const l = (await h.ask(['خرج لوازم خانه مرداد']))[0];
    ok(l.data.sum === 400000, '«خرج لوازم خانه» فقط مبل (۴۰۰٬۰۰۰) است و اجاره را شامل نمی‌شود', [l.args, l.data.sum]);
  });

  // ===== D2: advice/budget بر پایهٔ «ماه باز»؛ پیش‌بینی جدا و از «امروز» =====
  await T('D2a', async () => {
    const r = (await h.ask(['چطور کمتر خرج کنم؟']))[0];
    ok(r.tool === 'insights.advice' && r.args.year === 1405 && r.args.month === 8, 'advice با ماه باز (آبان) نه امروز (آذر)', r.args);
    ok(r.text.indexOf('منتهی به آبان ۱۴۰۵') >= 0, 'متن بازهٔ واقعی را می‌گوید', r.text.slice(0, 120));
    ok(r.text.indexOf('درآمد ' + mil(avg3(8, 'income')) + ' تومن، هزینه ' + mil(avg3(8, 'expense'))) >= 0, 'میانگین‌ها = oracle پنجرهٔ شهریور تا آبان (' + mil(avg3(8, 'income')) + ' / ' + mil(avg3(8, 'expense')) + ')', r.text.slice(0, 200));
    ok(r.text.indexOf(mil(avg3(9, 'income'))) < 0, 'پنجرهٔ آذر (امروز) در پاسخ نیست', r.text.slice(0, 200));
  }, { open: 8 });
  await T('D2b', async () => {
    const r = (await h.ask(['بودجه پیشنهاد بده']))[0];
    ok(r.tool === 'insights.budget' && r.args.anchorY === 1405 && r.args.anchorM === 8, 'بودجه با ماه باز', r.args);
    ok(r.text.indexOf('منتهی به آبان') >= 0 && r.text.indexOf(mil(avg3(8, 'income'))) >= 0, 'درآمد ماهانه = میانگین پنجرهٔ آبان', r.text.slice(0, 200));
  }, { open: 8 });
  await T('D2c', async () => {
    const r = (await h.ask(['آخر ماه چقدر خرج می‌کنم؟']))[0];
    ok(r.tool === 'insights.forecast', 'پیش‌بینی جدا از advice است و ابزار پیش‌بینی را می‌گیرد', r.tool);
    ok(r.text.indexOf(mil(tot(9, 'expense'))) >= 0 && /۳۰ روز/.test(r.text), 'پیش‌بینی بر پایهٔ «امروز» (آذر، خرج تا امروز ' + mil(tot(9, 'expense')) + ') است، نه ماه باز', r.text.slice(0, 160));
    ok(r.text.indexOf('منتهی به') < 0, 'پیش‌بینی برچسب «پایهٔ ماه باز» ندارد', r.text.slice(0, 100));
  }, { open: 8 });
  await T('D2d', async () => {
    const r = (await h.ask(['چطور کمتر خرج کنم؟']))[0];
    ok(r.args.month === 9 && r.text.indexOf('منتهی به آذر ۱۴۰۵') >= 0, 'وقتی ماه باز همان آذر است، آذر', r.args);
  }, { open: 9 });
  await T('D2e', async () => {
    await h.page.evaluate(() => { window.__cy = currentYear; currentYear = 0; });
    const r = (await h.ask(['چطور پس‌انداز کنم؟']))[0];
    await h.page.evaluate(() => { currentYear = window.__cy; });
    ok(noTool(r) && !/[۰-۹]{3}/.test(r.text.replace(/۱۴۰۵/g, '')) && /ماه بازِ برنامه/.test(r.text), 'اگر ماه باز خوانده نشود، تاریخ ساختگی و عدد ساخته نمی‌شود', r.text);
  }, { open: 8 });
  await T('D2f', async () => {
    const a = (await h.ask(['چطور کمتر خرج کنم؟']))[0], b = (await h.ask(['بودجه پیشنهاد بده']))[0];
    ok(!a.args.anchorY && !/منتهی به/.test(a.text) && !b.args.anchorY && !/منتهی به/.test(b.text), 'با کلید خاموش (Legacy): بی آرگومان ماه باز و بی برچسب', [a.args, b.args]);
  }, { open: 8, off: true });

  // ===== D3: درخواست پس‌انداز = advice؛ مبلغ/وضعیت پس‌انداز = savings =====
  for (const [id, q] of [['D3a', 'چطور پس‌انداز کنم؟'], ['D3b', 'چطوری پول کنار بذارم؟'], ['D3c', 'چطور پولامو سیو کنم؟'], ['D3d', 'چطور پولامو ذخیره کنم؟'], ['D3e', 'راهی برای پس‌انداز بهتر داری؟'], ['D3f', 'می‌خوام بیشتر کنار بذارم، چیکار کنم؟']])
    await T(id, async () => { const r = (await h.ask([q]))[0]; ok(r.tool === 'insights.advice' && r.nlu.reason === 'savings_advice', '«' + q + '» ← advice', [r.tool, r.nlu]); });
  for (const [id, q, mode] of [['D3g', 'پس‌اندازم چقدره؟', 'stock'], ['D3h', 'چقدر پس‌انداز دارم؟', 'stock'], ['D3i', 'چقدر پس‌انداز کردم؟', 'flow'], ['D3j', 'ارز و طلا چقدر دارم؟', 'stock']])
    await T(id, async () => { const r = (await h.ask([q]))[0]; ok(r.tool === 'insights.savings' && r.args.mode === mode, '«' + q + '» ← ابزار savings (' + mode + ')', [r.tool, r.args]); });
  await T('D3k', async () => {
    const r = (await h.ask(['چقدر پول دارم؟']))[0];
    ok(r.tool !== 'insights.advice' && !(r.nlu && r.nlu.reason === 'savings_advice'), 'واژهٔ «پول» به‌تنهایی advice نمی‌شود', [r.tool, r.nlu && r.nlu.reason]);
    const r2 = (await h.ask(['چطور پولمو خرج کنم؟']))[0];
    ok(!(r2.nlu && r2.nlu.reason === 'savings_advice'), '«چطور پولمو خرج کنم؟» (بی واژهٔ پس‌انداز) مسیر پس‌انداز نیست', r2.nlu && r2.nlu.reason);
    const r3 = (await h.ask(['برای ۱۰۰ میلیون پس‌انداز چند ماه طول می‌کشه؟']))[0];
    ok(r3.tool !== 'insights.advice' && !(r3.nlu && r3.nlu.reason === 'savings_advice'), 'هدف با مبلغ، advice نیست', [r3.tool, r3.nlu && r3.nlu.reason]);
  });

  // ===== D4: هم‌نام (پیتزا هم خرج هم درآمد) =====
  await T('D4a', async () => {
    const r = (await h.ask(['پیتزا آذر چقدر؟']))[0];
    ok(noTool(r) && /خرج/.test(r.text) && /درآمد/.test(r.text), 'بی فعل و قرینه و زمینه: سؤال روشن‌کننده، بی ابزار و بی حدس', r.text);
    const r2 = (await h.ask(['درآمد']))[0];
    ok(r2.data.sum === 500000 && r2.args.tab === 'income', 'پاسخ «درآمد» همان پرسش را کامل می‌کند (۵۰۰٬۰۰۰)', [r2.args, r2.data.sum]);
  });
  await T('D4b', async () => {
    const a = (await h.ask(['پیتزا آذر چقدر خریدم؟']))[0], b = (await h.ask(['پیتزا آذر چقدر فروختم؟']))[0], c = (await h.ask(['خرج پیتزا آذر']))[0];
    ok(a.args.tab === 'expense' && a.data.sum === 60000, 'فعل «خریدم» ← خرج ۶۰٬۰۰۰', [a.args, a.data.sum]);
    ok(b.args.tab === 'income' && b.data.sum === 500000, 'فعل «فروختم» ← درآمد ۵۰۰٬۰۰۰', [b.args, b.data.sum]);
    ok(c.args.tab === 'expense' && c.data.sum === 60000, 'واژهٔ صریح «خرج» ← خرج', [c.args, c.data.sum]);
  });
  await T('D4c', async () => {
    const r = await h.ask(['خرج پیتزا آذر', 'مهر چی؟']);
    ok(r[1].args.tab === 'expense' && r[1].data.sum === tot(7, 'expense', (x) => x[4] === 'پیتزا'), 'زمینهٔ قبلی که نوع را صریح کرده حفظ می‌شود (مهر: ۱۰۰٬۰۰۰ خرج، نه ۱۰۰٬۰۰۰+درآمد)', [r[1].args, r[1].data.sum]);
  });
  await T('D4d', async () => {
    await h.ask(['خرج پیتزا آذر']);
    await h.load(OTHER); await h.flag(true);
    const r = (await h.ask(['پیتزا مهر چقدر؟']))[0];
    ok(noTool(r) && /خرج/.test(r.text) && /درآمد/.test(r.text), 'دو فضای داده/کاربر: نوع «خرج» فضای اول به فضای دوم منتقل نمی‌شود، دوباره می‌پرسد', r.text);
  });
  await T('D4e', async () => {
    const r = (await h.ask(['نمودار پیتزا مهر']))[0];
    ok(noTool(r) && /خرج/.test(r.text) && /درآمد/.test(r.text), 'درخواست نمودار هم‌نام هم بی حدس می‌پرسد', r.text);
  });

  // ===== D5: حفظ واژهٔ ناشناخته و معنای تأییدشده در همان گفتگو =====
  await T('D5a', async () => {
    const r = await h.ask(['خرج سیگار آذر', 'مهر چطور؟', 'کافه', 'آبان چی؟', 'آذر چی؟', 'سیگار شهریور']);
    ok(noTool(r[0]) && /سیگار/.test(r[0].text), 'واژهٔ ناشناخته: می‌پرسد و اجرا نمی‌کند', r[0].text);
    ok(noTool(r[1]) && /سیگار/.test(r[1].text) && /مهر/.test(r[1].text) && r[1].route === 'clarification', 'تغییر ماه در میانهٔ پرسش: واژه و پرسش می‌ماند، چیزی اجرا نمی‌شود', [r[1].route, r[1].text]);
    ok(r[2].args && r[2].args.text === 'کافه' && r[2].args.month === 7 && r[2].args.tab === 'expense' && r[2].data.sum === tot(7, 'expense', (x) => x[4] === 'کافه'), 'پس از توضیح، با ماهِ تازه (مهر) اجرا می‌شود: ۴۰۰٬۰۰۰', [r[2].args, r[2].data.sum]);
    ok(r[3].args.text === 'کافه' && r[3].args.month === 8 && r[3].data.sum === 0 && r[3].data.count === 0, 'آبان: نتیجهٔ صفر است ولی واژهٔ تأییدشده می‌ماند', [r[3].args, r[3].data]);
    ok(r[4].args.text === 'کافه' && r[4].args.month === 9 && r[4].data.sum === tot(9, 'expense', (x) => x[4] === 'کافه'), 'پس از نتیجهٔ صفر هم آذر درست و همان واژه (۶۰۰٬۰۰۰)', [r[4].args, r[4].data.sum]);
    ok(r[5].args.text === 'کافه' && r[5].args.month === 6 && r[5].data.sum === tot(6, 'expense', (x) => x[4] === 'کافه'), 'همان واژهٔ ناشناخته دوباره در همان گفتگو: معنای تأییدشده، بی پرسش مجدد (۳۰۰٬۰۰۰)', [r[5].args, r[5].data.sum]);
  });
  await T('D5b', async () => {
    await h.ask(['خرج سیگار آذر', 'کافه']);
    ok(/سیگار/.test(await alias()), 'معنا در حافظهٔ همین گفتگو ثبت شد', await alias());
    await h.load(OTHER); await h.flag(true);
    ok((await alias()) === '{}', 'با تغییر فضای داده/کاربر حافظهٔ معنا پاک می‌شود', await alias());
    const r = (await h.ask(['خرج سیگار آذر']))[0];
    ok(noTool(r) && /سیگار/.test(r.text), 'در فضای دیگر «سیگار» دوباره ناشناخته است و می‌پرسد', r.text);
  });
  await T('D5c', async () => {
    const r = await h.ask(['خرج سیگار آذر', 'همه خرج‌ها رو حذف کن']);
    ok(r[1].route === 'write_operation' && noTool(r[1]) && (await alias()) === '{}', 'متن آزاد به‌عنوان دستور اجرا نمی‌شود و معنایی ثبت نمی‌شود', [r[1].route, await alias()]);
  });
  await T('D5d', async () => {
    const r = await h.ask(['خرج سیگار آذر', 'قلیان']);
    ok(noTool(r[1]) && (await alias()) === '{}', 'پاسخ که خودش ناشناخته است: اجرا و ثبت معنا ندارد، دوباره می‌پرسد', [r[1].text, await alias()]);
  });
  await T('D5e', async () => {
    const r = await h.ask(['خرج سیگار آذر', 'سلام', 'مهر', 'کافه']);
    ok(r[1].route === 'conversation' && r[3].args && r[3].args.text === 'کافه' && r[3].args.month === 7, 'گپ میانی پرسش را نمی‌بندد؛ تغییر ماه و توضیح بعدی کامل می‌شود', [r[1].route, r[3].args]);
  });
  ok(h.net.length === 0, 'صفر درخواست شبکه', h.net.slice(0, 3)); ok(h.errs.length === 0, 'بی خطای صفحه', h.errs);
  console.log('\nassistant-m43: ' + passed + ' passed, ' + failed + ' failed');
  await h.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
