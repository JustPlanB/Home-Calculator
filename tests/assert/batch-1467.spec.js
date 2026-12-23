// ۱.۴.۶۲ — تنخواه: «تسویه شد» روی ردیف، «مختومه شود/باز شود» روی تنخواه، موجودی اولیهٔ کارت تازه = ردیف درآمد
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
    const t = getTodayPersian(), set = new Set(['کارت‌الف']);
    const mkRow = (tab, amt, fc) => { const r = emptyRow(tab); r.day = String(t.d); r.desc = 'x' + amt; r.amount = amt; r.status = 'paid'; r.account = 'کارت‌الف'; r.financialContext = fc; return r; };
    const fcIn = Object.assign(defaultFinancialContext(), { classification: 'third_party', accountType: 'project', subjectId: 'sT1', projectAmount: 20000000, personalAdvanceAmount: 0, fundingSource: 'subject' });
    const fcEx = Object.assign(defaultFinancialContext(), { classification: 'third_party', accountType: 'project', subjectId: 'sT1', projectAmount: 0, personalAdvanceAmount: 5000000, fundingSource: 'personal' });
    const rIn = mkRow('income', 20000000, fcIn), rEx = mkRow('expense', 5000000, fcEx);
    periodData.income.sections[0].rows.push(rIn); periodData.expense.sections[0].rows.push(rEx);
    const mk = '<=' + periodKey(currentYear, currentMonth);
    const snap = () => ({ cash: projectMoneyOnAccounts('sT1', set, mk), rec: projectReceivableOnAccounts('sT1', set, mk), touch: projectTouchesAccounts('sT1', set, mk) });
    o.base = snap();
    const tot0 = sectionPaidUnpaidTotal(periodData.income.sections[0]).paid;
    /* تسویهٔ ردیف واریزی: موجودی تنخواه روی کارت کم می‌شود */
    hkToggleTkSettled(rIn, 'sT1'); o.afterSettleIn = snap(); o.inFlag = rIn.tkSettled === true;
    hkToggleTkSettled(rEx, 'sT1'); o.afterSettleEx = snap();
    hkToggleTkSettled(rIn, 'sT1'); hkToggleTkSettled(rEx, 'sT1'); o.back = snap();
    /* مختومه */
    hkToggleSubjectClosed('sT1'); o.closed = getSubjectById('sT1').closed === true; o.afterClose = snap();
    o.totClosed = sectionPaidUnpaidTotal(periodData.income.sections[0]).paid; o.tot0 = tot0;
    o.rowsKept = periodData.income.sections[0].rows.includes(rIn) && periodData.expense.sections[0].rows.includes(rEx);
    openSubjectsModal(); await w(300);
    const card = document.querySelector('#subjectsList .project-card[data-id="sT1"]');
    o.listClosed = !!card && card.classList.contains('is-closed') && !!document.querySelector('#subjectsList .project-closed-title');
    o.saved = JSON.parse(localStorage.getItem(SUBJECTS_KEY) || '[]').some(x => x.id === 'sT1' && x.closed === true);
    hkToggleSubjectClosed('sT1'); o.reopen = !getSubjectById('sT1').closed; o.afterOpen = snap();
    /* موجودی اولیهٔ کارت تازه */
    const n0 = periodData.income.sections.reduce((a, s) => a + s.rows.length, 0);
    o.added = hkAddOpeningIncomeRow('کارت‌ب', 7000000);
    const op = []; periodData.income.sections.forEach(s => s.rows.forEach(r => { if (r.account === 'کارت‌ب' && r.desc === 'موجودی اولیه') op.push(r); }));
    o.openRow = op.length === 1 && op[0].amount === 7000000 && op[0].status === 'paid';
    o.openInTotal = sectionPaidUnpaidTotal(periodData.income.sections[0]).paid >= 7000000;
    return o;
  });
  ok(R.base.cash === 20000000 && R.base.rec === 5000000 && R.base.touch, 'پایه: موجودی تنخواه ۲۰ میلیون و طلب ۵ میلیون روی کارت ' + JSON.stringify(R.base));
  ok(R.inFlag && R.afterSettleIn.cash === 0 && R.afterSettleIn.rec === 5000000, 'تسویهٔ ردیف واریزی: موجودی تنخواه کم می‌شود ' + JSON.stringify(R.afterSettleIn));
  ok(R.afterSettleEx.rec === 0, 'تسویهٔ ردیف مخارج: طلب صفر می‌شود');
  ok(R.back.cash === R.base.cash && R.back.rec === R.base.rec, 'برگشت از تسویه: همه‌چیز مثل اول');
  ok(R.closed && R.afterClose.cash === 0 && R.afterClose.rec === 0 && !R.afterClose.touch, 'مختومه: دایرهٔ تنخواه و طلب/بدهی از کارت می‌رود ' + JSON.stringify(R.afterClose));
  ok(R.totClosed < R.tot0, 'مختومه: ردیف‌ها در جمع درآمد/مخارج حساب نمی‌شوند ' + [R.tot0, R.totClosed]);
  ok(R.rowsKept, 'ردیف‌ها می‌مانند');
  ok(R.listClosed && R.saved, 'تنخواه مختومه پایین فهرست زیر سرتیتر «مختومه‌ها» و ذخیره‌شده');
  ok(R.reopen && R.afterOpen.cash === R.base.cash && R.afterOpen.rec === R.base.rec, 'باز شود: همه‌چیز برمی‌گردد');
  ok(R.added && R.openRow && R.openInTotal, 'موجودی اولیهٔ کارت تازه: یک ردیف «موجودی اولیه» در درآمد و در جمع حساب می‌شود');
  ok(errs.length === 0, 'بدون خطای صفحه ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
})();
