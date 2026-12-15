// ۱.۴.۵۴ (مأموریت ۴.۱): تست‌های «پس از پیاده‌سازی» (نه مستقل واقعی) برای بستن موارد باز: قرارداد tab، پنج نوبت مجموعهٔ مستقل. دادهٔ ساختگی؛ oracle همین‌جا و بی‌کمک کد دستیار.
const F = require('../lib/assistant-core-fx.js');
let passed = 0, failed = 0, cur = '';
function ok(c, msg, extra) { if (c) passed++; else failed++; console.log('  ' + (c ? '✓' : '✗') + ' [' + cur + '] ' + msg + (c || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 420))); }
const R = (y, m, d, tab, desc, amt, proj) => [y, m, d, tab, desc, amt].concat(proj ? [proj] : []);
const ROWS = [
  // آذر (ماه باز): خرج‌های بزرگ برای «N تای اول»
  R(1405, 9, 2, 'expense', 'مبل', 900000), R(1405, 9, 3, 'expense', 'کتاب', 700000), R(1405, 9, 4, 'expense', 'کفش', 500000), R(1405, 9, 5, 'expense', 'بنزین', 300000),
  R(1405, 9, 6, 'expense', 'نان', 200000), R(1405, 9, 7, 'expense', 'کافه', 100000), R(1405, 9, 7, 'expense', 'پیتزا', 60000), R(1405, 9, 4, 'income', 'پیتزا', 500000), R(1405, 9, 1, 'income', 'حقوق', 6000000),
  // آبان: بنزین فقط در خرج
  R(1405, 8, 3, 'expense', 'بنزین', 400000), R(1405, 8, 4, 'expense', 'نان', 30000), R(1405, 8, 5, 'income', 'حقوق', 5000000),
  // مهر
  R(1405, 7, 3, 'expense', 'نان', 25000), R(1405, 7, 5, 'income', 'حقوق', 3000000),
  // شهریور: پیتزا در هر دو نوع
  R(1405, 6, 3, 'expense', 'پیتزا', 40000), R(1405, 6, 4, 'income', 'پیتزا', 90000),
  // تنخواه‌ها
  R(1405, 7, 8, 'income', 'پیش‌پرداخت', 2000000, 'آلفا'), R(1405, 7, 9, 'expense', 'مصالح', 800000, 'آلفا'), R(1405, 7, 10, 'expense', 'دستمزد', 300000, 'بتا')
];
const SPEC = { code: 'M41111', rows: ROWS, projects: [{ id: 'pA', name: 'آلفا' }, { id: 'pB', name: 'بتا' }] };
const sum = (f) => ROWS.filter(f).reduce((t, x) => t + x[5], 0);
const faD = (s) => String(s).replace(/[0-9]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'[+c]);
const fm = (n) => (n < 0 ? '−' : '') + faD(Math.abs(n).toLocaleString('en-US'));
const noTool = (x) => !x.tool && (!x.exec || x.exec.real === 0);
const monthSum = (m, tab) => sum((x) => x[1] === m && x[3] === tab);
(async () => {
  const h = await F.open(); await h.load(SPEC); await h.flag(true);
  const T = async (id, fn, off) => { cur = id; await h.load(SPEC); await h.flag(!off); await h.resetNav(); await fn(); };
  // ---- u2: «N تای اول» = N ردیف نمایش‌داده‌شده
  await T('U2a', async () => {
    const top = ROWS.filter((x) => x[1] === 9 && x[3] === 'expense').map((x) => x[5]).sort((a, b) => b - a), top5 = top.slice(0, 5), s5 = top5.reduce((a, b) => a + b, 0);
    const r = (await h.ask(['پنج تا از بزرگ‌ترین هزینه‌هام رو نشون بده']))[0];
    ok(r.tool === 'transactions.search' && r.args.limit === 5 && r.args.sort === 'amountDesc' && r.args.tab === 'expense', 'ابزار جست‌وجوی نزولی با limit=5 و نوع خرج', r.args);
    ok(r.data.items.length === 5 && r.data.items.map((i) => i.amount).join() === top5.join(), 'پنج ردیف بزرگ به ترتیب نزولی = oracle', r.data.items);
    ok(r.data.total === s5, 'total = جمع همان پنج ردیف (' + s5 + ')، نه جمع همهٔ ردیف‌های مطابق', r.data.total);
    ok(r.data.count === top.length, 'count هنوز تعداد کل مطابق است (برای «فقط ۵ مورد از ۷»)', r.data.count);
    ok(r.text.indexOf(fm(s5)) >= 0 && r.text.indexOf(fm(top.reduce((a, b) => a + b, 0))) < 0 && /۵ تا از بزرگ‌ترین خرج‌ها/.test(r.text), 'متن جمع پنج ردیف را می‌گوید و جمع کل را نه', r.text);
  });
  await T('U2b', async () => {
    const r = (await h.ask(['۳ تا کمترین خرج آذر']))[0], low = ROWS.filter((x) => x[1] === 9 && x[3] === 'expense').map((x) => x[5]).sort((a, b) => a - b).slice(0, 3);
    ok(r.data.items.map((i) => i.amount).join() === low.join() && r.data.total === low.reduce((a, b) => a + b, 0), 'کمترین‌ها: ردیف‌ها و جمع = oracle', [r.data.items, r.data.total]);
  });
  await T('U2c', async () => {
    const r = (await h.ask(['بیشترین خرج آذر']))[0];
    ok(r.data.items.length === 1 && r.data.items[0].amount === 900000 && /۹۰۰,۰۰۰/.test(r.text), 'تک‌ردیفی (بیشترین) بی‌تغییر', r.text);
  });
  await T('U2d', async () => {
    const r = (await h.ask(['خرج آذر رو لیست کن']))[0], all = monthSum(9, 'expense');
    ok(r.tool === 'transactions.search' && r.data.total === all && !/تا از/.test(r.text), 'فهرست بی‌شمارش (بی N) بی‌تغییر: جمع همهٔ ردیف‌ها', [r.data.total, r.text]);
  });
  // ---- u3: مقایسه و «نمودارش کن»
  await T('U3a', async () => {
    const r = await h.ask(['درآمد و هزینه مهر و آبان رو مقایسه کن', 'نمودارش کن']);
    const a = { income: monthSum(7, 'income'), expense: monthSum(7, 'expense') }, b = { income: monthSum(8, 'income'), expense: monthSum(8, 'expense') };
    ok(r[0].tool === 'reports.compare' && !r[0].args.tab && r[0].data.a.incomeSum === a.income && r[0].data.a.expenseSum === a.expense && r[0].data.b.incomeSum === b.income && r[0].data.b.expenseSum === b.expense, 'مقایسهٔ مهر و آبان، هر دو نوع = oracle', r[0].data);
    ok(r[1].tool === 'reports.compare' && r[1].args.a.month === 7 && r[1].args.b.month === 8 && !r[1].args.tab, 'نمودارش کن: همان مقایسه (همان دو ماه و بی نوع)، نه درخواست مستقل', r[1].args);
    ok(r[1].data.a.incomeSum === a.income && r[1].data.b.expenseSum === b.expense, 'عددهای نوبت دوم = همان مقایسه', r[1].data);
    ok(/نمودار مقایسهٔ دو ماه هنوز ندارم/.test(r[1].text) && r[1].text.indexOf(fm(a.income)) >= 0 && r[1].tool !== 'insights.chart', 'نبودنِ نمودار مقایسه‌ای صادقانه گفته می‌شود و نمودار نادرست ساخته نمی‌شود', r[1].text);
    ok(!/نمودار مقایسهٔ دو ماه/.test(r[0].text), 'نوبت اول (بی درخواست نمودار) بی‌یادداشت', r[0].text);
  });
  await T('U3b', async () => {
    const r = (await h.ask(['نمودارش کن']))[0];
    ok(r.tool !== 'reports.compare' && !/نمودار مقایسهٔ دو ماه/.test(r.text), 'بی مقایسهٔ قبلی، «نمودارش کن» مقایسه نمی‌سازد', [r.tool, r.text]);
  });
  // ---- u8: مانده تنخواه‌ها
  await T('U8a', async () => {
    const A = sum((x) => x[6] === 'آلفا' && x[3] === 'income') - sum((x) => x[6] === 'آلفا' && x[3] === 'expense'), B = sum((x) => x[6] === 'بتا' && x[3] === 'income') - sum((x) => x[6] === 'بتا' && x[3] === 'expense');
    const r = (await h.ask(['ماندهٔ تنخواه‌ها چقدره؟']))[0];
    ok(r.tool === 'projects.list' && A === 1200000 && B === -300000, 'oracle: آلفا ۱٬۲۰۰٬۰۰۰ و بتا −۳۰۰٬۰۰۰', [A, B]);
    ok(r.text.indexOf(fm(A)) >= 0 && r.text.indexOf(fm(B)) >= 0 && r.text.indexOf(fm(A + B)) >= 0 && /مانده/.test(r.text), 'مانده هر تنخواه و جمع مانده (' + (A + B) + ') گفته می‌شود', r.text);
    ok(!/تا تنخواه داری/.test(r.text), 'فقط فهرست تعداد/درآمد/هزینه نیست (مانده با تعداد تنخواه‌ها اشتباه گرفته نشده)', r.text);
  });
  await T('U8b', async () => {
    const r = (await h.ask(['فهرست تنخواه‌ها']))[0];
    ok(/تا تنخواه داری/.test(r.text), 'فهرست تنخواه‌ها (بی «مانده») بی‌تغییر', r.text);
  });
  await T('U8c', async () => {
    const r = (await h.ask(['مانده تنخواه آلفا']))[0];
    ok(r.tool === 'projects.summary', 'مانده یک تنخواهٔ مشخص همچنان ابزار خلاصهٔ همان تنخواه', [r.tool, r.text]);
  });
  // ---- u15: چرا این سؤال را می‌پرسی؟
  await T('U15a', async () => {
    const r = await h.ask(['فروختم', 'چرا این سؤال رو از من می‌پرسی؟']);
    ok(r[1].route === 'conversation' && noTool(r[1]) && !/کامل نفهمیدم|منظورت از «/.test(r[1].text) && /حدس نزنم|نمی‌خوام حدس/.test(r[1].text), 'توضیحِ علت پرسش؛ نه تکرار پرسش و نه اجرای مالی', [r[1].route, r[1].text]);
  });
  await T('U15b', async () => {
    const r = await h.ask(['خرج کفی آذر', 'چرا این سؤال رو از من می‌پرسی؟', 'کافه']);
    ok(r[0].route === 'clarification' || noTool(r[0]), 'پرسش روشن‌کننده بی ابزار', r[0].route);
    ok(r[1].route === 'conversation' && noTool(r[1]) && /خرج کفی آذر/.test(r[1].text), 'علت پرسش را با نقل همان پرسشِ در انتظار می‌گوید', r[1].text);
    ok(r[2].args && r[2].args.text === 'کافه' && r[2].args.month === 9, 'پرسش در انتظار حفظ شده و پاسخ بعدی کامل می‌شود', [r[2].route, r[2].args]);
  });
  await T('U15c', async () => {
    const r = (await h.ask(['چرا خرجم این ماه زیاد شده؟']))[0];
    ok(!(r.nlu && r.nlu.reason === 'why_asked'), 'سؤال مالی با «چرا» به قاعدهٔ علت پرسش نمی‌رود', r.nlu);
  });
  // ---- tab الف: نوعِ استنتاج‌شده از داده به ابزار نمی‌رود
  for (const [id, q] of [['TABa1', 'بنزسن آبان چقدر؟'], ['TABa2', 'بنزین آبان چقدر؟']]) await T(id, async () => {
    const r = (await h.ask([q]))[0];
    ok(r.tool === 'transactions.aggregate' && !r.args.tab && r.args.text === 'بنزین' && r.args.month === 8, 'tab خالی؛ نوع از داده است، نه از کاربر', r.args);
    ok(r.data.sum === 400000 && r.data.incomeSum === 0, 'عدد = oracle (۴۰۰٬۰۰۰)', r.data);
    ok(/هزینه‌ها/.test(r.text) && !/مانده:|درآمد: /.test(r.text) && r.text.indexOf('۴۰۰,۰۰۰') >= 0 && r.text.split('\n').length <= 2, 'پاسخ یک‌خطیِ هزینه است، نه سه‌خطی درآمد/هزینه/مانده', r.text);
  });
  await T('TABa3', async () => {
    const r = (await h.ask(['خرج بنزین آبان']))[0];
    ok(r.args.tab === 'expense', 'نوع صریح کاربر («خرج») همچنان tab=expense', r.args);
  });
  await T('TABa4', async () => {
    const r = (await h.ask(['پیتزا آذر چقدر؟']))[0];
    ok(noTool(r) && /خرج‌ها|هزینه/.test(r.text) && /درآمد/.test(r.text), 'نام هم‌نوع‌دوگانه هنوز می‌پرسد (نوع از داده نیست)', r.text);
  });
  await T('TABa5', async () => {
    const r = (await h.ask(['بنزسن آبان چقدر؟']))[0];
    ok(!r.args.tab && r.data.sum === 400000, 'با کلید خاموش (Legacy) هم tab خالی است (سازگاری)', r.args);
  }, true);
  // ---- tab ب: h20 — فعل «خریدم» نوع را صریحاً تعیین می‌کند و به نوبت بعد می‌رسد
  await T('TABb1', async () => {
    const r = await h.ask(['پیتزا آذر چقدر خریدم؟', 'شهریور چی؟']);
    ok(r[0].args.tab === 'expense' && r[0].data.sum === 60000, 'خریدم ⇒ tab=expense، عدد = ۶۰٬۰۰۰', [r[0].args, r[0].data.sum]);
    ok(r[1].args.tab === 'expense' && r[1].args.month === 6 && r[1].args.text === 'پیتزا' && r[1].data.sum === 40000, 'نوبت دوم نوع خرج را به ارث می‌برد؛ شهریور = ۴۰٬۰۰۰ (نه ۱۳۰٬۰۰۰)', [r[1].args, r[1].data.sum]);
  });
  await T('TABb2', async () => {
    const r = await h.ask(['پیتزا آذر چقدر فروختم؟', 'شهریور چی؟']);
    ok(r[0].args.tab === 'income' && r[0].data.sum === 500000 && r[1].args.tab === 'income' && r[1].data.sum === 90000, 'فروختم ⇒ درآمد و ارث نوع در نوبت بعد', [r[0].args, r[1].args, r[1].data.sum]);
  });
  await T('TABb3', async () => {
    const r = await h.ask(['بنزسن آبان چقدر؟', 'مهر چی؟']);
    ok(!r[0].args.tab && !r[1].args.tab && r[1].args.text === 'بنزین' && r[1].args.month === 7, 'نوع استنتاجی از داده به نوبت بعد هم به‌عنوان «نوع صریح» نمی‌رسد', [r[0].args, r[1].args]);
  });
  ok(h.net.length === 0, 'صفر درخواست شبکه', h.net.slice(0, 3)); ok(h.errs.length === 0, 'بی خطای صفحه', h.errs);
  console.log('\nassistant-m41: ' + passed + ' passed, ' + failed + ' failed');
  await h.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
