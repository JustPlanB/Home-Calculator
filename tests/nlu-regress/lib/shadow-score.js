'use strict';
/* مقایسهٔ Request موتور سایه با Request مورد انتظار (مشترک بین shadow.js و shadow-c.js) */
const S = require('./score.js'), OR = require('./oracle.js');
const k8 = (o) => o.y * 10000 + o.m * 100 + (o.d || 0);
function flatTime(t) {
  if (!t) return null;
  if (t.kind === 'month') return { kind: 'month', y: t.y, m: t.m };
  if (t.kind === 'year') return { kind: 'year', y: t.y };
  if (t.kind === 'all') return { kind: 'all' };
  if (t.kind === 'range') return { kind: 'range', from: k8(t.from), to: k8(t.to) };
  if (t.kind === 'compare') return { kind: 'compare', a: flatTime(t.a), b: flatTime(t.b) };
  return null;
}
function flat(R) { return { presentation: R.presentation || null, context_empty: !!R.context_empty, group_by: R.group_by || null, act: R.act, output: R.output, measure: R.measure, tab: R.tab, ents: (R.ents || []).map((e) => ({ type: e.type, v: e.v })), amount: R.amount || {}, limit: R.limit, sort: R.sort, time: flatTime(R.time), meta: R.meta, idx: R.idx, of: R.of, timeOrigin: R.time && R.time.origin }; }
const expTime = (e) => e.time === 'stock' ? { kind: 'all' } : OR.resolveTime(e.time);
function full(e, A) {
  const why = [];
  if (e.act === 'meta') { if (A.act !== 'meta') why.push('act:' + A.act + '≠meta'); else if (e.meta && A.meta !== e.meta) why.push('meta:' + A.meta + '≠' + e.meta); return why; }
  if (A.act !== e.act) { why.push('act:' + A.act + '≠' + e.act); return why; }
  if (e.act !== 'query') return why;
  if (e.output === 'row') {
    if (A.output !== 'row') why.push('output:' + A.output + '≠row');
    else { if (A.idx !== e.idx) why.push('idx:' + A.idx + '≠' + e.idx); const sub = full(Object.assign({ act: 'query' }, e.of), flat(Object.assign({ act: 'query' }, A.of || {}))); if (sub.length) why.push('of:' + sub.join('|')); }
    return why;
  }
  why.push(...S.scoreRequest(e, A).why);
  if (e.time && !S.sameTime(expTime(e), A.time)) why.push('time:' + JSON.stringify(A.time));
  /* فیلدهای اختیاری برچسب: فقط اگر برچسب آن‌ها را مشخص کرده باشد سنجیده می‌شوند */
  if (e.group_by && A.group_by !== e.group_by) why.push('group_by:' + A.group_by + '≠' + e.group_by);
  if (e.presentation && A.presentation !== e.presentation) why.push('presentation:' + A.presentation + '≠' + e.presentation);
  if (e.context_empty != null && A.context_empty !== e.context_empty) why.push('context_empty:' + A.context_empty + '≠' + e.context_empty);
  return why;
}
function partial(e, A) {
  const why = [];
  if (e.act !== 'query') return why;
  if (A.output && A.output !== e.output) why.push('output:' + A.output + '≠' + e.output);
  if (A.tab && e.output !== 'ranking' && A.tab !== e.tab) why.push('tab:' + A.tab + '≠' + e.tab);
  const ek = (e.ents || []).map((x) => x.type + ':' + x.v);
  A.ents.forEach((x) => { if (ek.indexOf(x.type + ':' + x.v) < 0) why.push('ent:' + x.type + ':' + x.v); });
  Object.keys(A.amount).forEach((k) => { if ((e.amount || {})[k] !== A.amount[k]) why.push('amount:' + k); });
  if (A.limit && A.limit !== e.limit) why.push('limit:' + A.limit);
  if (A.time && /^(explicit|relative_to_open)$/.test(A.timeOrigin) && e.time && A.time.kind !== 'compare' && e.output !== 'compare' && !S.sameTime(expTime(e), A.time)) why.push('time:' + JSON.stringify(A.time));
  return why;
}
/* Request موتور ← قالب oracle (برای شبیه‌سازی «نتیجه» در وضعیت گفتگو؛ فقط برای علامت empty) */
function toOracle(A) {
  const t = A.time, ts = (x) => !x ? 'open' : x.kind === 'month' ? 'm:' + x.y + '/' + x.m : x.kind === 'range' ? 'r:' + Math.floor(x.from / 10000) + '/' + Math.floor(x.from / 100) % 100 + '/' + x.from % 100 + '-' + Math.floor(x.to / 10000) + '/' + Math.floor(x.to / 100) % 100 + '/' + x.to % 100 : 'all';
  const time = !t ? 'open' : t.kind === 'compare' ? (t.a && t.b && t.a.kind === 'month' && t.b.kind === 'month' ? 'cmp:' + t.a.y + '/' + t.a.m + '|' + t.b.y + '/' + t.b.m : 'all') : ts(t);
  const q = Object.assign({}, A, { time }); if (A.of) q.of = Object.assign({}, toOracle(flat(Object.assign({ act: 'query' }, A.of))), { act: undefined });
  return q;
}
module.exports = { flat, flatTime, full, partial, expTime, toOracle };
