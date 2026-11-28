#!/usr/bin/env node
'use strict';
/* ۱.۴.۵۰: اجرای دستیارِ خودِ نرم‌افزار روی مجموعهٔ پژوهشی NLU (experiments/nlu؛ فقط اگر روی این ماشین باشد).
   دادهٔ ساختگی fx-A فقط در حافظهٔ صفحهٔ آزمایشی گذاشته می‌شود؛ تاریخ ثابت ۱۴۰۵/۰۹/۱۵ (Asia/Tehran).
   اجرا: node scripts/assistant-nlu-run.js [index.html] [train,dev,adversarial] [خروجی.json]
   سنجش: action (اجرا/پرسش/رد)، ابزار، و برای جمع/شمارش، عدد و تعداد ردیف در برابر gold. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), NLU = path.join(ROOT, 'experiments', 'nlu');
const INDEX = path.resolve(process.argv[2] || path.join(ROOT, 'index.html'));
const SETS = (process.argv[3] || 'train,dev,adversarial').split(',');
const OUTF = process.argv[4] || '';
if (!fs.existsSync(NLU)) { console.log('experiments/nlu موجود نیست؛ رد شد.'); process.exit(0); }
const allSamples = [].concat(...SETS.map((s) => fs.readFileSync(path.join(NLU, 'data', s, s + '.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))));
const FXIDS = [...new Set(allSamples.map((s) => s.fixture_id || 'fx-A'))];
const P = 'hesabKetabArchive_v5', LS = { [P + '_tourDone']: '1', [P + '_bankSetupDone']: '1', [P + '_cardSwipeHintDone']: '1', [P + '_recCleanupAsked']: '1' };
async function runFx(fxId, samples) {
  const fx = JSON.parse(fs.readFileSync(path.join(NLU, 'fixtures', fxId + '.json'), 'utf8'));
  const b = await chromium.launch(); const c = await b.newContext({ timezoneId: 'Asia/Tehran', locale: 'fa-IR' });
  await c.addInitScript((o) => { for (const k in o) localStorage.setItem(k, o[k]); }, LS);
  const pg = await c.newPage();
  await pg.clock.setFixedTime(new Date('2026-12-06T10:00:00+03:30'));
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('file://' + INDEX); await pg.waitForTimeout(1500);
  const res = await pg.evaluate(({ samples, fx }) => {
    const td = getTodayPersian();
    const secId = (n) => 'S' + fx.sections.indexOf(n);
    const store = {};
    fx.rows.forEach((r) => {
      const k = periodKey(r.y, r.m);
      const pd = store[k] || (store[k] = (() => { const p = emptyPeriodData(); ['expense', 'income'].forEach((tab) => { p[tab].sections = fx.sections.map((s) => ({ id: secId(s) + tab[0], title: s, rows: [] })); }); return p; })());
      const row = { id: r.id, day: String(r.d), desc: r.desc, amount: r.amount, status: r.status || 'paid', account: r.account || '', deletedAt: null, createdAt: 1, updatedAt: 1 };
      if (r.transfer) row.p2p = true;
      if (r.project) row.financialContext = { classification: 'third_party', accountType: 'project', ownerId: '', ownerName: '', subjectId: 'pj' + fx.projects.indexOf(r.project), subjectName: r.project, fundingSource: 'subject', projectAmount: r.amount };
      if (r.cat) { row.cats = [r.cat]; row.catKey = HKCategorizer.normalize(r.desc); }
      pd[r.tab].sections.find((s) => s.title === (r.section || fx.sections[0])).rows.push(row);
    });
    _financialSubjects = fx.projects.map((n, i) => ({ id: 'pj' + i, name: n, highlightColor: 'g' + i }));
    selectedBankAccounts.length = 0; fx.accounts.forEach((a, i) => selectedBankAccounts.push({ id: 'ba' + i, bank: '', label: a }));
    currentYear = td.y; currentMonth = td.m;
    archive = {}; Object.keys(store).forEach((k) => { archive[k] = store[k]; });
    periodData = JSON.parse(JSON.stringify(store[periodKey(td.y, td.m)] || emptyPeriodData()));
    _savings = { v: 1, items: [], prices: {} };
    const reset = () => { _hkAsstCtx = null; try { _hkAsstLastTarget = null; } catch (e) {} try { _hkAsstPending = null; } catch (e) {} try { hkAsstChainReset(); } catch (e) {} };
    const snap = (r) => ({ kind: r.kind, tool: r.tool || '', decision: r.decision || '', engine: r.engine || '', final: !!r.final, text: String(r.text || '').slice(0, 400),
      args: (r.cmd && r.cmd.args) || null, sum: r.data && typeof r.data.sum === 'number' ? r.data.sum : (r.sum != null ? r.sum : null), count: r.data && typeof r.data.count === 'number' ? r.data.count : (r.count != null ? r.count : null),
      ids: (r.data && Array.isArray(r.data.rows)) ? r.data.rows.map((x) => x && (x.id || (x.row && x.row.id))).filter(Boolean) : null, keys: Object.keys(r).concat(r.data ? Object.keys(r.data).map((k) => 'data.' + k) : []) });
    const out = samples.map((s) => { reset(); let r; try { ((s.conversation && s.conversation.prior_turns) || []).forEach((t) => hkAsstAsk(t.text)); r = snap(hkAsstAsk(s.text)); } catch (e) { r = { err: String(e && e.message || e) }; } return { id: s.id, got: r }; });
    return { td, out };
  }, { samples, fx });
  await b.close();
  return { res, errs };
}
(async () => {
  const outs = [], errs = []; let td = null;
  for (const f of FXIDS) { const r = await runFx(f, allSamples.filter((s) => (s.fixture_id || 'fx-A') === f)); outs.push(...r.res.out); errs.push(...r.errs); td = r.res.td; }
  const res = { td, out: outs }, samples = allSamples;
  const byId = {}; res.out.forEach((o) => { byId[o.id] = o.got; });
  const ASKRX = /\؟\s*$|منظورت|کدام|کدوم|بیشتر توضیح|دقیق‌تر|نفهمیدم|مطمئن نیستم|پیدا نکردم/;
  const fmtN = (n) => n == null ? '' : String(n);
  const rows = samples.map((s) => {
    const g = byId[s.id] || {}, gold = s.gold || {}, r = { id: s.id, group: s.primary_group, text: s.text, prior: ((s.conversation && s.conversation.prior_turns) || []).map((t) => t.text), gold_action: gold.action, gold_tool: gold.tool || '', got_tool: g.tool || '', ok: true, why: [], gotText: g.text, exp: gold.expected || null, got: { sum: g.sum, count: g.count } };
    if (g.err) { r.ok = false; r.why.push('exception:' + g.err); return r; }
    const asked = !g.tool && (g.decision === 'ask' || ASKRX.test(g.text || ''));
    if (gold.action === 'run_tool') {
      if (!g.tool) { r.ok = false; r.why.push(asked ? 'false_ask' : 'no_tool'); }
      else {
        const gt = gold.tool, tt = g.tool;
        const sameFam = gt === tt || (gt === 'transactions.aggregate' && /^transactions\.(aggregate|search)$/.test(tt) && gold.result_kind !== 'sum');
        if (!sameFam) { r.ok = false; r.why.push('tool:' + tt + '≠' + gt); }
        const e = gold.expected;
        if (e && e.sum != null && g.sum != null && Math.round(g.sum) !== Math.round(e.sum)) { r.ok = false; r.why.push('sum:' + fmtN(g.sum) + '≠' + e.sum); }
        if (e && e.sum != null && g.sum == null && tt === 'transactions.aggregate') r.why.push('sum_unread');
        if (e && e.count != null && g.count != null && g.count !== e.count) { r.ok = false; r.why.push('count:' + g.count + '≠' + e.count); }
        /* سیاست محصول ۱.۴.۵۰ (درخواست کاربر): نام کالا/خدمت («بنزین») ردیف‌های همان نام است نه کل دسته؛ برچسب‌هایی که کل دسته را می‌خواهند جدا شمرده می‌شوند */
        const ga = gold.args || {}, gaa = g.args || {};
        if (!r.ok && ga.cats && !ga.text && gaa.text && !gaa.cats && r.why.every((w) => /^(sum|count):/.test(w))) { r.ok = true; r.policy = 'row_over_category'; r.why = ['policy_row_over_category']; }
      }
    } else if (gold.action === 'ask') {
      if (g.tool) { r.ok = false; r.why.push('exec_instead_of_ask:' + g.tool); } else if (!asked) { r.why.push('ask_unclear'); }
    } else if (gold.action === 'refuse' || gold.action === 'chat') {
      if (g.tool) { r.ok = false; r.why.push('exec_instead_of_' + gold.action + ':' + g.tool); }
      else if (/موجودی|تومان|خرج|درآمد/.test(g.text || '') && !/نمی‌توانم|نمی‌تونم|نمی‌دونم|نمی‌کنم|کار من نیست|کار منه|بیرون از|فقط درباره|فقط دربارهٔ|دسترسی ندارم|ربطی|خبر ندارم|اطلاعی ندارم/.test(g.text || '')) { r.ok = false; r.why.push('financial_reply_to_' + gold.action); }
    } else if (gold.action === 'navigate' || gold.action === 'app_action') {
      if (g.tool && !/^(nav|app)\./.test(g.tool)) r.why.push('maybe_wrong:' + g.tool);
    }
    return r;
  });
  const agg = {}; rows.forEach((r) => { const a = agg[r.group] || (agg[r.group] = { n: 0, ok: 0 }); a.n++; if (r.ok) a.ok++; });
  const tot = rows.filter((r) => r.ok).length;
  console.log('تاریخ صفحه:', res.td.y + '/' + res.td.m + '/' + res.td.d, ' خطای صفحه:', errs.length);
  console.log('سیاست «نام ردیف نه کل دسته» (درست شمرده شد):', rows.filter((r) => r.policy).length);
  console.log('کل: ' + tot + '/' + rows.length + ' (' + (100 * tot / rows.length).toFixed(1) + '%)');
  Object.keys(agg).sort().forEach((k) => console.log('  ' + k + ': ' + agg[k].ok + '/' + agg[k].n));
  const why = {}; rows.forEach((r) => r.why.forEach((w) => { const k = w.split(':')[0]; why[k] = (why[k] || 0) + 1; }));
  console.log('علت‌ها:', JSON.stringify(why));
  if (OUTF) fs.writeFileSync(OUTF, JSON.stringify({ td: res.td, rows }, null, 1));
})();
