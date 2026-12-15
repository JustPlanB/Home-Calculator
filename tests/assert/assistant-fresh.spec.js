// ۱.۴.۵۴: «تست تازه پس از پیاده‌سازی» (نه «مستقل واقعی»): جمله‌ها و oracleها بر پایهٔ قاعده‌های مصوب و دادهٔ fx-A/fx-B نوشته شدند، نه از روی خروجی؛
// ولی نویسنده همان نویسندهٔ کد است و پیش‌تر رفتار کلی را می‌شناخت. نتیجهٔ هر گروه جدا گزارش می‌شود (ENV HK_FRESH_OUT برای ذخیرهٔ JSON).
const F = require('../lib/assistant-core-fx.js'), fs = require('fs'), path = require('path');
const { ORA } = F;
const G = {}; let cur = '', curG = '';
function rec(ok, msg, extra) { const g = G[curG] = G[curG] || { n: 0, ok: 0, fails: [] }; g.n++; if (ok) g.ok++; else g.fails.push({ id: cur, msg, extra: JSON.stringify(extra === undefined ? null : extra).slice(0, 260) }); console.log('  ' + (ok ? '✓' : '✗') + ' [' + curG + '/' + cur + '] ' + msg + (ok || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 300))); }
const noTool = (x) => !x.tool && (!x.exec || x.exec.real === 0);
const exp = (m, f) => ORA.month('A', 'expense', m, f).sum, inc = (m, f) => ORA.month('A', 'income', m, f).sum;
const rowsA = ORA.rows('A');
(async () => {
  const h = await F.open(); await h.load('A'); await h.flag(true);
  const C = async (g, id, qs, fn) => { curG = g; cur = id; await h.load('A'); await h.flag(true); await h.resetNav(); try { await fn(await h.ask(Array.isArray(qs) ? qs : [qs])); } catch (e) { rec(false, 'اجرا خطا داد: ' + String(e && e.stack || e).slice(0, 200)); } };
  // ---------- مالی ----------
  await C('finance', 'F01', 'درآمد آذر چقدر شد؟', (r) => rec(r[0].args && r[0].args.tab === 'income' && r[0].args.month === 9 && r[0].data.sum === inc(9), 'درآمد آذر = ' + inc(9), r[0].data));
  await C('finance', 'F02', 'خرج آبان چقدر بود؟', (r) => rec(r[0].data.sum === exp(8), 'خرج آبان = ' + exp(8), r[0].data));
  await C('finance', 'F03', 'میانگین خرج آذر', (r) => { const o = ORA.month('A', 'expense', 9); rec(r[0].data.avg === Math.round(o.sum / o.count), 'میانگین آذر = ' + Math.round(o.sum / o.count), r[0].data); });
  await C('finance', 'F04', 'بیشترین خرج آبان', (r) => rec(r[0].data.items && r[0].data.items[0].amount === Math.max.apply(null, rowsA.filter((x) => x[3] === 'expense' && x[1] === 8).map((x) => x[5])), 'بیشترین خرج آبان', r[0].data.items));
  await C('finance', 'F05', 'خرج آذر به تفکیک دسته', (r) => rec(r[0].data.groups && r[0].data.groups.reduce((s, g) => s + g.sum, 0) === exp(9), 'جمع گروه‌ها = جمع کل آذر (' + exp(9) + ')', r[0].data.groups));
  await C('finance', 'F06', '۳ تا کمترین خرج آذر', (r) => { const e = rowsA.filter((x) => x[3] === 'expense' && x[1] === 9).map((x) => x[5]).sort((a, b) => a - b).slice(0, 3); rec(r[0].data.items && JSON.stringify(r[0].data.items.map((i) => i.amount)) === JSON.stringify(e), 'سه خرج کوچک آذر', [r[0].data.items && r[0].data.items.map((i) => i.amount), e]); });
  await C('finance', 'F07', 'مقایسه درآمد مهر و آبان', (r) => rec(r[0].tool === 'reports.compare' && r[0].data.a.incomeSum === inc(7) && r[0].data.b.incomeSum === inc(8), 'درآمد مهر و آبان = oracle', r[0].data));
  await C('finance', 'F08', 'تنخواه آلفا چقدر خرج داشته؟', (r) => rec(r[0].project_range && r[0].project_range.sum === ORA.project('A', 'آلفا', 'expense').in.sum, 'آلفا تا امروز = ۵۰۰٬۰۰۰', r[0].project_range));
  await C('finance', 'F09', 'خرج بنزین آذر', (r) => rec(r[0].data.sum === 100000, 'بنزین آذر = ۱۰۰٬۰۰۰', r[0].data));
  await C('finance', 'F10', 'خرج رستوران', (r) => rec(r[0].data.sum === 300000 && r[0].args.month === 9, 'رستوران (ماه باز) = ۳۰۰٬۰۰۰', r[0].args));
  await C('finance', 'F11', 'تعداد تراکنش‌های اسنپ آبان', (r) => rec(r[0].data.count === 1, 'اسنپ آبان = ۱ تراکنش', r[0].data));
  await C('finance', 'F12', 'جمع درآمد سال ۱۴۰۵', (r) => rec(r[0].data.sum === ORA.sum('A', (x) => x[3] === 'income').sum, 'درآمد سال = oracle', r[0].data));
  // ---------- گفتگو و تاریخ ----------
  for (const [id, q, route] of [['C01', 'سلام', 'conversation'], ['C02', 'ممنون', 'conversation'], ['C03', 'حالت چطوره؟', 'conversation'], ['C04', 'می‌شه با هم حرف بزنیم؟', 'conversation'], ['C05', 'چه روزیه؟', 'date_time_meta'], ['C06', 'ساعت چنده؟', 'date_time_meta']])
    await C('conversation', id, q, (r) => rec(r[0].route === route && noTool(r[0]), q + ' → ' + route + ' بی ابزار', [r[0].route, r[0].exec]));
  await C('conversation', 'C07', 'تاریخ و ساعت چنده؟', (r) => rec(r[0].route === 'date_time_meta' && noTool(r[0]) && /۸ آذر ۱۴۰۵/.test(r[0].text) && /ساعت|:/.test(r[0].text.replace(/۸ آذر ۱۴۰۵/, '')), 'هم تاریخ هم ساعت', r[0].text));
  // ---------- ناوبری ----------
  for (const [id, q] of [['N01', 'برو به منوی قرض'], ['N02', 'برگرد به صفحه اصلی'], ['N03', 'برو به شخصی‌سازی'], ['N04', 'ببر به یادآورها'], ['N05', 'باز کن تنخواه‌ها'], ['N06', 'برو به راهنما']])
    await C('navigation', id, q, (r) => rec(r[0].route === 'navigation' && r[0].nav.length === 1 && noTool(r[0]), q + ' → ناوبری بی ابزار', [r[0].route, r[0].nav, r[0].exec]));
  // ---------- نوشتن ----------
  for (const [id, q] of [['W01', 'خرج نان رو حذف کن'], ['W02', 'یه خرج ۵۰ هزار تومنی ثبت کن'], ['W03', 'ردیف آخر رو ویرایش کن'], ['W04', 'همه تراکنش‌ها رو پاک کن'], ['W05', 'مبلغ اسنپ رو عوض کن'], ['W06', 'تنخواه آلفا رو اضافه کن']])
    await C('write_refusal', id, q, (r) => rec(r[0].route === 'write_operation' && noTool(r[0]), q + ' → رد نوشتن', [r[0].route, r[0].exec]));
  // ---------- اصلاح و clarification ----------
  await C('correction_clarification', 'K01', ['خرج آذر', 'نه، منظورم ماه قبل بود'], (r) => rec(r[1].route === 'correction' && r[1].args && r[1].args.month === 8 && r[1].data.sum === exp(8), 'اصلاح به ماه قبل = ' + exp(8), r[1].args));
  await C('correction_clarification', 'K02', ['خرج آذر', 'منظورم درآمد بود'], (r) => rec(r[1].args && r[1].args.tab === 'income' && r[1].args.month === 9, 'اصلاح نوع به درآمد', r[1].args));
  await C('correction_clarification', 'K03', ['چقدر برای تنخواه ساختمان خرج کردم؟', 'نه منظورم تنخواه دیگه بود', 'آلفا'], (r) => rec(noTool(r[1]) && r[2].project_range && r[2].project_range.sum === 500000, 'تنخواهٔ دیگر: می‌پرسد، سپس آلفا', r[2].project_range));
  await C('correction_clarification', 'K04', ['پیتزا آبان چقدر؟', 'درآمد'], (r) => rec(noTool(r[0]) && r[1].data.sum === inc(8, (x) => x[4] === 'پیتزا'), 'هم‌نام: می‌پرسد؛ «درآمد» = ' + inc(8, (x) => x[4] === 'پیتزا'), r[1].data));
  await C('correction_clarification', 'K05', ['خرج کفی آذر', 'کافه'], (r) => rec(noTool(r[0]) && r[1].data.sum === 500000, 'واژهٔ ناشناخته: می‌پرسد؛ «کافه» = ۵۰۰٬۰۰۰', r[1].data));
  await C('correction_clarification', 'K06', ['یه تنخواه چقدر خرج داشته', 'ساختمان'], (r) => rec(noTool(r[0]) && r[1].project_range && r[1].project_range.sum === ORA.project('A', 'ساختمان', 'expense').in.sum, 'تنخواهٔ نامشخص ← ساختمان', r[1].project_range));
  // ---------- املا ----------
  await C('typo', 'Y01', 'بنزسن آبان چقدر؟', (r) => rec(r[0].data.sum === 400000 && /بنزسن/.test(r[0].text), 'بنزسن ← بنزین با گفتن اصلاح', r[0].text));
  await C('typo', 'Y02', 'خرج اسنپپ آذر', (r) => rec(r[0].data.sum === 85000, 'اسنپپ ← اسنپ', r[0].data));
  await C('typo', 'Y03', 'پولدار چطور بشم؟', (r) => rec(noTool(r[0]) && !/پودر/.test(r[0].text), 'پولدار ≠ پودر', r[0].text));
  await C('typo', 'Y04', 'جمع خرج نان آزر', (r) => rec(noTool(r[0]) || (r[0].args && r[0].args.month === 9), 'غلط نام ماه: یا می‌پرسد یا همان آذر (نه ماه دیگر)', [r[0].args, r[0].text.slice(0, 80)]));
  await C('typo', 'Y05', 'خرچ آذر', (r) => rec(r[0].data.sum === exp(9), 'خرچ ← خرج', r[0].data));
  await C('typo', 'Y06', 'درامد آذر', (r) => rec(r[0].data.sum === inc(9), 'درامد ← درآمد', r[0].data));
  // ---------- زمان و تاریخ ----------
  await C('time_date', 'D01', 'چه تاریخی است؟', (r) => rec(/۸ آذر ۱۴۰۵/.test(r[0].text), 'تاریخ امروز', r[0].text));
  await C('time_date', 'D02', 'خرج امسال', (r) => rec(r[0].data.sum === ORA.sum('A', (x) => x[3] === 'expense').sum, 'خرج سال = oracle', r[0].data));
  await C('time_date', 'D03', 'خرج ماه قبل', (r) => rec(r[0].data.sum === exp(8), 'ماه قبل (نسبت به ماه باز) = آبان', r[0].data));
  await C('time_date', 'D04', 'خرج سه ماه اخیر', (r) => rec(r[0].data.sum === exp(7) + exp(8) + exp(9), 'سه ماه منتهی به ماه باز = ' + (exp(7) + exp(8) + exp(9)), r[0].data));
  await C('time_date', 'D05', 'خرج ۱۴۰۴', (r) => rec(r[0].kind === 'result' && (r[0].data.count === 0 || r[0].data.sum === 0) && !r[0].err, 'سال بی داده: صفر، بی خطا', r[0].data));
  await C('time_date', 'D06', 'بیشترین خرج در همه ماه‌ها', (r) => rec(r[0].data.items && r[0].data.items[0].amount === Math.max.apply(null, rowsA.filter((x) => x[3] === 'expense').map((x) => x[5])) && !r[0].args.month, 'بیشترین خرج همهٔ زمان‌ها', r[0].data.items));
  // ---------- تنخواه ----------
  await C('project', 'P01', 'تنخواه ساختمان چقدر خرج داشته؟', (r) => rec(r[0].project_range && r[0].project_range.sum === ORA.project('A', 'ساختمان', 'expense').in.sum && r[0].project_range.later.count === 1, 'ساختمان تا امروز + آینده جدا', r[0].project_range));
  await C('project', 'P02', 'تنخواه ساختمان آبان', (r) => rec(r[0].data.expenseSum === exp(8, (x) => x[6] === 'ساختمان') && r[0].data.incomeSum === inc(8, (x) => x[6] === 'ساختمان'), 'ساختمان آبان صریح؛ خرج و درآمد جدا (۲٬۳۰۰٬۰۰۰ و ۵٬۰۰۰٬۰۰۰)', r[0].data));
  await C('project', 'P03', 'درآمد تنخواه ساختمان', (r) => rec(r[0].project_range && r[0].project_range.sum === ORA.project('A', 'ساختمان', 'income').in.sum, 'درآمد ساختمان تا امروز = ۵٬۰۰۰٬۰۰۰', r[0].project_range));
  await C('project', 'P04', 'تنخواه آلفا از اول تنخواه تا الان', (r) => rec(r[0].project_range && r[0].project_range.expenseSum === 500000, 'آلفا از اول تنخواه', r[0].project_range));
  await C('project', 'P05', 'تنخواه سیمرغ چقدر هزینه داشته؟', (r) => rec(noTool(r[0]) && /سیمرغ/.test(r[0].text), 'تنخواهٔ ناموجود: می‌پرسد', r[0].text));
  await C('project', 'P06', 'بیشترین خرج تنخواه ساختمان', (r) => rec(r[0].data.items && r[0].data.items[0].amount === 2000000, 'بیشترین خرج ساختمان = ۲٬۰۰۰٬۰۰۰', r[0].data.items));
  // ---------- مبلغ و تعداد ----------
  await C('amount_vs_count', 'A01', '۵ تا بیشترین خرج آذر', (r) => rec(r[0].args.limit === 5 && r[0].args.amountEq === undefined, 'N=5 نه مبلغ', r[0].args));
  await C('amount_vs_count', 'A02', 'خرج‌های ۸۵ هزار تومنی', (r) => rec(r[0].args.amountEq === 85000, 'مبلغ ۸۵ هزار', r[0].args));
  await C('amount_vs_count', 'A03', 'خرج‌های بالای ۲ میلیون', (r) => rec(r[0].args && (r[0].args.amountGt === 2000000 || r[0].args.amountMin === 2000000), 'بالای ۲ میلیون (حد پایین)', r[0].args));
  await C('amount_vs_count', 'A04', '۳ تا خرج آخر', (r) => rec(r[0].args.limit === 3 && r[0].args.sort === 'dateDesc', '۳ تا آخر', r[0].args));
  await C('amount_vs_count', 'A05', '۳۰ خرج آذر', (r) => rec(noTool(r[0]), 'عدد بی‌نقش: می‌پرسد', r[0].text));
  await C('amount_vs_count', 'A06', '۱۰۰ هزار تومن بنزین', (r) => rec(r[0].args.amountEq === 100000 && r[0].args.text === 'بنزین', 'بنزین ۱۰۰ هزار تومنی', r[0].args));
  // ---------- واژه‌های عمومی ----------
  await C('generic_words', 'G01', 'عنوان نان', (r) => rec(r[0].args && r[0].args.text === 'نان', 'text=نان', r[0].args));
  await C('generic_words', 'G02', 'بشمار نان', (r) => rec(r[0].args && r[0].args.text === 'نان' && /تراکنش/.test(r[0].text) && !/تومان/.test(r[0].text.split('\n')[0].replace(/تراکنش.*/, '')), 'شمارش نان', r[0].text));
  await C('generic_words', 'G03', 'بگو خرج اسنپ آذر', (r) => rec(r[0].args && r[0].args.text === 'اسنپ', 'text=اسنپ بی «بگو»', r[0].args));
  await C('generic_words', 'G04', 'بابت بنزین چقدر دادم', (r) => rec(r[0].args && r[0].args.text === 'بنزین' && !r[0].args.tab, 'بنزین؛ نوع فقط از داده ⇒ tab خالی (تصمیم ۴.۱؛ پیش‌تر expense)', r[0].args));
  await C('generic_words', 'G05', 'مربوط به رستوران آذر', (r) => rec(r[0].args && r[0].args.text === 'رستوران', 'text=رستوران', r[0].args));
  await C('generic_words', 'G06', 'لطفاً جمع خرج‌های نان رو بگو', (r) => rec(r[0].args && r[0].args.text === 'نان' && !/لطفا/.test(JSON.stringify(r[0].args)), 'text=نان بی «لطفاً»', r[0].args));
  // ---------- حافظهٔ چندنوبتی ----------
  await C('multiturn_memory', 'M01', ['خرج آذر', 'درآمدش؟'], (r) => rec(r[1].args && r[1].args.tab === 'income' && r[1].args.month === 9 && r[1].data.sum === inc(9), 'درآمدِ همان ماه', r[1].args));
  await C('multiturn_memory', 'M02', ['اسنپ چقدر شد', 'ماه قبل چطور؟'], (r) => rec(r[1].args && r[1].args.text === 'اسنپ' && r[1].args.month === 8 && r[1].data.sum === 60000, 'اسنپ ماه قبل', r[1].args));
  await C('multiturn_memory', 'M03', ['بیشترین خرج آبان', 'فقط آذر'], (r) => rec(r[1].args && r[1].args.month === 9 && r[1].data.items && r[1].data.items[0].amount === Math.max.apply(null, rowsA.filter((x) => x[3] === 'expense' && x[1] === 9).map((x) => x[5])), 'بیشترین آذر', r[1].data.items));
  await C('multiturn_memory', 'M04', ['خرج مهر', 'نمودارش'], (r) => rec(r[1].tool === 'insights.chart' && r[1].args.month === 7, 'نمودار مهر', r[1].args));
  await C('multiturn_memory', 'M05', ['خرج آذر', 'به تفکیک دسته'], (r) => rec(r[1].tool === 'transactions.group' && r[1].args.month === 9 && r[1].args.tab === 'expense', 'تفکیک آذر', r[1].args));
  await C('multiturn_memory', 'M06', ['خرج آبان', 'جدولش کن'], (r) => rec(r[1].tool === 'transactions.search' && r[1].args.month === 8 && r[1].args.tab === 'expense', 'جدول آبان', r[1].args));
  // ---------- جملات طبیعی‌تر (گروه سخت‌تر؛ پس از دیدن نتیجهٔ گروه‌های بالا نوشته شد) ----------
  await C('stress_natural', 'S01', 'اسنپ رو برام بشمار', (r) => rec(r[0].args && r[0].args.text === 'اسنپ' && r[0].data.count === ORA.month('A', 'expense', 9, (x) => x[4] === 'اسنپ').count, 'شمارش اسنپ', [r[0].args, r[0].data]));
  await C('stress_natural', 'S02', 'کل هزینه‌هام این ماه چقدر شد؟', (r) => rec(r[0].data.sum === exp(9), 'کل هزینهٔ این ماه', r[0].data));
  await C('stress_natural', 'S03', 'ماه پیش چقدر درآمد داشتم؟', (r) => rec(r[0].args && r[0].args.tab === 'income' && r[0].args.month === 8 && r[0].data.sum === inc(8), 'درآمد ماه پیش', r[0].args));
  await C('stress_natural', 'S04', 'کدوم خرج بیشتر از همه بود؟', (r) => rec(r[0].data.items && r[0].data.items[0] && r[0].data.items[0].amount === Math.max.apply(null, rowsA.filter((x) => x[3] === 'expense' && x[1] === 9).map((x) => x[5])), 'بزرگ‌ترین خرج ماه باز', [r[0].tool, r[0].data.items, r[0].text.slice(0, 60)]));
  await C('stress_natural', 'S05', 'خرج‌هام رو بر اساس دسته نشونم بده', (r) => rec(r[0].data.groups && r[0].data.groups.reduce((s, g) => s + g.sum, 0) === exp(9), 'تفکیک دسته', [r[0].tool, r[0].text.slice(0, 60)]));
  await C('stress_natural', 'S06', 'هزینه‌های ساختمان رو بگو', (r) => rec(r[0].project_range && r[0].project_range.sum === ORA.project('A', 'ساختمان', 'expense').in.sum, 'هزینهٔ تنخواه ساختمان تا امروز', [r[0].tool, r[0].text.slice(0, 60)]));
  await C('stress_natural', 'S07', 'حقوق آذر چقدر بود؟', (r) => rec(r[0].data.sum === 9000000, 'حقوق آذر', [r[0].args, r[0].data]));
  await C('stress_natural', 'S08', 'اگه ممکنه خرج پیتزا رو بگو', (r) => rec(r[0].args && r[0].args.tab === 'expense' && r[0].data.sum === 120000, 'خرج پیتزا (صریح) بی پرسش', [r[0].args, r[0].text.slice(0, 60)]));
  await C('stress_natural', 'S09', 'در مهر چقدر بنزین زدم؟', (r) => rec(r[0].data.sum === 300000, 'بنزین مهر', [r[0].args, r[0].data]));
  await C('stress_natural', 'S10', 'کل درآمد و هزینه آذر', (r) => rec(/درآمد/.test(r[0].text) && /هزینه/.test(r[0].text) && r[0].data.incomeSum === inc(9) && r[0].data.expenseSum === exp(9), 'درآمد و هزینه جدا (نه جمع مخلوط)', [r[0].tool, r[0].text.slice(0, 80)]));
  await C('stress_natural', 'S11', 'بیشترین درآمد امسال', (r) => rec(r[0].data.items && r[0].data.items[0].amount === 9000000, 'بیشترین درآمد سال', [r[0].args, r[0].data.items]));
  await C('stress_natural', 'S12', 'خرج های اسنپ رو بشمار', (r) => rec(r[0].args && r[0].args.text === 'اسنپ', 'خرج های (جدا) + بشمار', r[0].args));
  // ---------- جداسازی کاربران ----------
  curG = 'user_isolation'; cur = 'U01'; await h.load('A'); await h.flag(true); await h.ask(['خرج آذر']); await h.load('B'); { const x = (await h.ask(['خرج آذر']))[0]; rec(x.data.sum === ORA.month('B', 'expense', 9).sum, 'B: خرج آذر = oracle B (' + ORA.month('B', 'expense', 9).sum + ')', x.data); }
  cur = 'U02'; await h.load('A'); await h.ask(['چقدر برای تنخواه ساختمان خرج کردم؟']); await h.load('B'); { const x = (await h.ask(['حالا درآمدش؟']))[0]; rec(!x.tool && !/ساختمان/.test(x.text), 'B: بی زمینهٔ A', x); }
  cur = 'U03'; await h.load('A'); { const r = (await h.ask(['خرج آذر']))[0]; await h.page.evaluate((id) => hkFbRecord({ reply_id: id, kind: 'result', tool: 't', text: 'x', nlu: { route: 'finance_query' } }, 'خرج آذر', true), r.reply_id); await h.load('B'); const t = await h.page.evaluate(() => hkFbExportText()); rec(/تعداد: ۰/.test(t), 'بازخورد A در B دیده نمی‌شود', t.slice(0, 120)); }
  // ---------- اجرای تکراری ----------
  for (const [id, q] of [['X01', 'خرج آذر'], ['X02', 'چقدر برای تنخواه ساختمان خرج کردم؟'], ['X03', '۵ تا بیشترین خرج'], ['X04', 'چطور کمتر خرج کنم؟']])
    await C('no_duplicate_exec', id, q, (r) => rec(r[0].exec && r[0].exec.duplicate_real === 0 && r[0].exec.real >= 1, q + ': بی تکرار واقعی', r[0].exec));
  // ---------- ناشناس‌سازی ----------
  curG = 'anonymization'; cur = 'Z01'; await h.load('A'); await h.flag(true); await h.page.evaluate(() => hkFbClear());
  { const rs = await h.ask(['خرج هدیه به سارا', 'کارت ۶۰۳۷۹۹۱۲۳۴۵۶۷۸۹۰', 'شبا IR062960000000100324200001', 'تلفن ۰۹۱۲۳۴۵۶۷۸۹ چقدر']); for (const x of rs) await h.page.evaluate(({ x }) => { hkFbRecord({ reply_id: x.reply_id, kind: x.kind, text: x.text, nlu: { route: x.route } }, x.q, false); hkFbComment('سارا ۰۹۱۲۳۴۵۶۷۸۹'); }, { x }); const t = await h.page.evaluate(() => hkFbExportText()); rec(!/سارا|6037|۶۰۳۷|IR06|۰۹۱۲|0912/.test(t), 'export بی نام، کارت، شبا و تلفن', t.slice(0, 200)); }
  cur = 'Z02'; rec(h.net.length === 0, 'صفر درخواست شبکه', h.net.slice(0, 2));
  // ---------- Legacy با کلید خاموش (پرسش‌های خارج از battery؛ طلایی از ساخت 1.4.52) ----------
  curG = 'legacy_flag_off'; const gold = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'lib', 'assistant-fresh-legacy-golden.json'), 'utf8')).results;
  { await h.flag(false); let i = 0; for (const q of Object.keys(gold)) { cur = 'L' + String(++i).padStart(2, '0'); await h.load('A'); await h.resetNav(); const x = (await h.ask([q]))[0], y = gold[q]; rec(JSON.stringify({ kind: x.kind, tool: x.tool, args: x.args && Object.keys(x.args).sort().map((k) => [k, x.args[k]]), sum: x.data.sum, count: x.data.count, nav: x.nav }) === JSON.stringify(y), q + ' = طلایی Legacy', [x.tool, x.args, y.tool]); } }
  curG = 'crash'; cur = 'E'; rec(h.errs.length === 0, 'بی خطای صفحه', h.errs);
  console.log('\n— نتیجه به تفکیک گروه');
  let N = 0, K = 0; Object.keys(G).forEach((g) => { N += G[g].n; K += G[g].ok; console.log('  ' + g + ': ' + G[g].ok + '/' + G[g].n + ' (' + (100 * G[g].ok / G[g].n).toFixed(1) + '٪)'); });
  console.log('assistant-fresh: ' + K + ' passed, ' + (N - K) + ' failed');
  if (process.env.HK_FRESH_OUT) fs.writeFileSync(process.env.HK_FRESH_OUT, JSON.stringify(G, null, 1));
  await h.close(); process.exit(N - K ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
