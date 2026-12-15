// دنیای ساختگی برای آزمون هستهٔ جدید دستیار (۱.۴.۵۳). هیچ دادهٔ واقعی ندارد.
// دو «کاربر» مستقل روی یک دستگاه: fx-A و fx-B با familyCode، تنخواه و ردیف‌های جدا (نام تنخواهٔ «ساختمان» عمداً در هر دو هست و مبلغ‌ها فرق دارند).
// امروز ثابت: ۱۴۰۵/۰۹/۰۸ (ساعت ۱۱:۳۰ تهران). oracle مستقل از دستیار و با کد جدا در همین فایل است.
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const INDEX = 'file://' + (process.env.HK_INDEX ? path.resolve(process.env.HK_INDEX) : path.join(ROOT, 'index.html'));
const P = 'hesabKetabArchive_v5';
const BASE_LS = { [P + '_tourDone']: '1', [P + '_bankSetupDone']: '1', [P + '_cardSwipeHintDone']: '1', [P + '_recCleanupAsked']: '1' };
const TODAY = { y: 1405, m: 9, d: 8, iso: '2026-11-29T08:00:00Z' };
// [y, m, d, tab, desc, amount, project]   d=0 یعنی «روز نامشخص»
const A = [
  [1405, 7, 5, 'expense', 'مصالح', 1000000, 'ساختمان'], [1405, 8, 10, 'expense', 'کارگر', 2000000, 'ساختمان'], [1405, 8, 0, 'expense', 'نقشه', 300000, 'ساختمان'],
  [1405, 9, 3, 'expense', 'مصالح', 500000, 'ساختمان'], [1405, 9, 0, 'expense', 'ایزوگام', 200000, 'ساختمان'], [1405, 9, 20, 'expense', 'کارگر', 700000, 'ساختمان'],
  [1405, 8, 15, 'income', 'پیش‌پرداخت', 5000000, 'ساختمان'],
  [1405, 8, 3, 'expense', 'طراحی', 400000, 'آلفا'], [1405, 9, 2, 'expense', 'طراحی', 100000, 'آلفا'],
  [1405, 9, 2, 'expense', 'اسنپ', 85000], [1405, 8, 6, 'expense', 'اسنپ', 60000], [1405, 7, 9, 'expense', 'اسنپ', 40000],
  [1405, 9, 1, 'expense', 'نان', 40000], [1405, 8, 2, 'expense', 'نان', 30000],
  [1405, 9, 3, 'expense', 'بنزین', 100000], [1405, 8, 4, 'expense', 'بنزین', 400000], [1405, 7, 4, 'expense', 'بنزین', 300000],
  [1405, 9, 5, 'expense', 'پودر', 90000], [1405, 9, 4, 'expense', 'کافه', 500000],
  [1405, 9, 6, 'expense', 'پیتزا', 120000], [1405, 9, 7, 'income', 'پیتزا', 500000], [1405, 8, 12, 'expense', 'پیتزا', 110000], [1405, 8, 13, 'income', 'پیتزا', 450000],
  [1405, 9, 1, 'income', 'حقوق', 9000000], [1405, 8, 1, 'income', 'حقوق', 9000000], [1405, 7, 1, 'income', 'حقوق', 8000000],
  [1405, 9, 7, 'expense', 'رستوران', 300000], [1405, 8, 8, 'expense', 'رستوران', 250000]
];
const B = [
  [1405, 8, 2, 'expense', 'مصالح', 111000, 'ساختمان'], [1405, 9, 2, 'expense', 'کارگر', 222000, 'ساختمان'], [1405, 9, 3, 'expense', 'تاکسی', 33000],
  [1405, 9, 1, 'income', 'حقوق', 5000000], [1405, 8, 5, 'expense', 'نان', 20000], [1405, 9, 4, 'expense', 'باغ', 77000, 'باغ']
];
const FX = {
  A: { code: 'AAAA11', rows: A, projects: [{ id: 'pjA1', name: 'ساختمان' }, { id: 'pjA2', name: 'آلفا' }] },
  B: { code: 'BBBB22', rows: B, projects: [{ id: 'pjB1', name: 'ساختمان' }, { id: 'pjB2', name: 'باغ' }] }
};
const key = (r) => r[0] * 10000 + r[1] * 100 + r[2];
const todayKey = (t) => (t || TODAY).y * 10000 + (t || TODAY).m * 100 + (t || TODAY).d;
// ---------- oracle (مستقل از دستیار) ----------
const ORA = {
  rows: (name) => FX[name].rows,
  sum: (name, f) => { let s = 0, c = 0; FX[name].rows.forEach((r) => { if (f(r)) { s += r[5]; c++; } }); return { sum: s, count: c }; },
  month: (name, tab, m, extra) => ORA.sum(name, (r) => r[3] === tab && r[1] === m && (!extra || extra(r))),
  // تنخواه تا امروز: از اولین تراکنش تاریخ‌دار تنخواه؛ روز=۰: ماهِ گذشته ← در جمع، ماهِ جاری ← تاریخ نامشخص، ماهِ آینده ← آینده؛ بعد از امروز ← آینده
  project: (name, proj, tab, t) => {
    const tk = todayKey(t), cur = (t || TODAY).y * 100 + (t || TODAY).m, out = { in: { sum: 0, count: 0 }, later: { sum: 0, count: 0 }, undated: { sum: 0, count: 0 }, first: null };
    FX[name].rows.filter((r) => r[6] === proj).forEach((r) => { if (r[2] > 0 && (out.first === null || key(r) < out.first)) out.first = key(r); });
    FX[name].rows.filter((r) => r[6] === proj && (!tab || r[3] === tab)).forEach((r) => {
      const ym = r[0] * 100 + r[1], put = (b) => { out[b].sum += r[5]; out[b].count++; };
      if (r[2] > 0) put(key(r) <= tk ? 'in' : 'later'); else if (ym < cur) put('in'); else if (ym === cur) put('undated'); else put('later');
    });
    return out;
  }
};
// ---------- صفحه ----------
async function open(opts) {
  opts = opts || {};
  const b = await chromium.launch(), errs = [], net = [];
  const ctx = await b.newContext({ viewport: { width: 384, height: 750 }, timezoneId: opts.tz || 'Asia/Tehran', locale: 'fa-IR' });
  await ctx.addInitScript((o) => { if (!sessionStorage.getItem('__seeded')) { for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__seeded', '1'); } }, Object.assign({}, BASE_LS, opts.ls || {}));
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(opts.iso || TODAY.iso));
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) net.push(r.url()); });
  await page.goto(INDEX); await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__nav = []; window.__jump = []; const ng = window.hkAsstNavGo; window.hkAsstNavGo = function (n) { if (_hkAsstDry) return; window.__nav.push(n && n.id); }; window.hkAsstJump = function (it) { window.__jump.push(it && it.id); }; });
  const load = (name) => page.evaluate(({ spec }) => {
    familyCode = spec.code;
    const t = hkMainTitle() || 'من', store = {}; let n = 0;
    spec.rows.forEach((r) => {
      const k = periodKey(r[0], r[1]);
      const pd = store[k] || (store[k] = (function () { const p = emptyPeriodData(); p.expense.sections = [{ id: 'E', title: t, rows: [] }]; p.income.sections = [{ id: 'I', title: t, rows: [] }]; return p; })());
      const row = { id: 'x' + (n++), day: r[2] ? String(r[2]) : '', desc: r[4], amount: r[5], status: 'paid', account: '', deletedAt: null, createdAt: 1, updatedAt: 1 };
      if (r[6]) { const sub = spec.projects.filter((s) => s.name === r[6])[0]; row.financialContext = { classification: 'third_party', accountType: 'project', ownerId: '', ownerName: '', subjectId: sub.id, subjectName: sub.name, fundingSource: 'subject', projectAmount: r[5], personalAdvanceAmount: 0 }; }
      pd[r[3]].sections[0].rows.push(row); try { hkCatStampRow(row, true); } catch (e) {}
    });
    _financialSubjects = spec.projects.map((p, i) => ({ id: p.id, name: p.name, highlightColor: 'g0' }));
    archive = {}; Object.keys(store).forEach((k) => { archive[k] = store[k]; });
    periodData = JSON.parse(JSON.stringify(store[periodKey(currentYear, currentMonth)] || emptyPeriodData())); _savings = { v: 1, items: [], prices: {} };
    try { _hkAsstCtx = null; _hkAsstPending = null; _hkAsstLastTarget = null; _hkAsstLastList = null; hkAsstChainReset(); } catch (e) {}
    try { if (HK_CONV) hkConvReset('test_load'); } catch (e) {}
    return { cy: currentYear, cm: currentMonth, today: getTodayPersian() };
  }, { spec: typeof name === 'string' ? FX[name] : name });
  const flag = (on) => page.evaluate((on) => { hkNluExpSet(on); return hkNluExpOn(); }, on);
  // پرسش‌های پشت‌سرهم؛ خروجی فشرده و بی‌اثر بر دادهٔ برنامه
  const ask = (qs) => page.evaluate((qs) => qs.map((q) => {
    let r; try { r = hkAsstAsk(q); } catch (e) { return { q, err: String(e && e.stack || e).slice(0, 400) }; }
    const n = r.nlu || {}, d = r.data || {};
    return { q, route: r.route || '', kind: r.kind, tool: r.tool || '', args: (r.cmd && r.cmd.args) || null, text: String(r.text || ''), sug: r.suggestions || [], reply_id: r.reply_id || '', engine: r.engine || '', why: n.reason || '',
      data: { avg: d.avg, max: d.max, min: d.min, sum: d.sum, count: d.count, total: d.total, expenseSum: d.expenseSum, incomeSum: d.incomeSum, balance: d.balance, items: d.items ? d.items.map((i) => ({ desc: i.desc, amount: i.amount, y: i.y, m: i.m, day: i.day })) : null, groups: d.groups ? d.groups.map((g) => ({ key: g.key, sum: g.sum, count: g.count })) : null,
        a: d.a ? { expenseSum: d.a.expenseSum, incomeSum: d.a.incomeSum } : null, b: d.b ? { expenseSum: d.b.expenseSum, incomeSum: d.b.incomeSum } : null, later: d.later || null, undated: d.undated || null, before: d.before || null, no_dated: d.no_dated, from: d.from || null, to: d.to || null, chart: d.items && d.by ? d.items.map((i) => ({ label: i.label, sum: i.sum })) : null },
      project_range: r.project_range || null, exec: n.exec || null, nlu: { route: n.route, reason: n.reason, op: n.op, time_kind: n.time_kind, fallback: n.fallback, violations: n.violations, declined: n.declined, via: n.via }, nav: (window.__nav || []).slice(), jump: (window.__jump || []).slice() };
  }), qs);
  const resetNav = () => page.evaluate(() => { window.__nav = []; window.__jump = []; });
  return { page, ask, load, flag, resetNav, errs, net, close: () => b.close() };
}
module.exports = { open, FX, ORA, TODAY, todayKey };
