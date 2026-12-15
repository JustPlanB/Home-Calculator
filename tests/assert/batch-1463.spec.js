// ۱.۴.۵۶ — جیب به جیب: باکس ثبت پیامکِ «واریز» هم مثل «برداشت» خودش «جیب به جیب» را در شرح می‌گذارد (جفت: ثبت‌شده یا در صف).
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
    selectedBankAccounts.length = 0;
    selectedBankAccounts.push({ id: 'a1', bank: 'بانک ملت', label: 'ملت نمونه', openingBalance: 0, createdAt: { y: 1400, m: 1 } });
    selectedBankAccounts.push({ id: 'a2', bank: 'بانک ملی', label: 'ملی نمونه', openingBalance: 0, createdAt: { y: 1400, m: 1 } });
    const t = getTodayPersian(), tt = hkMainTitle();
    const mk = (tab, acc, amt) => Object.assign(emptyRow(tab), { day: String(t.d), desc: tab === 'expense' ? 'برداشت بانکی' : 'واریز بانکی', amount: amt, status: 'paid', account: acc });
    const openBox = async (type, bank, amt) => {
      const pe = { type, amount: amt, bank, day: String(t.d), month: t.m, year: t.y, raw: 'x' + Math.random(), balance: null };
      pendingSmsEntry = pe; openSmsConfirmModal(pe); await w(500);
      const bs = document.getElementById('smsConfirmBank'); if (bs) { bs.value = bank; bs.dispatchEvent(new Event('change', { bubbles: true })); }
      await w(300);
      const v = (document.getElementById('smsConfirmDesc') || {}).value;
      try { closeSmsConfirmModal('x'); } catch (e) {} await w(200); return v;
    };
    /* واقع‌گرایانه: پیامک فقط نام بانک را دارد و حساب را کاربر بعد از باز شدن باکس انتخاب می‌کند */
    const openReal = async (type, bankName, label, amt) => {
      const pe = { type, amount: amt, bank: bankName, day: String(t.d), month: t.m, year: t.y, raw: 'r' + Math.random(), balance: null };
      pendingSmsEntry = pe; openSmsConfirmModal(pe); await w(700);
      const d = document.getElementById('smsConfirmDesc'), r = { before: d.value };
      const bs = document.getElementById('smsConfirmBank'); bs.value = label; bs.dispatchEvent(new Event('change', { bubbles: true })); await w(250);
      r.after = d.value;
      bs.value = ''; bs.dispatchEvent(new Event('change', { bubbles: true })); await w(250); r.cleared = d.value;
      try { closeSmsConfirmModal('x'); } catch (e) {} await w(200); return r;
    };
    {
      const ex0 = findSectionByTitle('expense', tt), inc0 = findSectionByTitle('income', tt);
      ex0.rows = [mk('expense', 'ملت نمونه', 500000)]; inc0.rows = []; persistCurrent();
      o.realDep = await openReal('income', 'بانک ملی', 'ملی نمونه', 500000);
      ex0.rows = []; inc0.rows = [mk('income', 'ملی نمونه', 500000)]; persistCurrent();
      o.realWd = await openReal('expense', 'بانک ملت', 'ملت نمونه', 500000);
    }
    /* ۱) برداشت از ملت ثبت‌شده؛ حالا پیامک واریز به ملی */
    const ex = findSectionByTitle('expense', tt), inc = findSectionByTitle('income', tt);
    ex.rows = [mk('expense', 'ملت نمونه', 500000)]; inc.rows = []; persistCurrent();
    o.depAfterWd = await openBox('income', 'ملی نمونه', 500000);
    /* ۲) واریز به ملی ثبت‌شده؛ حالا پیامک برداشت از ملت */
    ex.rows = []; inc.rows = [mk('income', 'ملی نمونه', 500000)]; persistCurrent();
    o.wdAfterDep = await openBox('expense', 'ملت نمونه', 500000);
    /* ۳) برداشت با کارمزد کوچک، واریز مبلغ کمتر */
    ex.rows = [mk('expense', 'ملت نمونه', 500600)]; inc.rows = []; persistCurrent();
    o.depFee = await openBox('income', 'ملی نمونه', 500000);
    /* ۴) هیچ جفتی نیست */
    ex.rows = []; inc.rows = []; persistCurrent();
    o.none = await openBox('income', 'ملی نمونه', 500000);
    /* ۵) هر دو پیامک در صف */
    const q1 = { type: 'expense', amount: 500000, bank: 'ملت نمونه', day: String(t.d), month: t.m, year: t.y, raw: 'q1' };
    smsPendingQueue.length = 0; smsPendingQueue.push(q1);
    o.depQueued = await openBox('income', 'ملی نمونه', 500000);
    smsPendingQueue.length = 0;
    return o;
  });
  ok(R.depAfterWd === 'جیب به جیب', 'برداشت ثبت‌شده، واریز می‌آید ← شرح «جیب به جیب» (' + R.depAfterWd + ')');
  ok(R.wdAfterDep === 'جیب به جیب', 'واریز ثبت‌شده، برداشت می‌آید ← شرح «جیب به جیب» (' + R.wdAfterDep + ')');
  ok(R.depFee === 'جیب به جیب', 'با کارمزد کوچک هم جفت می‌شود (' + R.depFee + ')');
  ok(R.none !== 'جیب به جیب', 'بی جفت، شرح جیب به جیب نمی‌شود (' + R.none + ')');
  ok(R.depQueued === 'جیب به جیب', 'جفت در صف ثبت: واریز «جیب به جیب» (' + R.depQueued + ')');
  ok(R.realDep.before !== 'جیب به جیب' && R.realDep.after === 'جیب به جیب' && R.realDep.cleared === '', 'واریز: بعد از انتخاب حسابِ جفت، «جیب به جیب» پیشنهاد می‌شود؛ با برداشتن حساب برمی‌گردد (' + JSON.stringify(R.realDep) + ')');
  ok(R.realWd.after === 'جیب به جیب' && R.realWd.cleared === '', 'برداشت هم همین‌طور (' + JSON.stringify(R.realWd) + ')');
  await b.close();
  ok(errs.length === 0, 'هیچ خطای JS' + (errs.length ? ': ' + errs[0] : ''));
  console.log('batch-1463: ' + passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
