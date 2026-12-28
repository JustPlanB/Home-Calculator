// ۱.۴.۶۷ — تنخواهٔ مختومه در اسلایدهای باکس هوشمند نمی‌آید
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
    const subs = loadFinancialSubjects(); subs.push({ id: 'sT1', name: 'تست‌تنخواه', highlightColor: 'g0' }); saveFinancialSubjects();
    const t = getTodayPersian();
    const mkRow = (tab, amt, fc) => { const r = emptyRow(tab); r.day = String(t.d); r.desc = 'x' + amt; r.amount = amt; r.status = 'paid'; r.account = 'کارت‌الف'; r.financialContext = fc; return r; };
    const fcIn = Object.assign(defaultFinancialContext(), { classification: 'third_party', accountType: 'project', subjectId: 'sT1', projectAmount: 20000000, personalAdvanceAmount: 0, fundingSource: 'project' });
    const fcEx = Object.assign(defaultFinancialContext(), { classification: 'third_party', accountType: 'project', subjectId: 'sT1', projectAmount: 0, personalAdvanceAmount: 5000000, fundingSource: 'project' });
    const title = periodData.income.sections[0].title;
    periodData.income.sections[0].rows.push(mkRow('income', 20000000, fcIn)); periodData.expense.sections[0].rows.push(mkRow('expense', 5000000, fcEx));
    persistCurrent(); await w(150);
    const has = () => { const D = spCollect(title); const pg = spPageProjects(D); return !!pg && /تست‌تنخواه/.test(String(pg)); };
    o.open = has();
    hkToggleSubjectClosed('sT1'); await w(100);
    o.closed = has();
    hkToggleSubjectClosed('sT1'); await w(100);
    o.reopen = has();
    return o;
  });
  ok(R.open, 'تنخواهٔ باز در اسلاید تنخواه‌های باکس هوشمند هست');
  ok(R.closed === false, 'تنخواهٔ مختومه از اسلایدها حذف می‌شود');
  ok(R.reopen, 'با باز شدن دوباره برمی‌گردد');
  ok(errs.length === 0, 'بدون خطای صفحه ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
})();
