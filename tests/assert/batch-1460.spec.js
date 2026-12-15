// ۱.۴.۵۵ — پیشنهاد شرح از همهٔ ادوار (بی قسط)، شمارهٔ ردیف «جدید بالا»، تکراری فقط همان روز و همان کارت،
// بازگشت/بیرون باکس پیامک = ثبت (با «احتمال تکراری بودن» اگر تکراری باشد)، ویجت بی کارت صفر، تم یلدا فقط ۲۹ آذر تا ۱ دی.
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const INDEX = 'file://' + (process.env.HK_INDEX ? path.resolve(process.env.HK_INDEX) : path.join(ROOT, 'index.html'));
const P = 'hesabKetabArchive_v5';
const BASE_LS = { 'hk_perm_disc_v1': '1', [P + '_tourDone']: '1', [P + '_bankSetupDone']: '1', [P + '_cardSwipeHintDone']: '1', [P + '_recCleanupAsked']: '1' };
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 384, height: 750 }, timezoneId: 'Asia/Tehran' });
  await ctx.addInitScript(o => { if (!sessionStorage.getItem('__seeded')) { for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__seeded', '1'); } }, BASE_LS);
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(INDEX); await page.waitForTimeout(1800);
  const R = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const t = hkMainTitle() || 'من', o = {};
    const mk = (id, day, desc, amt, acc) => ({ id, day: String(day), time: '10:0' + id.slice(1), desc, amount: amt, status: 'paid', account: acc, deletedAt: null, createdAt: 1, updatedAt: 1 });
    const setRows = rows => { const pd = emptyPeriodData(); pd.expense.sections = [{ id: 'E', title: t, rows }]; pd.income.sections = [{ id: 'I', title: t, rows: [] }]; periodData = pd; };
    /* تکراری: همان روز + همان کارت */
    setRows([mk('r1', 6, 'وام', 2200000, 'ملت'), mk('r2', 6, 'وام', 2200000, 'ملت')]); o.dupSame = HKAlerts.duplicates(t).length;
    setRows([mk('r1', 6, 'وام', 2200000, 'ملت'), mk('r2', 7, 'وام', 2200000, 'ملت')]); o.dupNextDay = HKAlerts.duplicates(t).length;
    setRows([mk('r1', 6, 'وام', 2200000, 'ملت'), mk('r2', 6, 'وام', 2200000, 'ملی')]); o.dupOtherCard = HKAlerts.duplicates(t).length;
    /* شمارهٔ ردیف */
    const sec = { rows: [1, 2, 3] };
    const dir = hkSortDir; window.hkSortDir = () => -1; o.numNewTop = [0, 1, 2].map(i => hkRowNum(sec, i)).join(',');
    window.hkSortDir = () => 1; o.numOldTop = [0, 1, 2].map(i => hkRowNum(sec, i)).join(',');
    window.hkSortDir = dir;
    /* یلدا */
    const real = window.getTodayPersian, set = (m, d) => { window.getTodayPersian = () => ({ y: 1405, m, d }); };
    o.y = [[9, 28], [9, 29], [9, 30], [10, 1], [10, 2]].map(([m, d]) => { set(m, d); return hkYaldaActive() ? 1 : 0; }).join('');
    window.getTodayPersian = real;
    /* مهاجرت ۶: صف «بعداً» پاک می‌شود */
    o.mig = (HK_MIGRATIONS || []).some(x => x && x.v === 6);
    return o;
  });
  ok(R.dupSame === 1 && R.dupNextDay === 0 && R.dupOtherCard === 0, 'تکراری فقط همان روز و همان کارت (' + R.dupSame + R.dupNextDay + R.dupOtherCard + ')');
  ok(R.numNewTop === '3,2,1' && R.numOldTop === '1,2,3', 'شمارهٔ ردیف: جدید بالا ← بالاترین عدد؛ قدیمی بالا ← بدون تغییر (' + R.numNewTop + ' / ' + R.numOldTop + ')');
  ok(R.y === '01110', 'تم یلدا فقط ۲۹ آذر تا ۱ دی فعال است (' + R.y + ')');
  ok(R.mig, 'مهاجرت ۶ (پاک‌سازی صف پیامک‌های ثبت‌نشده) هست');
  const src = require('fs').readFileSync(path.join(ROOT, 'src/js/07b-close-row-actions.js'), 'utf8');
  ok(/قسط\|اقساط/.test(src), 'پیشنهاد شرح: عبارت‌های قسط/اقساط حذف می‌شوند');
  const dr = require('fs').readFileSync(path.join(ROOT, 'android-src/HkWidgetDraw.java'), 'utf8');
  ok(/optLong\("v"\)==0L/.test(dr), 'ویجت حساب‌ها: کارت با موجودی صفر نمایش داده نمی‌شود');
  await b.close();
  ok(errs.length === 0, 'هیچ خطای JS' + (errs.length ? ': ' + errs[0] : ''));
  console.log('batch-1460: ' + passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
