#!/usr/bin/env node
'use strict';
/* اجرای سایهٔ Request نسخهٔ ۲ (مرحلهٔ E1) با انتظارهای ترجمه‌شده از v1 (lib/label-v1-to-v2.js) و آزمون‌های تازهٔ cases-v2/.
   محافظ: تا وقتی cases-v2/approvals.json تأیید کاربر را ندارد (approved_by_user=true و تصمیم برای هر مورد مبهم)، اجرا نمی‌شود.
   آزمون مستقل اول (first_run.json) هرگز با این اجرا عوض نمی‌شود؛ independent فقط با --independent-regression و فقط «رگرسیون» است.
   اجرا: NODE_PATH=$(npm root -g) node tests/nlu-regress/shadow-v2.js [--sets real,families,multiturn,multiturn_c,e1] [--out f.json] */
const fs = require('fs'), path = require('path');
const W = require('./lib/world.js'), T = require('./lib/label-v1-to-v2.js'), SC = require('./lib/score-v2.js'), OR = require('./lib/oracle.js'), SS = require('./lib/shadow-score.js');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const AP = JSON.parse(fs.readFileSync(path.join(__dirname, 'cases-v2', 'approvals.json'), 'utf8'));
const IND = argv.indexOf('--independent-regression') >= 0;
const SETS = IND ? ['independent'] : opt('sets', 'real,families,multiturn,multiturn_c,e1').split(',');
/* آزمون مستقل: فقط خواندن (قفل و هش بررسی می‌شود)؛ هیچ فایلی در independent/ نوشته نمی‌شود؛ نتیجه فقط «رگرسیون» است، نه سنجش مستقل تازه */
const loadInd = () => {
  const crypto = require('crypto'), d = path.join(__dirname, 'independent'), lk = path.join(d, 'LOCK.json');
  if (!fs.existsSync(lk)) throw new Error('آزمون مستقل قفل نشده؛ اجرا ممنوع.');
  const L = JSON.parse(fs.readFileSync(lk, 'utf8')), sh = (x) => crypto.createHash('sha256').update(fs.readFileSync(path.join(d, x))).digest('hex');
  if (sh('inbox.json') !== L.inbox_sha256 || sh('labels.json') !== L.labels_sha256) throw new Error('جمله‌ها یا برچسب‌ها پس از قفل تغییر کرده‌اند.');
  const lab = {}; JSON.parse(fs.readFileSync(path.join(d, 'labels.json'), 'utf8')).forEach((l) => { lab[l.id] = l; });
  return JSON.parse(fs.readFileSync(path.join(d, 'inbox.json'), 'utf8')).map((c) => ({ id: c.id, fam: 'independent', turns: c.turns.map((t, i) => Object.assign({ q: t.q }, lab[c.id].turns[i])) }));
};
const src = { real: () => require('./cases/real-35.js'), families: () => require('./cases/families.js'), multiturn: () => require('./cases/multiturn.js'), multiturn_c: () => require('./cases/multiturn-c.js'), independent: loadInd };
function expectations() {
  const out = [];
  SETS.forEach((s) => {
    const NATIVE = { e1: 'e1-matrix', e1c: 'e1-corrections' };
    if (NATIVE[s]) { require('./cases-v2/' + NATIVE[s] + '.js').forEach((c) => c.turns.forEach((t, i) => out.push({ source: { set: s, case: c.id, turn: i, fam: c.fam }, q: t.q, v2: t.E || null, status: 'certain', native: true, caseTurns: c.turns }))); return; }
    T.translateSet(s, src[s]()).forEach((x) => out.push(x));
  });
  return out;
}
(async () => {
  const X = expectations(), amb = X.filter((x) => x.v2 && x.status === 'ambiguous');
  if (!AP.approved_by_user) { console.error('اجرا ممنوع: ترجمه‌ها هنوز تأیید کاربر را ندارند (cases-v2/approvals.json). موارد مبهم: ' + amb.length); process.exit(3); }
  const missing = amb.filter((x) => !AP.decisions[x.source.set + '/' + x.source.case + '/' + x.source.turn]);
  if (missing.length) { console.error('اجرا ممنوع: برای ' + missing.length + ' مورد مبهم تصمیم ثبت نشده.'); process.exit(3); }
  /* (پیاده‌سازی اجرا آماده است؛ فقط پس از تأیید فعال می‌شود) */
  const w = await W.open();
  for (const f of ['18p-nlu-core.js', '18q-nlu-context.js', '18r-nlu-v2.js']) await w.pg.addScriptTag({ path: path.join(__dirname, '..', '..', 'src', 'js', f) });
  await w.pg.evaluate(() => { window.__w = HKNLU.worldFromApp(); });
  const byCase = {}; X.forEach((x) => { const k = x.source.set + '/' + x.source.case; (byCase[k] = byCase[k] || []).push(x); });
  const tally = {}; SC.FIELDS.forEach((f) => { tally[f] = { ok: 0, bad: 0 }; });
  const rows = [];
  for (const k of Object.keys(byCase)) {
    await w.pg.evaluate(() => { window.__S = HKNLU2.newState(); });
    for (const x of byCase[k]) {
      const g = await w.pg.evaluate((q) => { const t = HKNLU2.turn(q, window.__w, window.__S); window.__t = t; return JSON.parse(JSON.stringify(t)); }, x.q);
      let empty = true; try { if (g.gate.route === 'execute') { const o = OR.evaluate(SS.toOracle({ act: 'query', output: g.request.measure.op === 'rows' ? 'list' : 'number', measure: 'sum', tab: /^(income|expense)$/.test(g.request.txn_type.value) ? g.request.txn_type.value : null, ents: (g.request.subject || []).filter((s) => s.scope === 'one').map((s) => ({ type: s.type, v: s.values[0] })), amount: g.request.amount, time: null })); empty = !o || !o.ids || !o.ids.length; } } catch (e) {}
      await w.pg.evaluate((e) => { HKNLU2.commit(window.__S, window.__t, { empty: e }); }, empty);
      if (!x.v2) continue;
      const E = x.status === 'ambiguous' ? AP.decisions[x.source.set + '/' + x.source.case + '/' + x.source.turn].v2 : x.v2;
      const s = SC.score(E, g), blocked = s.__blocked || []; delete s.__blocked; Object.keys(s).forEach((f) => { tally[f][s[f].ok ? 'ok' : 'bad']++; }); blocked.forEach((f) => { tally[f].blocked = (tally[f].blocked || 0) + 1; });
      /* خطاهای بحرانی طراحی (جدا از صحت فیلدها) */
      const crit = [], gt = (g.request.txn_type || {}).value, gs = g.request.subject || [], es = E.subject || [];
      if (E.txn_type === 'unspecified' && gt === 'both') crit.push('unspecified_to_both');
      if (/^presentation/.test(x.source.fam || '') && x.source.turn > 0 && E.measure && (g.request.measure.op !== E.measure.op || (E.measure.compare && !g.request.measure.compare))) crit.push('measure_lost_on_presentation_change');
      if (E.reason === 'statement_without_request' && g.gate.route === 'execute') crit.push('statement_executed');
      if ((E.reason === 'entity_unknown' && g.gate.route === 'execute') || es.some((e) => gs.some((h) => h.type === e.type && h.scope !== e.scope && (e.scope !== 'many' || h.scope === 'one')))) crit.push('entity_scope_guessed');
      rows.push({ source: x.source, q: x.q, fields: s, blocked, critical: crit, route: g.gate.route, reason: g.gate.reason || null, ok: Object.keys(s).every((f) => s[f].ok) && !crit.length });
    }
  }
  await w.b.close();
  console.log('نوبت کامل: ' + rows.filter((r) => r.ok).length + '/' + rows.length);
  const cr = {}; rows.forEach((r) => r.critical.forEach((c) => { cr[c] = (cr[c] || 0) + 1; })); console.log('خطای بحرانی: ' + JSON.stringify(cr));
  const fm = {}; rows.forEach((r) => { const f = r.source.fam; fm[f] = fm[f] || [0, 0]; fm[f][1]++; if (r.ok) fm[f][0]++; }); Object.keys(fm).forEach((f) => console.log('  [' + f + '] ' + fm[f][0] + '/' + fm[f][1]));
  if (argv.indexOf('--show-fail') >= 0) rows.filter((r) => !r.ok).forEach((r) => console.log('✗ ' + r.source.case + '#' + r.source.turn + ' «' + r.q + '» ' + Object.keys(r.fields).filter((f) => !r.fields[f].ok).map((f) => f + ':' + r.fields[f].why).concat(r.critical.map((c) => 'CRIT:' + c)).join(' ; ')));
  SC.FIELDS.forEach((f) => { const t = tally[f]; if (t.ok + t.bad || t.blocked) console.log('  ' + f + ': ' + t.ok + '/' + (t.ok + t.bad) + (t.blocked ? '  (مسدود به‌علت مسیر نادرست: ' + t.blocked + ')' : '')); });
  const OUT = opt('out', ''); if (OUT) fs.writeFileSync(path.resolve(OUT), JSON.stringify({ at: new Date().toISOString(), tally, rows }, null, 1));
})().catch((e) => { console.error(e); process.exit(2); });
