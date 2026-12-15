// ۱.۴.۵۴: پرسش روشن‌کنندهٔ عمومی (بازنویسی و اجرای دوبارهٔ کامل) و اصلاح املایی محتاطانه. دادهٔ ساختگی.
const F = require('../lib/assistant-core-fx.js');
let passed = 0, failed = 0, cur = '';
function ok(c, msg, extra) { if (c) passed++; else failed++; console.log('  ' + (c ? '✓' : '✗') + ' [' + cur + '] ' + msg + (c || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 450))); }
const ROWS = [[1405, 9, 2, 'expense', 'کافه', 80000], [1405, 9, 3, 'expense', 'نان', 40000], [1405, 9, 4, 'expense', 'بنزین', 100000], [1405, 9, 5, 'expense', 'بنزیر', 30000],
  [1405, 9, 6, 'expense', 'پولداز', 55000], [1405, 8, 6, 'expense', 'کافه', 70000], [1405, 9, 3, 'expense', 'طراحی', 100000, 'آلفا'], [1405, 8, 3, 'expense', 'طراحی', 400000, 'آلفا'], [1405, 9, 7, 'expense', 'سینما', 500]];
const SPEC = { code: 'CLR111', rows: ROWS, projects: [{ id: 'pA', name: 'آلفا' }] };
const OTHER = { code: 'CLR222', rows: [[1405, 9, 2, 'expense', 'کافه', 1234]], projects: [{ id: 'pZ', name: 'زد' }] };
const noTool = (x) => !x.tool && (!x.exec || x.exec.real === 0);
(async () => {
  const h = await F.open(); await h.load(SPEC); await h.flag(true);
  const T = async (id, fn) => { cur = id; await h.load(SPEC); await h.flag(true); await h.resetNav(); await fn(); };
  await T('C01', async () => { const r = await h.ask(['خرج کفی آذر', 'کافه']); ok(noTool(r[0]) && /کفی/.test(r[0].text) && r[0].kind === 'text', 'واژهٔ ناشناخته: می‌پرسد، بی ابزار', r[0].text);
    ok(r[1].route === 'clarification' && r[1].args && r[1].args.text === 'کافه' && r[1].args.month === 9 && r[1].args.tab === 'expense' && r[1].data.sum === 80000, 'پاسخ، پرسش اصلی را کامل می‌کند و اجرا می‌شود (۸۰٬۰۰۰)', r[1].args); });
  await T('C02a', async () => { const r = await h.ask(['۳۰ خرج آذر', 'تعداد']); ok(noTool(r[0]) && /تعداد|مبلغ|روز/.test(r[0].text), 'عدد بی‌نقش: می‌پرسد', r[0].text); ok(r[1].route === 'clarification' && r[1].args && r[1].args.limit === 30 && r[1].args.amountEq === undefined, 'پاسخ «تعداد»: ۳۰ تا (limit)، نه مبلغ', r[1].args); });
  await T('C02b', async () => { const r = await h.ask(['۳۰ خرج آذر', 'مبلغ']); ok(r[1].args && r[1].args.amountEq === 30, 'پاسخ «مبلغ»: amountEq=30', r[1].args); });
  await T('C03', async () => { const r = await h.ask(['یه تنخواه چقدر خرج داشته', 'آلفا']); ok(noTool(r[0]) && /کدوم تنخواه/.test(r[0].text) && r[0].sug.indexOf('آلفا') >= 0, 'تنخواهٔ نامشخص: می‌پرسد با فهرست، بی ابزار', r[0]); ok(r[1].tool === 'projects.range' && r[1].args.project === 'آلفا' && r[1].project_range.sum === 500000, 'پاسخ تنخواه → همان پرسش برای آلفا (تا امروز، ۵۰۰٬۰۰۰)', r[1].project_range); });
  await T('C04', async () => { const r = await h.ask(['خرج بنزیک آذر']); const bad = r[0].args && /^بنزین$|^بنزیر$/.test(r[0].args.text || ''); ok(!bad && noTool(r[0]), 'دو واژهٔ هم‌فاصله: حدس نمی‌زند و اجرا نمی‌کند', r[0]); });
  await T('C05', async () => { const r = await h.ask(['خرج پولدار آذر']); ok(noTool(r[0]) && !/پولداز/.test(r[0].text + JSON.stringify(r[0].args || {})), 'واژهٔ عمومی محافظت‌شده به نام ردیف تبدیل نشد', r[0].text); });
  await T('C06', async () => { const r = await h.ask(['خرج کفی آذر']); await h.load(OTHER); const x = (await h.ask(['کافه']))[0]; ok(!(x.args && /کفی/.test(JSON.stringify(x.args))) && x.data.sum !== 80000, 'با تغییر فضای داده، پرسش در انتظار کنار می‌رود', x.args); });
  await T('C07', async () => { const r = await h.ask(['خرج کفی آذر', 'سلام', 'کافه']); ok(r[2].args && r[2].args.text === 'کافه' && r[2].args.month === 9 && r[2].route === 'clarification', 'گپ میانی پرسش در انتظار را پاک نمی‌کند', r[2].args); });
  await T('C08', async () => { const r = await h.ask(['خرج کفی آذر', 'خرج نان آذر', 'کافه']); ok(r[2].route !== 'clarification' && r[2].args && r[2].args.text === 'کافه' && !r[2].args.month === false, 'پرسش تازه پرسش در انتظار را جایگزین می‌کند؛ «کافه» بعدی پرسش مستقل است', [r[2].route, r[2].args]); });
  await T('C09', async () => { const r = await h.ask(['خرج کفی آذر', 'کافه', 'خرج آبانش']); ok(r[2].args && r[2].args.text === 'کافه' && r[2].args.month === 8, 'بعد از تکمیل، زمینه برای ادامه حفظ شد (خرج آبانِ همان کافه)', r[2].args); });
  await T('C10', async () => { const r = await h.ask(['خرج کفی آذر', 'خرج کفی آذر']); ok(r.every(noTool), 'پرسش تکراری هم بی ابزار می‌ماند', r.map((x) => x.exec)); });
  ok(h.net.length === 0, 'صفر درخواست شبکه', h.net.slice(0, 3)); ok(h.errs.length === 0, 'بی خطای صفحه', h.errs);
  console.log('\nassistant-clarify-typo: ' + passed + ' passed, ' + failed + ' failed');
  await h.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
