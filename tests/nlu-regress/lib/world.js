'use strict';
/* باز کردن خود نرم‌افزار (index.html یا ساختهٔ APK با HK_INDEX) روی دادهٔ ساختگی fx-R1، فقط در حافظهٔ صفحهٔ آزمایشی.
   ساعت صفحه روی ۱۴۰۵/۰۹/۰۷ ثابت است و ماه باز نرم‌افزار آبان ۱۴۰۵؛ مثل وضعیت گوشی در گفتگوی واقعی. */
const path = require('path');
const { chromium } = require('playwright');
const FX = require('./fixture.js');
const ROOT = path.join(__dirname, '..', '..', '..');
const P = 'hesabKetabArchive_v5';
const LS = { [P + '_tourDone']: '1', [P + '_bankSetupDone']: '1', [P + '_cardSwipeHintDone']: '1', [P + '_recCleanupAsked']: '1', [P + '_ledMig1356']: '1', [P + '_catCustom']: JSON.stringify(FX.CUSTOM_CATS) };

async function open(indexPath) {
  const INDEX = path.resolve(indexPath || process.env.HK_INDEX || path.join(ROOT, 'index.html'));
  const b = await chromium.launch(), c = await b.newContext({ timezoneId: 'Asia/Tehran', locale: 'fa-IR' });
  /* HK_NLU_EXP=1: همان مجموعه با «آزمایش موتور جدید دستیار» روشن (فقط برای سنجش؛ خط مبنا را عوض نکنید) */
  await c.addInitScript((o) => { for (const k in o) localStorage.setItem(k, o[k]); }, process.env.HK_NLU_EXP === '1' ? Object.assign({ [P + '_asstNluExp']: '1' }, LS) : LS);
  const pg = await c.newPage(); const errs = [];
  await pg.clock.setFixedTime(new Date(FX.TODAY.iso));
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('file://' + INDEX); await pg.waitForTimeout(1500);
  const setup = await pg.evaluate((fx) => {
    const store = {};
    const sec = (tab) => fx.SECTIONS.map((s, i) => ({ id: 'S' + i + tab[0], title: s, rows: [] }));
    fx.ROWS.forEach((r) => {
      const k = periodKey(r.y, r.m);
      const pd = store[k] || (store[k] = (() => { const p = emptyPeriodData(); p.expense.sections = sec('expense'); p.income.sections = sec('income'); return p; })());
      const row = { id: r.id, day: String(r.d), desc: r.desc, amount: r.amount, status: r.status || 'paid', account: r.account || '', deletedAt: null, createdAt: 1, updatedAt: 1 };
      if (r.transfer) row.p2p = true;
      if (r.project) row.financialContext = { classification: 'third_party', accountType: 'project', ownerId: '', ownerName: '', subjectId: 'pj' + fx.PROJECTS.indexOf(r.project), subjectName: r.project, fundingSource: 'subject', projectAmount: r.amount, personalAdvanceAmount: 0 };
      if (r.cat && r.cat !== 'other' && r.tab === 'expense') { row.cats = [r.cat]; row.catKey = HKCategorizer.normalize(r.desc); }
      pd[r.tab].sections[fx.SECTIONS.indexOf(r.section)].rows.push(row);
    });
    const ok = periodKey(fx.OPEN.y, fx.OPEN.m);
    store[ok].ledger = { sections: fx.LEDGER.map((l, i) => ({ id: 'L' + (i + 1), personA: l.debtor, personB: l.creditor, rows: [{ id: 'lr' + i, day: '1', desc: 'قرض', amount: l.amount, status: 'debt', settled: false, deletedAt: null, createdAt: 1, updatedAt: 1 }] })), nextId: fx.LEDGER.length + 1 };
    _financialSubjects = fx.PROJECTS.map((n, i) => ({ id: 'pj' + i, name: n, highlightColor: 'g' + i }));
    selectedBankAccounts.length = 0; fx.ACCOUNTS.forEach((a, i) => selectedBankAccounts.push({ id: 'ba' + i, bank: '', label: a }));
    archive = {}; Object.keys(store).forEach((k) => { archive[k] = store[k]; });
    currentYear = fx.OPEN.y; currentMonth = fx.OPEN.m;
    periodData = JSON.parse(JSON.stringify(store[ok]));
    _savings = { v: 1, items: [], prices: {} };
    let nets = []; try { nets = ledgerPairNets(); } catch (e) { nets = String(e && e.message || e); }
    let rowsSeen = 0; try { rowsSeen = hkAsstRows().length; } catch (e) {}
    /* دستهٔ نرم‌افزار برای هر ردیف (برای گزارش هم‌خوانی fixture با دسته‌بند؛ مرجع امتیازدهی نیست) */
    const appCat = {}; try { hkAsstRows().forEach((r) => { if (r.tab === 'expense') appCat[r.id] = hkAsstCatOf(r); }); } catch (e) {}
    return { today: getTodayPersian(), open: { y: currentYear, m: currentMonth }, nets, rowsSeen, appCat, version: (typeof APP_VERSION !== 'undefined' ? APP_VERSION : null) };
  }, FX);
  return { b, pg, errs, setup, INDEX };
}

/* اجرای یک گفتگو (زمینه پاک در آغاز) و برداشتن عکس فوری هر پاسخ */
function runTurns(pg, turns) {
  return pg.evaluate((turns) => {
    try { hkAsstChainReset(); } catch (e) {} _hkAsstCtx = null; try { hkConvReset('test'); } catch (e) {}
    try { _hkAsstPending = null; } catch (e) {} try { _hkAsstLastTarget = null; } catch (e) {} try { _hkAsstLastList = null; } catch (e) {}
    const INS_PERIOD = /^insights\.(overview|top|trend|monthavg|share|advice|budget|daily|anomaly|recurring|forecast|savings|balance|why)$/;
    return turns.map((q) => {
      let r; try { r = hkAsstAsk(q); } catch (e) { return { q, err: String(e && e.message || e) }; }
      const d = r.data || {}, args = (r.cmd && r.cmd.args) || null, tr = r.trace || {}, ch = tr.chain || {};
      let period = null;
      try { if (r.tool && INS_PERIOD.test(r.tool)) { const p = hkAsstPeriodOf(args || {}); period = { kind: p.kind, y: p.y, m: p.m, from: p.from, to: p.to }; } } catch (e) {}
      const items = Array.isArray(d.items) ? d.items : null;
      return {
        q, kind: r.kind, tool: r.tool || '', explain: (r.cmd && r.cmd.explain) || '', args, decision: r.decision || '', why: r.why || '', engine: r.engine || tr.engine || '',
        text: String(r.text || ''), sug: r.suggestions || [], period,
        data: {
          sum: typeof d.sum === 'number' ? d.sum : null, count: typeof d.count === 'number' ? d.count : null, avg: typeof d.avg === 'number' ? d.avg : null, total: typeof d.total === 'number' ? d.total : null,
          incomeSum: d.incomeSum, expenseSum: d.expenseSum, tab: d.tab || null, by: d.by || null, label: d.label || null,
          items: items ? items.map((x) => ({ id: x.id || null, amount: x.amount != null ? x.amount : x.sum, label: x.label || null, cid: x.id || null, sum: x.sum })) : null,
          cats: Array.isArray(d.cats) ? d.cats.map((c) => ({ id: c.id, label: c.label, sum: c.sum, share: c.share })) : null,
          groups: Array.isArray(d.groups) ? d.groups.map((g) => ({ key: g.key, sum: g.sum, count: g.count })) : null,
          a: d.a || null, b: d.b || null, list: Array.isArray(d.list) ? d.list : null, projects: Array.isArray(d.projects) ? d.projects.map((p) => p.name) : null,
          projectsFull: Array.isArray(d.projects) ? d.projects.map((p) => ({ name: p.name, incomeSum: p.incomeSum, expenseSum: p.expenseSum })) : null,
          item: d.item || null, found: d.found
        },
        selIds: ch.match && ch.match.selection && !ch.match.selection.ids_truncated ? ch.match.selection.ids : null
      };
    });
  }, turns);
}
module.exports = { open, runTurns };
