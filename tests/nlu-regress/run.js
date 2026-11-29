#!/usr/bin/env node
'use strict';
/* اجرای مجموعهٔ رگرسیون فهم زبان دستیار روی خود نرم‌افزار (مرحلهٔ A بازطراحی؛ رفتار نرم‌افزار را تغییر نمی‌دهد).
   اجرا:  NODE_PATH=$(npm root -g) node tests/nlu-regress/run.js [--sets real,families,multiturn,heldout] [--index مسیر] [--out فایل.json] [--compare baseline/v1.4.51.json]
   خروجی: امتیاز هر مجموعه و خانواده در شش بُعد جدا (request، time، result، ids، text، tool) و «قبولی کامل» هر نوبت.
   مجموعهٔ held-out: جمله‌ها رمزگذاری‌شده‌اند و در خروجی هرگز چاپ نمی‌شوند؛ فقط آمار تجمعی هر خانواده. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const W = require('./lib/world.js');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
/* ۴.۲: --scorer 1 (پیش‌فرض؛ همان نسخهٔ baselineها) یا 1.1 (lib/score-v11.js) */
const SCORER = opt('scorer', '1'), S = SCORER === '1.1' ? require('./lib/score-v11.js') : require('./lib/score.js');
const SETS = opt('sets', 'real,families,multiturn,heldout').split(',');
const OUT = opt('out', ''), CMP = opt('compare', '');
const DIMS = ['request', 'time', 'result', 'ids', 'text', 'tool'];

function loadHeldout() {
  const dir = path.join(__dirname, 'heldout'), man = JSON.parse(fs.readFileSync(path.join(dir, 'MANIFEST.json'), 'utf8'));
  const raw = fs.readFileSync(path.join(dir, 'heldout.b64'), 'utf8').trim();
  const h = crypto.createHash('sha256').update(raw).digest('hex');
  if (h !== man.sha256) throw new Error('held-out تغییر کرده است (sha256 نمی‌خواند)؛ این مجموعه قفل است.');
  return JSON.parse(Buffer.from(raw, 'base64').toString('utf8')).map((c) => Object.assign({ hidden: true }, c));
}
/* ۱.۴.۵۴: مجموعهٔ مستقل قفل‌شده (فقط خواندن؛ هش بررسی می‌شود، هیچ فایلی در independent/ نوشته نمی‌شود؛ نتیجه فقط «اجرای رگرسیون» است، نه سنجش مستقل تازه) */
function loadIndependent() {
  const d = path.join(__dirname, 'independent'), L = JSON.parse(fs.readFileSync(path.join(d, 'LOCK.json'), 'utf8')), sh = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(d, f))).digest('hex');
  if (sh('inbox.json') !== L.inbox_sha256 || sh('labels.json') !== L.labels_sha256) throw new Error('جمله‌ها یا برچسب‌های مستقل پس از قفل تغییر کرده‌اند.');
  const lab = {}; JSON.parse(fs.readFileSync(path.join(d, 'labels.json'), 'utf8')).forEach((l) => { lab[l.id] = l; });
  return JSON.parse(fs.readFileSync(path.join(d, 'inbox.json'), 'utf8')).map((c) => ({ id: c.id, fam: 'independent', turns: c.turns.map((t, i) => Object.assign({ q: t.q }, lab[c.id].turns[i])) }));
}
function load(set) {
  if (set === 'real') return require('./cases/real-35.js');
  if (set === 'families') return require('./cases/families.js');
  if (set === 'multiturn') return require('./cases/multiturn.js');
  if (set === 'heldout') return loadHeldout();
  if (set === 'independent') return loadIndependent();
  throw new Error('مجموعهٔ ناشناخته: ' + set);
}
const blank = () => { const o = { n: 0, pass: 0 }; DIMS.forEach((d) => { o[d] = { ok: 0, bad: 0, na: 0 }; }); return o; };
const add = (agg, r) => { agg.n++; if (r.pass) agg.pass++; DIMS.forEach((d) => { const v = r.dims[d]; agg[d][v === true ? 'ok' : v === false ? 'bad' : 'na']++; }); };
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '—';

(async () => {
  const w = await W.open(opt('index', ''));
  const ver = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'package.json'), 'utf8')).version;
  const report = { scorer: SCORER, version: ver, index: path.relative(path.join(__dirname, '..', '..'), w.INDEX), today: w.setup.today, open: w.setup.open, at: new Date().toISOString(), sets: {}, cases: [] };
  for (const set of SETS) {
    const cases = load(set), agg = { all: blank(), fam: {} };
    for (const c of cases) {
      const snaps = await W.runTurns(w.pg, c.turns.map((t) => t.q));
      c.turns.forEach((t, i) => {
        if (!t.e) return;
        const r = S.scoreTurn(t, snaps[i]);
        add(agg.all, r); add(agg.fam[c.fam + (c.kind ? '/' + c.kind : '')] || (agg.fam[c.fam + (c.kind ? '/' + c.kind : '')] = blank()), r);
        const rec = { set, case: c.id, fam: c.fam, kind: c.kind || null, turn: i, pass: r.pass, dims: r.dims, why: r.why };
        if (SCORER === '1.1') Object.assign(rec, { v1_pass: r.v1.pass, args_ok: r.args_ok, answer_ok: r.answer_ok, limits: r.limits });
        if (!c.hidden) Object.assign(rec, { q: r.q, expected: r.expected, actual: r.actual, oracle: r.oracle, tool: r.tool, args: r.args, text: r.text });
        report.cases.push(rec);
      });
    }
    report.sets[set] = agg;
  }
  report.page_errors = w.errs.slice();
  await w.b.close();

  console.log('نسخه ' + ver + ' | امروز ' + report.today.y + '/' + report.today.m + '/' + report.today.d + ' | ماه باز ' + report.open.y + '/' + report.open.m + ' | خطای صفحه: ' + report.page_errors.length);
  for (const set of SETS) {
    const a = report.sets[set].all;
    console.log('\n■ ' + set + ': قبولی کامل ' + a.pass + '/' + a.n + ' (' + pct(a.pass, a.n) + ')');
    console.log('  ' + DIMS.map((d) => d + ' ' + a[d].ok + '/' + (a[d].ok + a[d].bad)).join(' | '));
    Object.keys(report.sets[set].fam).sort().forEach((f) => { const x = report.sets[set].fam[f]; console.log('  - ' + f + ': ' + x.pass + '/' + x.n + '  [' + DIMS.map((d) => d[0] + d[1] + ' ' + x[d].ok + '/' + (x[d].ok + x[d].bad)).join(' ') + ']'); });
  }
  if (CMP) {
    const B = JSON.parse(fs.readFileSync(path.resolve(CMP), 'utf8')), bk = {}; B.cases.forEach((c) => { bk[c.set + '|' + c.case + '|' + c.turn] = c.pass; });
    const lost = report.cases.filter((c) => bk[c.set + '|' + c.case + '|' + c.turn] === true && !c.pass), won = report.cases.filter((c) => bk[c.set + '|' + c.case + '|' + c.turn] === false && c.pass);
    console.log('\nدر برابر ' + B.version + ': ' + won.length + ' نوبت تازه درست، ' + lost.length + ' نوبت که قبلاً درست بود خراب شد');
    lost.forEach((c) => console.log('  ✗ ' + c.set + ' ' + c.case + '#' + c.turn + (c.q ? ' «' + c.q + '»' : '') + ' ' + c.why.join(', ')));
  }
  if (OUT) { fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(path.resolve(OUT), JSON.stringify(report, null, 1)); console.log('\nنوشته شد: ' + OUT); }
  if (report.page_errors.length) console.log('خطاهای صفحه:', report.page_errors.slice(0, 5));
})().catch((e) => { console.error(e); process.exit(2); });
