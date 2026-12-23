// ۱.۴.۶۲ — مسدود کردن حساب = پنهان از مانده، آمار و فهرست؛ ردیف‌ها می‌مانند؛ برداشتن از مسدودها همه‌چیز را برمی‌گرداند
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
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Tehran' });
  await ctx.addInitScript(o => { if (!sessionStorage.getItem('__seeded')) { for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__seeded', '1'); } }, BASE_LS);
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(INDEX); await page.waitForTimeout(1800);
  const R = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)); const o = {};
    const t = getTodayPersian();
    selectedBankAccounts.push({ id: 'ba_t1', bank: 'ملی', label: 'کارتِ‌مسدود', openingBalance: 0, createdAt: { y: t.y, m: t.m, d: t.d } });
    selectedBankAccounts.push({ id: 'ba_t2', bank: 'ملت', label: 'کارتِ‌عادی', openingBalance: 0, createdAt: { y: t.y, m: t.m, d: t.d } });
    saveBankAccountsSelection();
    const mk = (tab, amt, acc) => { const r = emptyRow(tab); r.day = String(t.d); r.desc = 'x'; r.amount = amt; r.status = 'paid'; r.account = acc; return r; };
    const incSec = periodData.income.sections[0], expSec = periodData.expense.sections[0];
    incSec.rows.push(mk('income', 1000000, 'کارتِ‌مسدود'), mk('income', 400000, 'کارتِ‌عادی'));
    expSec.rows.push(mk('expense', 100000, 'کارتِ‌مسدود'));
    const sum0 = sumGlobalAccountBalances(), inc0 = sectionPaidUnpaidTotal(incSec).paid, map0 = globalAccountBalances();
    o.base = { sum: sum0, inc: inc0, hasBlocked: 'کارتِ‌مسدود' in map0 };
    /* مسدود با نام حساب */
    hkBlockAccount('', 'ملی', { senders: ['BANKX'], nodig: true, accts: ['کارتِ‌مسدود'] });
    o.hidden = hkAccHidden('کارتِ‌مسدود') && !hkAccHidden('کارتِ‌عادی');
    const map1 = globalAccountBalances();
    o.after = { sum: sumGlobalAccountBalances(), inc: sectionPaidUnpaidTotal(incSec).paid, hasBlocked: 'کارتِ‌مسدود' in map1, hasOther: 'کارتِ‌عادی' in map1 };
    o.rowsKept = incSec.rows.some(r => r.account === 'کارتِ‌مسدود') && expSec.rows.some(r => r.account === 'کارتِ‌مسدود');
    /* افزودن دوبارهٔ همان مسدود نام حساب تازه را اضافه می‌کند و تکراری نمی‌سازد */
    hkBlockAccount('', 'ملی', { senders: ['BANKX'], nodig: true, accts: ['کارتِ‌مسدود', 'دومی'] });
    o.merged = hkBlockedLoad().length === 1 && hkBlockedLoad()[0].accts.join(',') === 'کارتِ‌مسدود,دومی';
    /* برداشتن از مسدودها */
    hkUnblockSender(['BANKX']);
    o.back = { sum: sumGlobalAccountBalances(), inc: sectionPaidUnpaidTotal(incSec).paid, hid: hkAccHidden('کارتِ‌مسدود') };
    return o;
  });
  ok(R.base.hasBlocked && R.base.sum === 1300000, 'پایه: هر دو حساب در مانده ' + JSON.stringify(R.base));
  ok(R.hidden, 'حساب مسدود پنهان است و حساب عادی نه');
  ok(R.after.sum === 400000 && !R.after.hasBlocked && R.after.hasOther, 'مانده: فقط حساب عادی ' + JSON.stringify(R.after));
  ok(R.after.inc === 400000, 'آمار درآمد: ردیف حساب مسدود حساب نمی‌شود');
  ok(R.rowsKept, 'ردیف‌ها می‌مانند');
  ok(R.merged, 'مسدود تکراری ساخته نمی‌شود و نام حساب تازه به همان اضافه می‌شود');
  ok(R.back.sum === 1300000 && R.back.inc === 1400000 && !R.back.hid, 'برداشتن از مسدودها: همه‌چیز برمی‌گردد ' + JSON.stringify(R.back));
  ok(errs.length === 0, 'بدون خطای صفحه ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
})();
