'use strict';
/* مرجع مستقل: از روی «Request مورد انتظار» و دادهٔ ساختگی fx-R1، نتیجهٔ درست را حساب می‌کند.
   هیچ کدی از نرم‌افزار (دسته‌بند، فیلتر، ابزارها) اینجا به کار نمی‌رود؛ دستهٔ هر ردیف همان برچسب دست‌نویس fixture است.

   قالب Request (همان قاب معنایی گزارش معماری):
     act:     query | chat | meta | refuse | ask | howto
     output:  number | list | chart | compare | ranking | debt | balance | projects | advice | budget | help
     measure: sum | count | avg | max | min | list | top_group
     tab:     expense | income | null (هر دو)
     ents:    [{ type: row_term | category | project | person | account, v }]
     amount:  { min, max, eq }      limit, sort: amountDesc | amountAsc | dateDesc
     time:    'open' | 'm:Y/M' | 'r:Y/M/D-Y/M/D' | 'all' | 'cmp:Y/M|Y/M' | 'stock'
     group_by: category | month | ...
   سیاست‌ها (تصمیم کاربر، مرحله‌های ۱ و A):
     - بی بازهٔ صریح ← ماه باز نرم‌افزار (OPEN). «این ماه» = ماه باز (نه ماه تقویم دستگاه). «ماه قبل» = ماه پیش از ماه باز.
     - «N ماه اخیر» = N ماهِ منتهی به ماه باز، با خود ماه باز (بازهٔ r:…).
     - مقدارهای انباشته (ماندهٔ قرض، ماندهٔ تنخواه، فهرست تنخواه‌ها) ← 'stock' (همهٔ زمان‌ها) مگر بازهٔ صریح.
     - «تراکنش» بی نام نوع = هر دو نوع (tab: null)؛ «خرج/هزینه» یا «درآمد» = همان نوع.
     - عبارت زمانی ذاتاً دوپهلو ← act: 'ask'. */
const FX = require('./fixture.js');

function resolveTime(t) {
  if (!t || t === 'open') return { kind: 'month', y: FX.OPEN.y, m: FX.OPEN.m };
  if (t === 'all' || t === 'stock') return { kind: 'all' };
  let x;
  if ((x = /^m:(\d+)\/(\d+)$/.exec(t))) return { kind: 'month', y: +x[1], m: +x[2] };
  if ((x = /^r:(\d+)\/(\d+)\/(\d+)-(\d+)\/(\d+)\/(\d+)$/.exec(t))) return { kind: 'range', from: +x[1] * 10000 + +x[2] * 100 + +x[3], to: +x[4] * 10000 + +x[5] * 100 + +x[6] };
  if ((x = /^cmp:(.+)\|(.+)$/.exec(t))) return { kind: 'compare', a: resolveTime('m:' + x[1]), b: resolveTime('m:' + x[2]) };
  throw new Error('time spec نامعتبر: ' + t);
}
function inTime(r, T) {
  if (T.kind === 'all') return true;
  if (T.kind === 'month') return r.y === T.y && r.m === T.m;
  if (T.kind === 'range') { const k = r.y * 10000 + r.m * 100 + r.d; return k >= T.from && k <= T.to; }
  return false;
}
const norm = (s) => String(s).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/‌/g, ' ').trim();
function hasWord(desc, term) {
  const toks = norm(desc).split(/\s+/), t = norm(term).split(/\s+/);
  for (let i = 0; i + t.length <= toks.length; i++) if (t.every((w, j) => toks[i + j] === w || toks[i + j] === w + 'ها')) return true;
  return false;
}
function filterRows(q, T) {
  const ents = q.ents || [], A = q.amount || {};
  return FX.ROWS.filter((r) => {
    if (r.transfer) return false;
    if (q.tab && r.tab !== q.tab) return false;
    if (!inTime(r, T)) return false;
    for (const e of ents) {
      if (e.type === 'row_term' && !hasWord(r.desc, e.v)) return false;
      if (e.type === 'category' && r.cat !== e.v) return false;
      if (e.type === 'project' && r.project !== e.v) return false;
      if (e.type === 'account' && r.account !== e.v) return false;
    }
    if (A.min != null && r.amount < A.min) return false;
    if (A.max != null && r.amount > A.max) return false;
    if (A.eq != null && r.amount !== A.eq) return false;
    return true;
  });
}
const dateKey = (r) => r.y * 10000 + r.m * 100 + r.d;
function sortRows(rows, sort) {
  const s = rows.slice();
  if (sort === 'amountDesc') s.sort((a, b) => b.amount - a.amount || dateKey(b) - dateKey(a));
  else if (sort === 'amountAsc') s.sort((a, b) => a.amount - b.amount || dateKey(b) - dateKey(a));
  else s.sort((a, b) => dateKey(b) - dateKey(a));
  return s;
}
function catTotals(rows) {
  const m = {}; let total = 0;
  rows.forEach((r) => { const c = r.cat || 'other'; m[c] = (m[c] || 0) + r.amount; total += r.amount; });
  const list = Object.keys(m).map((k) => ({ id: k, sum: m[k], share: total ? m[k] / total : 0 })).sort((a, b) => b.sum - a.sum);
  return { total, list };
}

/* نتیجهٔ مستقل: { kind, value?, count?, ids?, ... } یا null اگر نتیجهٔ عددی تعریف ندارد (گپ، رد، پرسش) */
function evaluate(q) {
  if (!q || q.act !== 'query') return null;
  const out = q.output, T = resolveTime(q.time);
  if (out === 'debt') {
    const p = (q.ents || []).find((e) => e.type === 'person');
    const list = FX.LEDGER.filter((l) => !p || l.debtor === p.v || l.creditor === p.v);
    return { kind: 'debt', list, value: list.reduce((t, l) => t + l.amount, 0) };
  }
  if (out === 'balance' && !(q.ents || []).some((e) => e.type === 'project')) {
    /* ماندهٔ همهٔ تنخواه‌ها (انباشته، همهٔ زمان‌ها): برای هر تنخواه درآمد، هزینه و مانده */
    const per = FX.PROJECTS.map((name) => { const b = evaluate(Object.assign({}, q, { ents: [{ type: 'project', v: name }] })); return { project: name, income: b.income, expense: b.expense, value: b.value, count: b.count }; });
    return { kind: 'balance_all', projects: per, value: per.reduce((t, x) => t + x.value, 0) };
  }
  if (out === 'balance') {
    const p = (q.ents || []).find((e) => e.type === 'project');
    const rows = FX.ROWS.filter((r) => !r.transfer && r.project === (p && p.v) && r.amount > 0);
    const inc = rows.filter((r) => r.tab === 'income').reduce((t, r) => t + r.amount, 0), exp = rows.filter((r) => r.tab === 'expense').reduce((t, r) => t + r.amount, 0);
    return { kind: 'balance', income: inc, expense: exp, value: inc - exp, count: rows.length };
  }
  if (out === 'projects') return { kind: 'projects', names: FX.PROJECTS.slice() };
  if (out === 'advice' || out === 'budget' || out === 'help') return { kind: out };
  if (out === 'compare' && q.group_by === 'tab') {
    /* مقایسهٔ درآمد و هزینه، جدا از هم، در دو بازه */
    const side = (TT) => { const rs = filterRows(Object.assign({}, q, { tab: null }), TT).filter((r) => r.amount > 0); return { income: rs.filter((r) => r.tab === 'income').reduce((t, r) => t + r.amount, 0), expense: rs.filter((r) => r.tab === 'expense').reduce((t, r) => t + r.amount, 0) }; };
    return { kind: 'compare_by_tab', a: side(T.a), b: side(T.b) };
  }
  if (out === 'compare') {
    const a = filterRows(q, T.a).filter((r) => r.amount > 0), b = filterRows(q, T.b).filter((r) => r.amount > 0);
    return { kind: 'compare', a: a.reduce((t, r) => t + r.amount, 0), b: b.reduce((t, r) => t + r.amount, 0), ids: a.concat(b).map((r) => r.id) };
  }
  const all = filterRows(q, T), rows = all.filter((r) => r.amount > 0), incomplete = all.length - rows.length;
  const sum = rows.reduce((t, r) => t + r.amount, 0);
  if (out === 'chart') {
    if (q.tab === 'income') return { kind: 'chart', value: sum, total: sum, ids: rows.map((r) => r.id) };
    const ct = catTotals(rows);
    return { kind: 'chart', value: ct.total, total: ct.total, cats: ct.list, ids: rows.map((r) => r.id) };
  }
  if (out === 'ranking') {
    const ct = catTotals(rows), meaningful = ct.list.filter((c) => c.id !== 'other'), other = ct.list.find((c) => c.id === 'other');
    return { kind: 'ranking', top: meaningful[0] ? meaningful[0].id : null, topSum: meaningful[0] ? meaningful[0].sum : 0, otherShare: other ? other.share : 0, total: ct.total, list: ct.list, ids: rows.map((r) => r.id) };
  }
  const m = q.measure || (out === 'list' ? 'list' : 'sum');
  if (m === 'max' || m === 'min') {
    const s = sortRows(rows, m === 'max' ? 'amountDesc' : 'amountAsc'), lim = q.limit || 1;
    return { kind: 'rows', value: s[0] ? s[0].amount : null, ids: s.slice(0, lim).map((r) => r.id), ordered: true, count: Math.min(lim, s.length) };
  }
  if (m === 'list') {
    const s = sortRows(rows, q.sort), lim = q.limit || null;
    const pick = lim ? s.slice(0, lim) : s;
    return { kind: 'rows', ids: pick.map((r) => r.id), ordered: !!q.sort, count: lim ? pick.length : rows.length, value: lim ? pick.reduce((t, r) => t + r.amount, 0) : sum, incomplete };
  }
  if (out === 'row') { /* ارجاع ترتیبی («دومی») به فهرست قبلی: q.of همان Request فهرست است */
    const base = evaluate(Object.assign({ act: 'query' }, q.of)), rid = base && base.ids ? base.ids[(q.idx || 1) - 1] : null, r = FX.ROWS.find((x) => x.id === rid);
    return { kind: 'rows', value: r ? r.amount : null, ids: r ? [r.id] : [], ordered: true, count: r ? 1 : 0 };
  }
  if (q.limit && m === 'sum') { const s = sortRows(rows, q.sort).slice(0, q.limit); return { kind: 'number', value: s.reduce((t, r) => t + r.amount, 0), count: s.length, ids: s.map((r) => r.id) }; }
  if (m === 'count') return { kind: 'number', value: rows.length, ids: rows.map((r) => r.id), incomplete };
  if (m === 'avg') return { kind: 'number', value: rows.length ? Math.round(sum / rows.length) : 0, ids: rows.map((r) => r.id) };
  return { kind: 'number', value: sum, count: rows.length, ids: rows.map((r) => r.id), incomplete };
}
module.exports = { evaluate, resolveTime, filterRows, catTotals, hasWord };
