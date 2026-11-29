#!/usr/bin/env node
'use strict';
/* مرحلهٔ C: اجرای پیوستهٔ L0–L6 سایه روی گفتگوها (هر مورد با ConversationState تازه) و سنجش جداگانهٔ L4، L5، L6.
   L4  Request حل‌شدهٔ نهایی هر نوبتِ دوم به بعد (وابسته یا مستقل پس از زمینه) = Request مورد انتظار
   L5  بازهٔ نهایی QueryPlan = بازهٔ مورد انتظار (پیش‌فرض ماه باز، انباشته = همه، «این ماه»/«N ماه اخیر» نسبت به ماه باز)
   L6  مسیر دروازه (execute | clarify | chat_meta | help | refuse) = مسیر مورد انتظار، و پیام کاربر بی اصطلاح فنی
   «نتیجه» برای وضعیت گفتگو با oracle شبیه‌سازی می‌شود (فقط علامت خالی/پُر)؛ هیچ ابزار نرم‌افزار اجرا نمی‌شود.
   اجرا: NODE_PATH=$(npm root -g) node tests/nlu-regress/shadow-c.js [--heldout] [--show-fail] [--out f.json] [--compare baseline/shadow-hk-nlu-v1.json] */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const W = require('./lib/world.js'), S = require('./lib/score.js'), OR = require('./lib/oracle.js'), SS = require('./lib/shadow-score.js');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const IND = argv.indexOf('--independent') >= 0, INDDIR = process.env.HK_INDEP_DIR ? path.resolve(process.env.HK_INDEP_DIR) : path.join(__dirname, 'independent');
const SETS = IND ? ['independent'] : ['real', 'families', 'multiturn', 'multiturn_c'].concat(argv.indexOf('--heldout') >= 0 ? ['heldout'] : []);
const SHOW = argv.indexOf('--show-fail') >= 0, OUT = opt('out', ''), CMP = opt('compare', '');
const ENG = ['18p-nlu-core.js', '18q-nlu-context.js'].map((f) => path.join(__dirname, '..', '..', 'src', 'js', f));
const FILES = { real: 'real-35', families: 'families', multiturn: 'multiturn', multiturn_c: 'multiturn-c' };
const loadInd = () => {
  const d = INDDIR, lk = path.join(d, 'LOCK.json');
  if (fs.existsSync(path.join(d, 'first_run.json')) && JSON.parse(fs.readFileSync(path.join(d, 'first_run.json'), 'utf8')).lock.inbox_sha256 !== JSON.parse(fs.readFileSync(lk, 'utf8')).inbox_sha256) throw new Error('قفل با اجرای نخستِ ثبت‌شده نمی‌خواند.');
  if (!fs.existsSync(lk)) throw new Error('آزمون مستقل قفل نشده (independent/lock.js)؛ اجرا ممنوع است تا برچسب‌ها پیش از اجرا قفل شوند.');
  const L = JSON.parse(fs.readFileSync(lk, 'utf8')), sh = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(d, f))).digest('hex');
  if (sh('inbox.json') !== L.inbox_sha256 || sh('labels.json') !== L.labels_sha256) throw new Error('جمله‌ها یا برچسب‌ها پس از قفل تغییر کرده‌اند.');
  const lab = {}; JSON.parse(fs.readFileSync(path.join(d, 'labels.json'), 'utf8')).forEach((l) => { lab[l.id] = l; });
  return JSON.parse(fs.readFileSync(path.join(d, 'inbox.json'), 'utf8')).map((c) => ({ id: c.id, fam: 'independent', turns: c.turns.map((t, i) => Object.assign({ q: t.q }, lab[c.id].turns[i])) }));
};
const load = (s) => s === 'independent' ? loadInd() : s === 'heldout' ? (() => { const d = path.join(__dirname, 'heldout'), m = JSON.parse(fs.readFileSync(path.join(d, 'MANIFEST.json'), 'utf8')), raw = fs.readFileSync(path.join(d, 'heldout.b64'), 'utf8').trim(); if (crypto.createHash('sha256').update(raw).digest('hex') !== m.sha256) throw new Error('held-out قفل شکسته'); return JSON.parse(Buffer.from(raw, 'base64').toString('utf8')).map((c) => Object.assign({ hidden: true }, c)); })() : require('./cases/' + FILES[s] + '.js');
const ROUTE = (e) => e.act === 'query' ? 'execute' : e.act === 'ask' ? 'clarify' : e.act === 'refuse' ? 'refuse' : e.act === 'meta' && e.meta === 'help' ? 'help' : 'chat_meta';
const TECH = /[a-z_]{3,}|\{|\}|undefined|null|NaN/;
const blank = () => ({ n: 0, ok: 0, L4: [0, 0], L5: [0, 0], L6: [0, 0] });

(async () => {
  const w = await W.open();
  for (const f of ENG) await w.pg.addScriptTag({ path: f });
  await w.pg.evaluate(() => { window.__hkWorld = HKNLU.worldFromApp(); });
  const rep = { engine: 'hk-nlu v1 + context v1', at: new Date().toISOString(), sets: {}, cases: [] };
  for (const set of SETS) {
    const agg = { all: blank(), fam: {} };
    for (const c of load(set)) {
      await w.pg.evaluate(() => { window.__hkS = HKNLU.Context.newState(); });
      for (let i = 0; i < c.turns.length; i++) {
        const t = c.turns[i];
        const r = await w.pg.evaluate((q) => { try { const x = HKNLU.Context.turn(q, window.__hkWorld, window.__hkS); window.__hkT = x; return JSON.parse(JSON.stringify(x)); } catch (e) { return { err: String(e && e.stack || e) }; } }, t.q);
        let empty = true;
        if (!r.err && r.gate.route === 'execute') { try { const o = OR.evaluate(SS.toOracle(SS.flat(r.request))); empty = !o || (o.value === 0 || o.value == null) && !(o.ids && o.ids.length) && !(o.list && o.list.length) && !(o.names && o.names.length); } catch (e) { empty = true; } }
        await w.pg.evaluate((empty) => { HKNLU.Context.commit(window.__hkS, window.__hkT, { empty }); }, empty);
        if (!t.e) continue;
        const e = t.e, fk = c.fam + (c.kind ? '/' + c.kind : ''), a = agg.fam[fk] || (agg.fam[fk] = blank());
        let why = [], l4 = null, l5 = null, l6 = null;
        if (r.err) why = ['exception:' + r.err.slice(0, 200)];
        else {
          const A = SS.flat(r.request);
          why = SS.full(e, A);
          if (i > 0 || t.dep) l4 = !why.filter((w) => !(t.capability || []).some((k) => w.indexOf(k + ':') === 0)).length;
          if (e.act === 'query') { const pt = r.plan ? r.plan.time : null; const ft = pt ? SS.flatTime(pt.kind === 'compare' ? { kind: 'compare', a: pt.a, b: pt.b } : pt) : null; l5 = !!ft && S.sameTime(SS.expTime(e.output === 'row' ? e.of : e), ft); if (!l5) why.push('L5:' + JSON.stringify(ft)); }
          l6 = r.gate.route === ROUTE(e) && !(r.gate.message && TECH.test(r.gate.message)); if (!l6) why.push('L6:' + r.gate.route + '≠' + ROUTE(e));
        }
        /* معیار ثبت‌شده در برچسب (capability): نبودِ قابلیتی که کاربر از فهم جدا کرده، خطای فهم شمرده نمی‌شود و جدا گزارش می‌شود */
        const capKeys = t.capability || [], capWhy = why.filter((w) => capKeys.some((k) => w.indexOf(k + ':') === 0)), semWhy = why.filter((w) => capWhy.indexOf(w) < 0);
        const ok = !semWhy.length;
        [agg.all, a].forEach((x) => { x.n++; if (ok) x.ok++; [['L4', l4], ['L5', l5], ['L6', l6]].forEach(([k, v]) => { if (v !== null) { x[k][1]++; if (v) x[k][0]++; } }); });
        const rec = { set, case: c.id, turn: i, ok, L4: l4, L5: l5, L6: l6, why: semWhy, capability_gaps: capWhy };
        if (!c.hidden) Object.assign(rec, { q: t.q, got: r.err ? null : { req: SS.flat(r.request), resolution: r.request.resolution, provenance: r.request.provenance, route: r.gate.route, plan: r.plan } });
        rep.cases.push(rec);
      }
    }
    rep.sets[set] = agg;
  }
  await w.b.close();
  const p = (x) => x[1] ? x[0] + '/' + x[1] + ' (' + (100 * x[0] / x[1]).toFixed(1) + '%)' : '—';
  const tot = { n: 0, ok: 0, L4: [0, 0], L5: [0, 0], L6: [0, 0] };
  for (const set of SETS) {
    const a = rep.sets[set].all; if (set !== 'heldout') { tot.n += a.n; tot.ok += a.ok; ['L4', 'L5', 'L6'].forEach((k) => { tot[k][0] += a[k][0]; tot[k][1] += a[k][1]; }); }
    console.log('■ ' + set + ': کامل ' + p([a.ok, a.n]) + ' | L4 ' + p(a.L4) + ' | L5 ' + p(a.L5) + ' | L6 ' + p(a.L6));
    if (set === 'multiturn_c' || set === 'multiturn') Object.keys(rep.sets[set].fam).sort().forEach((k) => { const f = rep.sets[set].fam[k]; console.log('   ' + k + ': ' + f.ok + '/' + f.n); });
  }
  console.log('دیدنی‌ها: کامل ' + p([tot.ok, tot.n]) + ' | L4 ' + p(tot.L4) + ' | L5 ' + p(tot.L5) + ' | L6 ' + p(tot.L6) + ' | خطای صفحه ' + w.errs.length);
  if (CMP) {
    const B = JSON.parse(fs.readFileSync(path.resolve(CMP), 'utf8')), bk = {}; B.cases.forEach((x) => { bk[x.set + '|' + x.case + '|' + x.turn] = x; });
    const lost = rep.cases.filter((x) => { const b = bk[x.set + '|' + x.case + '|' + x.turn]; return b && b.ok && !x.ok && !(x.L4 === false && b.why && b.why.length === 0 && x.turn > 0 && false); });
    console.log('در برابر ' + path.basename(CMP) + ': ' + lost.length + ' نوبت که آنجا درست بود اینجا نادرست است');
    lost.forEach((x) => console.log('  ✗ ' + x.set + ' ' + x.case + '#' + x.turn + (x.q ? ' «' + x.q + '»' : '') + ' ' + x.why.join(' ; ')));
  }
  if (SHOW) rep.cases.filter((x) => !x.ok && x.q).forEach((x) => console.log('✗ ' + x.case + '#' + x.turn + ' «' + x.q + '» ' + x.why.join(' ; ')));
  if (OUT) fs.writeFileSync(path.resolve(OUT), JSON.stringify(rep, null, 1));
  if (IND) { const fr = path.join(INDDIR, 'first_run.json'); if (!fs.existsSync(fr)) { rep.lock = JSON.parse(fs.readFileSync(path.join(INDDIR, 'LOCK.json'), 'utf8')); fs.writeFileSync(fr, JSON.stringify(rep, null, 1)); console.log('اجرای نخست مستقل ثبت شد: ' + fr); } else console.log('اجرای نخست قبلاً ثبت شده؛ این اجرا فقط رگرسیون است.'); }
})().catch((e) => { console.error(e); process.exit(2); });
