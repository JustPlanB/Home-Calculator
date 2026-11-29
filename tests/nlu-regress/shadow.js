#!/usr/bin/env node
'use strict';
/* اجرای سایهٔ هستهٔ فهم معنایی (src/js/18p-nlu-core.js، لایه‌های L0–L3) روی همان مجموعه‌ها، کنار موتور فعلی.
   موتور جدید فقط در صفحهٔ آزمایشی تزریق می‌شود؛ index.html و مسیر دستیار دست نمی‌خورد. هر نوبت مستقل تحلیل می‌شود (L4 هنوز نیست):
   - برداشت «مستقل» ← کل Request و زمان با Request مورد انتظار مقایسه می‌شود.
   - برداشت «وابسته به گفتگو» ← درست است اگر نوبت واقعاً وابسته باشد (dep) و هر فیلدی که خودِ جمله گفته با انتظار بخواند.
   اجرا: NODE_PATH=$(npm root -g) node tests/nlu-regress/shadow.js [--sets real,families,multiturn] [--heldout] [--out f.json] [--show-fail]
   held-out فقط با --heldout و فقط آمار تجمعی (برای ارزیابی نهایی، نه تنظیم قاعده). */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const W = require('./lib/world.js'), S = require('./lib/score.js'), OR = require('./lib/oracle.js');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const SETS = opt('sets', 'real,families,multiturn').split(',').concat(argv.indexOf('--heldout') >= 0 ? ['heldout'] : []);
const SHOW = argv.indexOf('--show-fail') >= 0, OUT = opt('out', '');
const ENGINE = path.join(__dirname, '..', '..', 'src', 'js', '18p-nlu-core.js');
const load = (s) => s === 'heldout' ? (() => { const d = path.join(__dirname, 'heldout'), m = JSON.parse(fs.readFileSync(path.join(d, 'MANIFEST.json'), 'utf8')), raw = fs.readFileSync(path.join(d, 'heldout.b64'), 'utf8').trim(); if (crypto.createHash('sha256').update(raw).digest('hex') !== m.sha256) throw new Error('held-out قفل شکسته'); return JSON.parse(Buffer.from(raw, 'base64').toString('utf8')).map((c) => Object.assign({ hidden: true }, c)); })() : require('./cases/' + ({ real: 'real-35', families: 'families', multiturn: 'multiturn' })[s] + '.js');

const { flat, full, partial } = require('./lib/shadow-score.js');

(async () => {
  const w = await W.open();
  await w.pg.addScriptTag({ path: ENGINE });
  await w.pg.evaluate(() => { window.__hkWorld = HKNLU.worldFromApp(); });
  const base = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'baseline', 'v1.4.51.json'), 'utf8')); } catch (e) { return null; } })();
  const oldOk = {}; if (base) base.cases.forEach((c) => { oldOk[c.set + '|' + c.case + '|' + c.turn] = c.dims.request === true && c.dims.time !== false; });
  const rep = { engine: 'hk-nlu v1', at: new Date().toISOString(), sets: {}, cases: [] };
  for (const set of SETS) {
    const cases = load(set), agg = { n: 0, ok: 0, old: 0, fam: {} };
    for (const c of cases) {
      const qs = c.turns.map((t) => t.q);
      const Rs = await w.pg.evaluate((qs) => qs.map((q) => { try { return HKNLU.parse(q, window.__hkWorld); } catch (e) { return { act: 'error', err: String(e && e.stack || e) }; } }), qs);
      c.turns.forEach((t, i) => {
        if (!t.e) return;
        const R = Rs[i], A = flat(R), dep = R.dependency && R.dependency.kind === 'needs_context';
        const ann = 'dep' in t ? !!t.dep : (c.hidden && i > 0 ? null : false);
        let why;
        if (R.act === 'error') why = ['exception:' + R.err];
        else if (!dep) { why = full(t.e, A); if (why.length && ann) why.unshift('missed_dependency'); }
        else if (ann === false) why = ['false_dependency:' + R.dependency.reasons.join(',')];
        else why = partial(t.e, A);
        const ok = !why.length, fk = c.fam + (c.kind ? '/' + c.kind : '');
        const f = agg.fam[fk] || (agg.fam[fk] = { n: 0, ok: 0, old: 0 }); f.n++; agg.n++; if (ok) { f.ok++; agg.ok++; }
        const o = oldOk[set + '|' + c.id + '|' + i]; if (o) { f.old++; agg.old++; }
        const rec = { set, case: c.id, turn: i, ok, old: !!o, why };
        if (!c.hidden) Object.assign(rec, { q: t.q, got: { act: A.act, output: A.output, measure: A.measure, tab: A.tab, ents: A.ents, amount: A.amount, limit: A.limit, sort: A.sort, time: A.time, origin: A.timeOrigin, meta: A.meta, dep: R.dependency, ask: R.ask, unresolved: R.unresolved } });
        rep.cases.push(rec);
      });
    }
    rep.sets[set] = agg;
  }
  await w.b.close();
  const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '—';
  let vn = 0, vo = 0;
  for (const set of SETS) {
    const a = rep.sets[set]; if (set !== 'heldout') { vn += a.n; vo += a.ok; }
    console.log('■ ' + set + ': جدید ' + a.ok + '/' + a.n + ' (' + pct(a.ok, a.n) + ') | فعلی (request+time) ' + a.old + '/' + a.n + ' (' + pct(a.old, a.n) + ')');
    Object.keys(a.fam).sort().forEach((k) => { const f = a.fam[k]; console.log('   ' + k + ': ' + f.ok + '/' + f.n + '  (فعلی ' + f.old + ')'); });
  }
  console.log('دیدنی‌ها روی هم: ' + vo + '/' + vn + ' (' + pct(vo, vn) + ')  خطای صفحه: ' + w.errs.length);
  if (SHOW) rep.cases.filter((c) => !c.ok && c.q).forEach((c) => console.log('✗ ' + c.case + '#' + c.turn + ' «' + c.q + '» ' + c.why.join(' ; ')));
  if (OUT) fs.writeFileSync(path.resolve(OUT), JSON.stringify(rep, null, 1));
})().catch((e) => { console.error(e); process.exit(2); });
