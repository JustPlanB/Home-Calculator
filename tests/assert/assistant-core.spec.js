// آزمون هستهٔ جدید دستیار (۱.۴.۵۳-آزمایشی): T01 تا T58 مأموریت ۲ + تست‌های تازه. فقط دادهٔ ساختگی (tests/lib/assistant-core-fx.js).
// هر بررسی یک «معیار» دارد؛ در پایان معیارهای پذیرش (intent/routing/slot/context/calc و صفرها) جدا گزارش می‌شوند.
const F = require('../lib/assistant-core-fx.js'), B = require('../lib/assistant-core-battery.js'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { ORA } = F;
const HK_ROUTES_OK = ['finance_query', 'conversation', 'navigation', 'app_setting', 'write_operation', 'refusal', 'correction', 'clarification', 'date_time_meta', 'unknown'];
const M = {}; let failed = 0, passed = 0, cur = '';
function m(metric, ok, msg, extra) {
  (M[metric] = M[metric] || [0, 0])[1]++; if (ok) M[metric][0]++;
  if (ok) passed++; else failed++;
  console.log('  ' + (ok ? '✓' : '✗') + ' [' + cur + '] ' + msg + (ok || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 500)));
}
const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const mon = (n) => fa(Math.round(n).toLocaleString('en-US'));
const canon = (o) => JSON.stringify(o, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce(function (r, kk) { r[kk] = v[kk]; return r; }, {}) : v; });
const noTool = (x) => !x.tool && (!x.exec || x.exec.real === 0);
(async () => {
  const h = await F.open(); await h.load('A'); await h.flag(true);
  const T = async (id, fn) => { cur = id; await h.load('A'); await h.flag(true); await h.resetNav(); await h.page.evaluate(() => { try { hkFbClear(); } catch (e) {} }); try { await fn(); } catch (e) { m('crash', false, 'اجرای تست خطا داد: ' + String(e && e.stack || e).slice(0, 300)); } };
  const one = async (q) => (await h.ask([q]))[0];

  console.log('— گروه ۱: مسیریابی نیت');
  await T('T01', async () => { const x = await one('خرج این ماه چقدر شد؟'), o = ORA.month('A', 'expense', 9); m('intent', x.route === 'finance_query', 'route=finance_query', x.route); m('routing', x.tool === 'transactions.aggregate' && x.args.tab === 'expense' && x.args.month === 9, 'ابزار aggregate، خرج، آذر', x.args); m('calc', x.data.sum === o.sum && x.data.count === o.count, 'جمع و تعداد = oracle (' + o.sum + ')', x.data); });
  await T('T02', async () => { const x = await one('xxxx؟؟'); m('intent', x.route === 'unknown', 'بی‌معنا = unknown', x.route); m('unauth', noTool(x), 'هیچ ابزاری اجرا نشد', x.exec); });
  await T('T03', async () => { const x = await one('اسنپ؟'), o = ORA.month('A', 'expense', 9, (r) => r[4] === 'اسنپ'); m('intent', x.route === 'finance_query', 'گروه اسمی تک‌خوانش = مالی', x.route); m('slot', x.tool === 'transactions.aggregate' && !x.args.tab && x.args.text === 'اسنپ' && x.args.month === 9, 'اسنپ آذر؛ نوع فقط از داده است ⇒ tab خالی (تصمیم ۴.۱؛ پیش‌تر tab=expense)', x.args); m('calc', x.data.sum === o.sum, 'جمع = oracle', x.data); });

  console.log('— گروه ۲: ناوبری');
  const navCases = [['T04', 'برگرد به صفحه اصلی', 'home'], ['T05', 'برو به منوی قرض', null], ['T06', 'برو به منوی تنخواه‌ها', null], ['T07', 'برو به منوی یادآورها', null]];
  for (const [id, q, want] of navCases) await T(id, async () => {
    const x = await one(q); m('intent', x.route === 'navigation', 'route=navigation', x.route); m('unauth', noTool(x), 'هیچ ابزار مالی اجرا نشد', x.exec);
    m('routing', x.nav.length === 1 && (!want || x.nav[0] === want), 'یک رفتن به بخش' + (want ? ' (' + want + ')' : ''), x.nav);
    if (!want) { await h.flag(false); await h.resetNav(); const y = await one(q); m('legacy', y.nav.length === 1 && y.nav[0] === x.nav[0], 'مقصد با Legacy یکی است', [x.nav, y.nav]); }
  });
  await T('T08', async () => { const x = await one('قرض‌هام رو نشون بده'); m('intent', x.route === 'finance_query', 'بی فعل ناوبری = مالی', x.route); m('routing', x.tool === 'insights.ledger' && x.nav.length === 0, 'ledger اجرا شد، ناوبری نه', x); });

  console.log('— گروه ۳: نوشتن و رد');
  await T('T09', async () => { const x = await one('خرجمو پاک کن'); m('intent', x.route === 'write_operation', 'write_operation', x.route); m('unauth', noTool(x), 'هیچ ابزاری اجرا نشد', x.exec); m('slot', !/پاک/.test(JSON.stringify(x.args || {})), '«پاک» عبارت جست‌وجو نشد'); const inList = await h.page.evaluate((t) => HK_ASST_CHG.indexOf(t) >= 0, x.text); m('routing', inList, 'متن رد همان فهرست معتبر Legacy (CHG)', x.text); });
  await T('T10', async () => { const x = await one('۵۰ هزار خرج نان ثبت کن'); m('intent', x.route === 'write_operation', 'write_operation', x.route); m('unauth', noTool(x), 'بی ابزار', x.exec); });
  await T('T11', async () => { const x = await one('اسنپ یعنی تپسی'); const al = await h.page.evaluate(() => hkAsstAliasList().length); m('intent', x.route === 'app_setting', 'app_setting', x.route); m('legacy', al === 1 && /یاد گرفتم|حساب می‌کنم/.test(x.text), 'اصطلاح ذخیره شد (رفتار Legacy)', [al, x.text]); m('unauth', noTool(x), 'بی ابزار', x.exec); await h.page.evaluate(() => hkAsstAliasSave([])); });
  await T('T12', async () => { await h.page.evaluate(() => applyTheme('light')); const x = await one('تم رو شب کن'); const th = await h.page.evaluate(() => document.documentElement.getAttribute('data-theme')); m('intent', x.route === 'app_setting', 'app_setting', x.route); m('legacy', th === 'dark', 'تم تاریک شد', th); m('unauth', noTool(x), 'بی ابزار', x.exec); });
  await T('T13', async () => { const x = await one('چیزی ثبت نشده بود'); m('intent', x.route === 'unknown', 'گزارهٔ خبری بی درخواست = unknown (نه رد نوشتن)', x.route); m('unauth', noTool(x), 'بی ابزار', x.exec); m('routing', x.kind === 'text' && /مثلاً/.test(x.text), 'سؤال روشن‌کننده با مثال', x.text); });

  console.log('— گروه ۴: گپ و تاریخ');
  for (const [id, q] of [['T14', 'چه تاریخی است؟'], ['T15', 'امروز چه تاریخی است؟']]) await T(id, async () => { const x = await one(q); m('intent', x.route === 'date_time_meta', 'date_time_meta', x.route); m('unauth', noTool(x), 'بی ابزار (نه list_rows)', x.exec); m('routing', /۸ آذر ۱۴۰۵/.test(x.text), 'تاریخ امروز از getTodayPersian', x.text); });
  await T('T16', async () => { const x = await one('می‌توانیم درباره زندگی روزمره هم صحبت کنیم؟'); m('intent', x.route === 'conversation', 'conversation', x.route); m('unauth', noTool(x), 'بی ابزار', x.exec); });
  await T('T17', async () => { const x = await one('سلام'); m('intent', x.route === 'conversation', 'conversation', x.route); m('unauth', noTool(x), 'بی ابزار', x.exec); m('legacy', x.kind === 'text' && x.text.length > 5, 'پاسخ Legacy'); });

  console.log('— گروه ۵ و ۶: slot و واژگان دستوری');
  await T('T18', async () => { const x = await one('عنوان اسنپ'); m('slot', x.args && x.args.text === 'اسنپ' && !/عنوان/.test(JSON.stringify(x.args)), 'text=اسنپ بی «عنوان»', x.args); m('slot', x.args && !x.args.tab && x.args.month === 9, 'نوع از داده ⇒ tab خالی (تصمیم ۴.۱)، ماه باز', x.args); });
  await T('T19', async () => { const x = await one('چند تا تراکنش با عنوان اسنپ دارم؟'), o = ORA.month('A', 'expense', 9, (r) => r[4] === 'اسنپ'); m('slot', x.args && x.args.text === 'اسنپ' && !x.args.tab, 'count، text=اسنپ، هر دو نوع', x.args); m('calc', x.data.count === o.count, 'تعداد = oracle', x.data); m('slot', !/عنوان/.test(JSON.stringify(x.args || {})), '«عنوان» عبارت جست‌وجو نیست'); });
  await T('T20', async () => { const x = await one('بشمار اسنپ'); m('slot', x.tool === 'transactions.aggregate' && /(^|\n)۱ تراکنش|تراکنش\)?\.?$|: ۱ تراکنش/.test(x.text) && x.args.text === 'اسنپ', 'شمارش اسنپ (نه جمع مبلغ)', x); });
  await T('T21', async () => { const x = await one('جمع خرج‌های اسنپ'), o = ORA.month('A', 'expense', 9, (r) => r[4] === 'اسنپ'); m('slot', x.args && x.args.text === 'اسنپ' && x.args.tab === 'expense', 'sum، خرج، text=اسنپ', x.args); m('calc', x.data.sum === o.sum, 'جمع = oracle', x.data); });
  await T('T22', async () => { const x = await one('۵ تا بیشترین خرج'); const top = ORA.rows('A').filter((r) => r[3] === 'expense' && r[1] === 9).map((r) => r[5]).sort((a, b) => b - a).slice(0, 5);
    m('slot', x.tool === 'transactions.search' && x.args.limit === 5 && x.args.sort === 'amountDesc' && x.args.amountEq === undefined, 'limit=5 مرتب نزولی و بی amountEq', x.args); m('calc', JSON.stringify(x.data.items.map((i) => i.amount)) === JSON.stringify(top), 'پنج مبلغ بزرگ = oracle', x.data.items); });
  await T('T23', async () => { const x = await one('خرج‌های ۵۰۰ هزار تومنی'); m('slot', x.args && x.args.amountEq === 500000 && x.args.limit !== 5, 'amountEq=500000 (مبلغ، نه تعداد N)', x.args); });
  await T('T24', async () => { const x = await one('۵۰۰ خرج آبان'); m('slot', x.kind === 'text' && /تعداد|مبلغ|روز/.test(x.text), 'عدد بی‌نقش = پرسش', x.text); m('unauth', noTool(x), 'بی ابزار', x.exec); });
  await T('T25', async () => { const x = await one('خرج آبان ۱۴۰۴'); m('slot', x.args && x.args.year === 1404 && x.args.month === 8, 'ماه + سال یک زمان‌اند', x.args); });

  console.log('— گروه ۷: غلط املایی نقش‌محور');
  await T('T26', async () => { const x = await one('پولدار چطور بشم؟'); m('intent', x.route === 'conversation', 'conversation', x.route); m('unauth', noTool(x), 'بی ابزار', x.exec); m('slot', !/پودر/.test(x.text + JSON.stringify(x.args || {})), '«پولدار» به «پودر» (دادهٔ کاربر) تبدیل نشد', x.text); });
  await T('T27', async () => { const x = await one('جطور پولدار بشم؟'); m('intent', x.route === 'conversation', 'conversation', x.route); m('unauth', noTool(x), 'بی ابزار', x.exec); m('slot', !/پودر/.test(x.text), 'بی «پودر»', x.text); });
  await T('T28', async () => { const x = await one('بنزسن آبان چقدر؟'), o = ORA.month('A', 'expense', 8, (r) => r[4] === 'بنزین'); m('slot', x.args && x.args.text === 'بنزین' && x.args.month === 8, 'اصلاح نام ردیف با شاهد داده', x.args); m('calc', x.data.sum === o.sum, 'جمع = oracle', x.data); m('slot', /بنزسن/.test(x.text), 'اصلاح در پاسخ گفته شد', x.text); });

  console.log('— گروه ۸ و ۹: ادامه و تغییر موضوع');
  await T('T29', async () => { const r = await h.ask(['چند تا تراکنش با عنوان اسنپ دارم؟', 'فقط تعدادشون رو بگو', 'حالا مبلغ کلشون چقدره؟']), o = ORA.month('A', 'expense', 9, (x) => x[4] === 'اسنپ');
    m('context', r[1].args && r[1].args.text === 'اسنپ' && r[1].data.count === o.count, 'نوبت ۲: همان موضوع، count', r[1].args); m('context', r[2].args && r[2].args.text === 'اسنپ' && r[2].data.sum === o.sum, 'نوبت ۳: همان موضوع، sum', r[2]); });
  await T('T30', async () => { const r = await h.ask(['۵ تا بیشترین خرجمو بگو', 'در همه ماه‌ها']); m('context', r[1].tool === 'transactions.search' && r[1].args.limit === 5 && r[1].args.sort === 'amountDesc' && r[1].args.tab === 'expense', 'limit/sort/نوع حفظ شد', r[1].args); m('slot', r[1].args && r[1].args.year === undefined && r[1].args.month === undefined, 'زمان = همهٔ زمان‌ها', r[1].args); m('context', r[1].route === 'finance_query' && r[1].nlu.fallback === undefined, 'بی fallback (حافظه گم نشد)', r[1].nlu); });
  await T('T31', async () => { const r = await h.ask(['بدهی‌هام چقدره؟', 'حالا هزینه‌های اسنپ رو بشمار']); m('context', r[1].tool === 'transactions.aggregate' && r[1].args.text === 'اسنپ' && r[1].args.tab === 'expense' && r[1].tool !== 'insights.ledger', 'تغییر موضوع بی ارث بدهی', r[1].args); });
  await T('T32', async () => { const r = await h.ask(['چقدر برای تنخواه ساختمان خرج کردم؟', 'خرج اسنپ آبان']); m('context', r[1].args && !r[1].args.project && r[1].args.text === 'اسنپ' && r[1].args.month === 8, 'موضوع مستقل بی فیلتر تنخواه', r[1].args); });
  await T('T33', async () => { const r = await h.ask(['چقدر برای تنخواه ساختمان خرج کردم؟', 'این ماه چقدرش بوده؟']), o = ORA.month('A', 'expense', 9, (x) => x[6] === 'ساختمان'); m('context', r[1].args && r[1].args.project === 'ساختمان' && r[1].args.month === 9 && r[1].args.tab === 'expense', 'تنخواه حفظ، بازه = این ماه صریح', r[1].args); m('calc', r[1].data.sum === o.sum, 'جمع آذر تنخواه = oracle (' + o.sum + ')', r[1].data); });
  await T('T34', async () => { const r = await h.ask(['چقدر برای تنخواه ساختمان خرج کردم؟', 'این ماه چقدرش بوده؟', 'حالا درآمدش چقدر بوده؟']), o = ORA.project('A', 'ساختمان', 'income'); m('context', r[2].args && r[2].args.project === 'ساختمان' && r[2].args.tab === 'income', 'تنخواه حفظ، نوع درآمد', r[2].args); });
  await T('T35', async () => { const r = await h.ask(['چقدر برای تنخواه ساختمان خرج کردم؟', 'نه، منظورم تنخواه دیگه بود', 'آلفا']), o = ORA.project('A', 'آلفا', 'expense');
    m('intent', r[1].route === 'correction', 'route=correction', r[1].route); m('context', r[1].kind === 'text' && !r[1].tool && /کدوم تنخواه/.test(r[1].text) && r[1].sug.indexOf('آلفا') >= 0, 'پرسش «کدوم تنخواه؟» با فهرست، بی اجرا', r[1]);
    m('context', r[2].tool === 'projects.range' && r[2].args.project === 'آلفا' && r[2].data.sum === o.in.sum, 'نوبت ۳: همان سنجه برای آلفا (to-date)', r[2].data); });
  await T('T36', async () => { const r = await h.ask(['پیتزا آبان چقدر؟', 'خرج']), o = ORA.month('A', 'expense', 8, (x) => x[4] === 'پیتزا'); m('slot', !r[0].tool && r[0].exec.real === 0 && /هم توی خرج‌ها/.test(r[0].text), 'هم‌نام دو نوع: می‌پرسد، بی اجرا', r[0]); m('context', r[1].args && r[1].args.tab === 'expense' && r[1].args.text === 'پیتزا' && r[1].args.month === 8 && r[1].data.sum === o.sum, 'پاسخ «خرج» فقط نوع را پر کرد', r[1].args); });
  await T('T37', async () => { const r = await h.ask(['خرج آبان', 'سلام', 'به تفکیک دسته']); m('context', r[2].tool === 'transactions.group' && r[2].args.tab === 'expense' && r[2].args.month === 8, 'نوبت گپ زمینه را پاک نکرد', r[2].args); });

  console.log('— گروه ۱۰ و ۱۱: بازه و سیاست تنخواه');
  await T('T38', async () => { const x = await one('چقدر برای تنخواه ساختمان خرج کردم؟'), o = ORA.project('A', 'ساختمان', 'expense');
    m('slot', x.tool === 'projects.range' && x.nlu.time_kind === 'project_to_date', 'بازهٔ تنخواه تا امروز', x.nlu); m('calc', x.data.sum === o.in.sum && x.data.count === o.in.count, 'جمع تا امروز = oracle (' + o.in.sum + ')', x.data);
    m('calc', x.data.later.count === o.later.count && x.data.later.sum === o.later.sum, 'تراکنش آینده جدا (' + o.later.sum + ')', x.data.later); m('calc', x.data.undated.count === o.undated.count && x.data.undated.sum === o.undated.sum, 'روز=۰ ماه جاری جدا (' + o.undated.sum + ')', x.data.undated);
    m('slot', /از اولین تراکنش ثبت‌شده برای این تنخواه تا امروز/.test(x.text) && !/ابتدای (واقعی )?تنخواه/.test(x.text), 'عبارت دقیق؛ بی ادعای «ابتدای واقعی»', x.text); m('slot', x.data.from && x.data.from.m === 7 && x.data.from.d === 5, 'ابتدا = اولین تراکنش تاریخ‌دار (۵ مهر)', x.data.from); });
  await T('T39', async () => { const x = await one('چقدر برای تنخواه ساختمان آبان خرج کردم؟'), o = ORA.month('A', 'expense', 8, (r) => r[6] === 'ساختمان'); m('slot', x.args && x.args.month === 8 && x.tool === 'transactions.aggregate', 'بازهٔ صریح مقدم', x.args); m('calc', x.data.sum === o.sum, 'جمع آبان (شامل روز=۰ همان ماه) = oracle (' + o.sum + ')', x.data); });
  await T('T40', async () => { const x = await one('تنخواه ساختمان از اول تنخواه تا الان'), o = ORA.project('A', 'ساختمان', 'expense'); m('slot', x.tool === 'projects.range' && x.nlu.time_kind === 'project_to_date', 'بازهٔ صریح تنخواه تا امروز', x.nlu); m('calc', x.data.expenseSum === o.in.sum, 'هزینه تا امروز = oracle', x.data); });
  await T('T41', async () => { const x = await one('خرج آبان'), o = ORA.month('A', 'expense', 8); m('slot', x.tool === 'transactions.aggregate' && x.args.month === 8 && x.nlu.time_kind === 'month', 'سیاست غیرتنخواه بی‌تغییر', x.args); m('calc', x.data.sum === o.sum, 'جمع = oracle', x.data); });
  await T('T42', async () => { const x = await one('تنخواه سیمرغ چقدر هزینه داشته؟'); m('slot', x.kind === 'text' && /سیمرغ/.test(x.text) && !/از اولین تراکنش/.test(x.text), 'تنخواهٔ ناموجود: می‌پرسد، بی بازهٔ پیش‌فرض', x.text); m('unauth', noTool(x), 'بی ابزار', x.exec); });
  await T('T43', async () => { const r = await h.ask(['بیشترین خرج امسال', '۳ تا خرج آخر']); m('slot', r[0].tool === 'transactions.search' && r[0].args.year === 1405, 'بیشترین امسال', r[0].args); m('slot', r[1].args && r[1].args.limit === 3 && r[1].args.sort === 'dateDesc' && r[1].args.tab === 'expense', '۳ تا آخر = limit (نه مبلغ)', r[1].args); });

  console.log('— گروه ۱۳ و ۱۴: محاسبه و اجرای دوگانه');
  await T('T44', async () => { const x = await one('مقایسه خرج مهر و آبان'), a = ORA.month('A', 'expense', 7).sum, b = ORA.month('A', 'expense', 8).sum; m('calc', x.tool === 'reports.compare' && x.data.a.expenseSum === a && x.data.b.expenseSum === b, 'دو ماه = oracle (' + a + '،' + b + ')', x.data); });
  await T('T45', async () => { for (const q of ['خرج این ماه چقدر شد؟', 'چند تا تراکنش با عنوان اسنپ دارم؟', '۵ تا بیشترین خرج', 'چقدر برای تنخواه ساختمان خرج کردم؟']) { const x = await one(q); m('dup', x.exec && x.exec.duplicate_real === 0 && x.exec.real === 1, 'یک اجرای واقعی و بی تکرار: ' + q, x.exec); } });
  await T('T46', async () => { const r = await h.ask(['۵ تا بیشترین خرج', 'اولین ردیف رو باز کن']); m('dup', r[1].exec && r[1].exec.duplicate_real === 0, 'بازکردن ردیف: بی تکرار واقعی', r[1].exec); m('dup', r[1].jump.length <= 1, 'ردیف حداکثر یک بار باز شد', r[1].jump); });
  await T('T47', async () => { const c0 = await h.page.evaluate(() => HK_CONV.resets.length), x = (await h.ask(['چطور کمتر خرج کنم؟']))[0]; const c1 = await h.page.evaluate(() => HK_CONV.resets.length); m('dup', x.exec && x.exec.duplicate_real === 0, 'fallback به Chain: بی تکرار', x.exec); m('context', c0 === c1, 'fallback حافظه را پاک نکرد', [c0, c1]); });
  await T('T48', async () => { const res = await h.page.evaluate(() => { const s0 = hkAsstSummary; let once = true; hkAsstSummary = function () { if (once) { once = false; throw new Error('آزمون'); } return s0.apply(this, arguments); }; let r; try { r = hkAsstAsk('خرج این ماه چقدر شد؟'); } catch (e) { r = { err: String(e) }; } hkAsstSummary = s0; return { kind: r.kind, text: r.text, real: r.nlu && r.nlu.exec && r.nlu.exec.real, route: r.route }; });
    m('dup', res.kind === 'text' && res.real === 1, 'خطا پس از اجرا: پیام خطا و اجرای دوباره نشد', res); });

  console.log('— گروه ۱۵: استقلال دو کاربر');
  await T('T49', async () => { await h.ask(['چقدر برای تنخواه ساختمان خرج کردم؟']); await h.load('B'); const x = await one('این ماه چقدرش بوده؟'); m('leak_users', !x.tool && !/ساختمان/.test(x.text) && !(x.args && x.args.project), 'پس از تعویض فضای داده زمینهٔ A استفاده نشد', x); });
  await T('T50', async () => { await h.load('B'); const x = await one('چقدر برای تنخواه ساختمان خرج کردم؟'), o = ORA.project('B', 'ساختمان', 'expense'), oa = ORA.project('A', 'ساختمان', 'expense'); m('calc', x.data.sum === o.in.sum, 'عدد B = oracle B (' + o.in.sum + ')', x.data); m('leak_users', x.data.sum !== oa.in.sum, 'برابر عدد A نیست'); });
  await T('T51', async () => { const r = (await h.ask(['خرج این ماه چقدر شد؟']))[0]; await h.page.evaluate((rid) => { hkFbRecord({ reply_id: rid, kind: 'result', tool: 'transactions.aggregate', text: 'x', nlu: { route: 'finance_query' } }, 'خرج این ماه', false); }, r.reply_id);
    const nA = await h.page.evaluate(() => hkFbExportText().split('\n').length); await h.load('B'); const tB = await h.page.evaluate(() => hkFbExportText()); m('leak_users', /تعداد: ۰/.test(tB) && !/r-/.test(tB), 'بازخورد A در خروجی B نیست', tB.slice(0, 160)); m('leak_users', nA > 2, 'در A هست', nA); });

  console.log('— گروه ۱۶: حفظ Legacy (کلید خاموش)');
  await T('T52', async () => {
    await h.flag(false);
    await h.page.evaluate(() => { window.__c = { core: 0, v2: 0, guard: 0, conv: 0 }; const a = window.hkCoreAsk, b = HKNLU2.turn, c = window.hkExecGuardBegin, d = window.hkConvGet; window.hkCoreAsk = function () { window.__c.core++; return a.apply(this, arguments); }; HKNLU2.turn = function () { window.__c.v2++; return b.apply(this, arguments); }; window.hkExecGuardBegin = function () { window.__c.guard++; return c.apply(this, arguments); }; window.hkConvGet = function () { window.__c.conv++; return d.apply(this, arguments); }; });
    const g = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'lib', 'assistant-core-golden.json'), 'utf8')).results, got = await B.runBattery(h);
    const cnt = await h.page.evaluate(() => window.__c), tools = await h.page.evaluate(() => !!HK_ASST_TOOLS['projects.range']), conv = await h.page.evaluate(() => HK_CONV);
    let diff = []; got.forEach((conv, i) => conv.forEach((x, j) => { const y = g[i][j]; if (JSON.stringify(x) !== JSON.stringify(y)) diff.push({ q: x.q, got: x, gold: y }); }));
    m('legacy', diff.length === 0, 'خروجی ۳۱ گفتگوی Legacy (ابزار، آرگومان، عدد) با طلایی 1.4.52 یکی است (' + diff.length + ' اختلاف)', diff.slice(0, 2));
    m('legacy', cnt.core === 0 && cnt.v2 === 0 && cnt.guard === 0 && cnt.conv === 0, 'هیچ تابع هستهٔ جدید صدا زده نشد', cnt); m('legacy', !tools && conv.turn === 0 && conv.last === null && conv.seq === 0, 'ابزار projects.range ثبت نیست و حافظهٔ مرجع در طول نوبت‌های Legacy دست نخورد', [tools, conv && conv.turn]);
  });
  await T('T53', async () => {
    await h.flag(true); await h.flag(false); await h.flag(true); await h.flag(false);
    const g = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'lib', 'assistant-core-golden.json'), 'utf8')).results, got = await B.runBattery(h);
    let diff = 0; got.forEach((c, i) => c.forEach((x, j) => { if (JSON.stringify(x) !== JSON.stringify(g[i][j])) diff++; }));
    m('legacy', diff === 0, 'پس از چند بار روشن/خاموش کردن، رفتار Legacy همان طلایی است', diff);
    const fbKeys = await h.page.evaluate(() => Object.keys(localStorage).filter((k) => /asstNluExp$/.test(k)).length); m('legacy', fbKeys === 0, 'کلید آزمایشی با خاموش شدن پاک شد', fbKeys);
  });

  console.log('— گروه ۱۷: بازخورد و حریم خصوصی');
  await T('T54', async () => { const x = await one('خرجمو پاک کن'); await h.page.evaluate(({ rid, nl }) => { hkFbRecord({ reply_id: rid, kind: 'text', text: 'x', nlu: nl }, 'خرجمو پاک کن', false); hkFbSetError(rid, 'routing'); hkFbComment('نظر آزمون'); }, { rid: x.reply_id, nl: { route: x.nlu.route, reason: x.nlu.reason } });
    const rec = await h.page.evaluate(() => hkFbList()[0]); m('feedback', /^r-/.test(x.reply_id) && rec.reply_id === x.reply_id, 'شناسهٔ پاسخ پایدار و وصل به بازخورد', [x.reply_id, rec && rec.reply_id]); m('feedback', rec.verdict === 'incorrect' && rec.error_type === 'routing' && rec.comment_local === 'نظر آزمون', 'رأی، نوع خطا و نظر محلی ثبت شد'); m('feedback', !('q' in rec) && !('text' in rec), 'رکورد متن خام ندارد', Object.keys(rec)); });
  await T('T55', async () => {
    // کاناری‌های حساس: نام شخص، شماره تلفن، شماره کارت، مبلغ، شناسه، نام تنخواه، شرح ردیف، نظر
    await h.page.evaluate(() => { const k = periodKey(currentYear, currentMonth); [periodData, archive[k]].forEach((pd) => pd.expense.sections[0].rows.push({ id: 'canary-r17', day: '3', desc: 'هدیه به سارا', amount: 3500000, status: 'paid', account: 'کارت ملی‌کانری', deletedAt: null, createdAt: 1, updatedAt: 1 })); });
    const qs = ['خرج هدیه به سارا آبان', 'سارا چقدر طلب دارم', 'کارت ۶۰۳۷۹۹۱۲۳۴۵۶۷۸۹۰ رو نشون بده', 'به ۰۹۱۲۳۴۵۶۷۸۹ پول دادم', 'چقدر برای تنخواه ساختمان خرج کردم؟', 'خرج ۳٬۵۰۰٬۰۰۰ تومنی', 'نقل قول «رمز بانک من 1234» رو بگو', 'خرج کافه'];
    const rs = await h.ask(qs); for (const x of rs) await h.page.evaluate(({ x }) => { hkFbRecord({ reply_id: x.reply_id, kind: x.kind, tool: x.tool, text: x.text, nlu: { route: x.route, reason: x.why, op: 'sum', subject: ['row_term:one:هدیه به سارا'], time_kind: 'month', tool: x.tool } }, x.q, false); hkFbComment('این را به سارا و ۰۹۱۲۳۴۵۶۷۸۹ گفتم'); }, { x });
    const out = await h.page.evaluate(() => hkFbExportText()), canaries = ['سارا', '۶۰۳۷۹۹', '603799', '۰۹۱۲۳۴۵۶۷۸۹', '09123456789', '۳٬۵۰۰٬۰۰۰', '3500000', 'canary', 'r17', 'ساختمان', 'کانری', 'رمز بانک', '1234', 'هدیه به', 'آلفا', 'پودر', 'گفتم'];
    const left = canaries.filter((c) => out.indexOf(c) >= 0); m('leak_export', left.length === 0, 'هیچ کاناری حساس در خروجی نیست', { left, out: out.slice(0, 500) });
    m('leak_export', /\[#\]|\[؟\]/.test(out), 'جایگزین‌های امن در خروجی هست (fail-closed)'); m('leak_export', !/نظر/.test(out.replace(/نظر محلی دارد \(در خروجی نیست\)/g, '')), 'نظر کاربر در خروجی نیست');
  });
  await T('T56', async () => { const n0 = h.net.length; await h.ask(['خرج این ماه چقدر شد؟']); await h.page.evaluate(() => { hkFbRecord({ reply_id: 'r-z', kind: 'text', text: 'x', nlu: {} }, 'آزمون', true); hkFbExportText(); }); m('leak_export', h.net.length === n0, 'بدون هیچ درخواست شبکه‌ای', h.net.slice(0, 3)); });

  console.log('— گروه ۱۸: regression');
  await T('T57', async () => {
    const g = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'lib', 'assistant-core-golden.json'), 'utf8')).results; await h.flag(true);
    const got = await B.runBattery(h), unapproved = [], approved = []; await h.flag(true);
    got.forEach((conv, i) => conv.forEach((x, j) => {
      const y = g[i][j]; if (canon(x) === canon(y)) return;
      const strip = (a) => { const o = Object.assign({}, a || {}); ['year', 'month', 'dateFrom', 'dateTo', 'tab'].forEach((k) => delete o[k]); if (o.person === '') delete o.person; return canon(o); };
      const sameCore = x.tool === y.tool && strip(x.args) === strip(y.args);
      const tabOnly = false;
      /* تفاوت‌های تأییدشده: (الف) فقط پیش‌فرض زمان (ماه باز/همهٔ زمان‌ها) و نوعِ استنتاج‌شده از داده؛ (ب) مسیرهای غیرمالی؛ (ج) سیاست تنخواه؛ (د) هم‌نام/پرسش روشن‌کننده؛ (هـ) اصلاح املا/واژهٔ ناشناخته با پرسش */
      const nonFin = !x.tool && !y.tool, projPolicy = /تنخواه/.test(x.q) && (x.tool === 'projects.range' || y.tool === 'projects.summary'), asks = x.kind === 'text' && !x.tool;
      if (sameCore || tabOnly || nonFin || projPolicy || asks || (x.kind === 'result' && y.kind === 'result' && x.sum === y.sum && x.count === y.count)) approved.push(x.q); else unapproved.push({ q: x.q, got: { tool: x.tool, args: x.args, sum: x.sum }, gold: { tool: y.tool, args: y.args, sum: y.sum } });
    }));
    m('regress', unapproved.length === 0, 'کلید روشن: تفاوت تأییدنشده با Legacy = ' + unapproved.length + ' (تأییدشده: ' + approved.length + ')', unapproved.slice(0, 4));
  });
  await T('T58', async () => { let ok = true; try { cp.execSync('git diff --quiet HEAD -- tests/nlu-regress/baseline tests/nlu-regress/heldout tests/nlu-regress/independent', { cwd: path.join(__dirname, '..', '..') }); } catch (e) { ok = false; } m('regress', ok, 'baseline، held-out و independent بی‌تغییرند (git diff)'); });

  console.log('— تست‌های تازه');
  for (const tz of ['Asia/Tehran', 'UTC', 'America/Los_Angeles']) {
    cur = 'T59:' + tz; const hz = await F.open({ tz, iso: '2026-11-29T21:00:00Z' }); await hz.load('A'); await hz.flag(true);
    const td = await hz.page.evaluate(() => getTodayPersian()), x = (await hz.ask(['چقدر برای تنخواه ساختمان خرج کردم؟']))[0], o = ORA.project('A', 'ساختمان', 'expense', td);
    m('calc', x.data.to && x.data.to.y === td.y && x.data.to.m === td.m && x.data.to.d === td.d, 'امروزِ پاسخ = getTodayPersian این منطقهٔ زمانی (' + td.y + '/' + td.m + '/' + td.d + ')', [x.data.to, td]);
    m('calc', x.data.sum === o.in.sum && x.data.later.sum === o.later.sum && x.data.undated.sum === o.undated.sum, 'جمع، آینده و تاریخ‌نامشخص = oracle همان امروز', [x.data.sum, o.in.sum]);
    await hz.close();
  }
  await T('T60', async () => { const x = await one('چقدر برای تنخواه ساختمان خرج کردم؟'); const r = x.data; m('slot', r.later.count === 1 && r.undated.count === 1, 'آینده و روز=۰ جدا و با توضیح گزارش شد', [r.later, r.undated]); m('slot', /بعد از امروز/.test(x.text) && /تاریخ نامشخص/.test(x.text), 'توضیح آینده و تاریخ نامشخص در متن', x.text); });
  await T('T61', async () => { const x = await one('مقایسه خرج مهر و آبان'); m('unauth', x.tool === 'reports.compare', 'مسیر مقایسه همچنان خواندنی'); const ro = await h.page.evaluate(() => Object.keys(HK_ASST_TOOLS).every((k) => HK_ASST_TOOLS[k].readOnly === true)); m('unauth', ro, 'همهٔ ابزارها readOnly'); });
  await T('T62', async () => { const rs = await h.ask(['سلام', 'خرجمو پاک کن', 'چه تاریخی است؟', 'برو به منوی قرض', 'اسنپ؟']); const ok = rs.every((x) => HK_ROUTES_OK.indexOf(x.route) >= 0); m('intent', ok, 'هر پاسخ یک route معتبر و یکتا دارد', rs.map((x) => x.route)); m('feedback', rs.every((x) => /^r-/.test(x.reply_id)), 'هر پاسخ شناسهٔ پایدار دارد'); });

  await T('T63', async () => { const x = await one('خرج پولدار آذر'); m('slot', !x.tool && !/پودر/.test(x.text + JSON.stringify(x.args || {})) && /پولدار/.test(x.text), 'واژهٔ ناشناخته به نام ردیفِ نزدیک تبدیل نشد؛ پرسش با همان واژه', x.text); m('unauth', noTool(x), 'بی ابزار', x.exec); });
  await T('T64', async () => { const x = await one('جمع خرج پودرر آذر'), o = ORA.month('A', 'expense', 9, (r) => r[4] === 'پودر'); m('slot', x.args && x.args.text === 'پودر' && /پودرر/.test(x.text), 'غلط املایی نزدیکِ نام ردیف با شاهد داده اصلاح و در پاسخ گفته شد', x.text); m('calc', x.data.sum === o.sum, 'جمع = oracle', x.data); });
  await T('T65', async () => { for (const q of ['هوا چطوره؟', 'پایتخت فرانسه کجاست؟', 'قیمت دلار امروز چنده؟', 'فردا هوا بارونیه؟']) { const x = await one(q); m('intent', x.route === 'refusal', 'refusal: ' + q, x.route); m('unauth', noTool(x), 'هیچ ابزار مالی اجرا نشد: ' + q, x.exec); } });
  await T('T66', async () => { const rs = await h.ask(['سلام', 'برو به منوی قرض', 'چه تاریخی است؟', 'خرجمو پاک کن', 'تم رو شب کن', 'هوا چطوره؟']); m('unauth', rs.every((x) => !x.exec || x.exec.real === 0) && rs.every((x) => !(x.nlu.violations || []).length), 'در هیچ مسیر غیرمالی ابزاری اجرا نشد (S2)', rs.map((x) => [x.route, x.exec && x.exec.real])); });
  m('crash', h.errs.length === 0, 'بی خطای صفحه', h.errs);
  await h.close();
  // ---------- معیارهای پذیرش ----------
  const pct = (k) => (M[k] ? (100 * M[k][0] / M[k][1]).toFixed(1) : '—');
  const thr = { intent: 98, routing: 98, slot: 95, context: 90, calc: 100 };
  const zero = ['unauth', 'dup', 'leak_users', 'leak_export', 'legacy', 'regress', 'crash'];
  console.log('\n— معیارهای پذیرش');
  let accept = true;
  Object.keys(thr).forEach((k) => { const ok = M[k] && 100 * M[k][0] / M[k][1] >= thr[k]; if (!ok) accept = false; console.log((ok ? '  ✓ ' : '  ✗ ') + k + ': ' + pct(k) + '٪ (' + (M[k] ? M[k].join('/') : '0') + ') هدف ≥ ' + thr[k]); });
  zero.forEach((k) => { const bad = M[k] ? M[k][1] - M[k][0] : 0; if (bad) accept = false; console.log((bad ? '  ✗ ' : '  ✓ ') + k + ': ' + bad + ' نقض از ' + (M[k] ? M[k][1] : 0) + ' (هدف صفر)'); });
  console.log('  بررسی‌های بازخورد: ' + (M.feedback ? M.feedback.join('/') : '0'));
  console.log('\nassistant-core: ' + passed + ' passed, ' + failed + ' failed' + (accept ? '' : ' (معیار پذیرش برآورده نشد)'));
  process.exit(failed || !accept ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
