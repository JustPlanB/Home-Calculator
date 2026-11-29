'use strict';
/* سنجش فیلدبه‌فیلد Request نسخهٔ ۲ در برابر انتظار ترجمه‌شده (یا نوشته‌شده با قالب v2). هر فیلد جدا: درست / نادرست / سنجیده‌نشده.
   فیلدها: route، measure.op، measure.compare، measure.group_by، measure.limit/sort، presentation، txn_type، subject (نوع، دامنه، مقدار)، amount، time، meta، idx/of، context_empty، reason. */
const OR = require('./oracle.js'), S = require('./score.js');
const FIELDS = ['route', 'op', 'compare', 'group_by', 'limit_sort', 'presentation', 'txn_type', 'subject_scope', 'subject_values', 'amount', 'time', 'meta', 'ordinal', 'context_empty', 'reason'];
const k8 = (o) => o.y * 10000 + o.m * 100 + (o.d || 0);
function flatT(t) { if (!t) return null; if (t.kind === 'month') return { kind: 'month', y: t.y, m: t.m }; if (t.kind === 'year') return { kind: 'year', y: t.y }; if (t.kind === 'all') return { kind: 'all' }; if (t.kind === 'range') { const r = t.range || { from: k8(t.from), to: k8(t.to) }; return { kind: 'range', from: r.from, to: r.to }; } return null; }
const expT = (spec) => spec === 'stock' ? { kind: 'all' } : OR.resolveTime(spec);
const subjKey = (s) => s.type + '/' + s.scope + '/' + (s.values || []).map((v) => String(v).replace(/‌/g, ' ')).sort().join(',');
function score(E, got) {
  const r = {}, req = got.request || {}, m = req.measure || {}, set = (f, ok, why) => { r[f] = { ok, why: ok ? '' : why }; };
  if (!E) return r;
  set('route', got.gate.route === E.route, got.gate.route + '≠' + E.route);
  if (E.reason) set('reason', got.gate.reason === E.reason, got.gate.reason + '≠' + E.reason);
  if (E.meta) set('meta', (got.gate.kind || (req.meta && req.meta.kind)) === E.meta, (got.gate.kind || '') + '≠' + E.meta);
  if (E.route !== 'execute') return r;
  /* مسیر نادرست: فیلدهایی که انتظارشان تعریف شده «مسدود» ثبت می‌شوند (نه درست، نه نادرست) تا شکست پنهان نماند */
  if (got.gate.route !== 'execute') { const em0 = E.measure || {}; r.__blocked = [em0.op && 'op', em0.compare && 'compare', em0.group_by && em0.group_by.length && 'group_by', (em0.limit || em0.sort) && 'limit_sort', E.presentation && 'presentation', E.txn_type && E.txn_type !== 'unspecified_or_context' && 'txn_type', E.subject && 'subject_scope', E.subject && 'subject_values', E.amount && 'amount', E.time && 'time', em0.idx && 'ordinal', E.context_empty != null && 'context_empty'].filter(Boolean); return r; }
  const em = E.measure || {};
  if (em.op) set('op', m.op === em.op, m.op + '≠' + em.op);
  if (em.compare) { const items = (m.compare && m.compare.items || []).map(flatT).map((x) => JSON.stringify(x)).sort(), want = em.compare.items.map((x) => JSON.stringify(expT('m:' + x))).sort(); set('compare', !!m.compare && m.compare.axis === em.compare.axis && JSON.stringify(items) === JSON.stringify(want), JSON.stringify(m.compare)); }
  if (em.group_by && em.group_by.length) set('group_by', JSON.stringify((m.group_by || []).slice().sort()) === JSON.stringify(em.group_by.slice().sort()), JSON.stringify(m.group_by));
  if (em.limit || em.sort) set('limit_sort', (m.limit || null) === (em.limit || null) && (!em.sort || m.sort === em.sort), m.limit + '/' + m.sort);
  if (E.presentation) set('presentation', (req.presentation && req.presentation.kind) === E.presentation, (req.presentation && req.presentation.kind) + '≠' + E.presentation);
  if (E.txn_type && E.txn_type !== 'unspecified_or_context') set('txn_type', (req.txn_type && req.txn_type.value) === E.txn_type, (req.txn_type && req.txn_type.value) + '≠' + E.txn_type);
  if (E.subject) {
    const gk = (req.subject || []).map(subjKey).sort(), opts = [E.subject].concat(E.subjectAlt || []).map((s) => s.map(subjKey).sort());
    set('subject_scope', opts.some((o) => JSON.stringify(o.map((x) => x.split('/').slice(0, 2).join('/'))) === JSON.stringify(gk.map((x) => x.split('/').slice(0, 2).join('/')))), JSON.stringify(gk));
    set('subject_values', opts.some((o) => JSON.stringify(o) === JSON.stringify(gk)), JSON.stringify(gk));
  }
  if (E.amount) set('amount', JSON.stringify(req.amount || {}) === JSON.stringify(E.amount), JSON.stringify(req.amount));
  if (E.time) set('time', S.sameTime(expT(E.time), flatT(got.time)), JSON.stringify(got.time));
  if (em.idx) set('ordinal', m.idx === em.idx && !!req.of, String(m.idx));
  if (E.context_empty != null) set('context_empty', !!req.context_empty === E.context_empty, String(!!req.context_empty));
  return r;
}
module.exports = { score, FIELDS };
