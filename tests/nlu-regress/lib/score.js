'use strict';
/* امتیازدهی یک نوبت در شش بُعدِ جدا:
   request  برداشت معنایی (act، output، measure، tab، موجودیت‌ها، مبلغ، ترتیب و تعداد)
   time     بازهٔ زمانیِ حل‌شده
   result   عدد یا نتیجه در برابر مرجع مستقل (oracle)
   ids      شناسهٔ ردیف‌های انتخاب‌شده یا نمایش‌داده
   text     متن پاسخ (بی نشت فنی، عدد درست، تعداد اعلام‌شده = نمایش‌داده، محتوای پرسش زمانی)
   tool     هم‌خوانی درونی خروجی ابزار (جمع آیتم‌ها = کل، برچسب خام نباشد)
   هر بُعد: true | false | null (قابل سنجش نیست / مربوط نیست). */
const FX = require('./fixture.js');
const OR = require('./oracle.js');

const fa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const fmt = (n) => fa(Math.round(n).toLocaleString('en-US'));
const CAT_FA = { food: 'خوراکی', transport: 'حمل‌ونقل', bills: 'قبوض', clothing: 'پوشاک', health: 'سلامت و بهداشت', home: 'لوازم خانه', education: 'آموزش', fun: 'تفریح', gift: 'هدیه و کمک', debt: 'اقساط و وام', tech: 'دیجیتال', u_rx7club01: 'باشگاه', u_rx7loan02: 'قرض' };

/* ---------- خروجی واقعی ← Request (فقط برای مقایسه؛ تفسیری از نرم‌افزار نیست) ---------- */
function actualRequest(s) {
  if (s.err) return { act: 'error' };
  const a = s.args || {}, t = s.tool;
  if (!t) return { act: s.decision === 'refuse' ? 'refuse' : s.decision === 'ask' ? 'ask' : 'chat' };
  const R = { act: 'query', tab: a.tab || null, ents: [], amount: {}, limit: a.limit != null ? +a.limit : null, sort: a.sort || null };
  if (a.text) R.ents.push({ type: 'row_term', v: String(a.text) });
  (a.textAny || []).forEach((x) => R.ents.push({ type: 'row_term', v: String(x) }));
  (a.cats || []).forEach((x) => R.ents.push({ type: 'category', v: String(x) }));
  if (a.project) R.ents.push({ type: 'project', v: String(a.project) });
  if (a.account) R.ents.push({ type: 'account', v: String(a.account) });
  if (a.person) R.ents.push({ type: 'person', v: String(a.person) });
  if (a.amountMin != null || a.amountGt != null) R.amount.min = +(a.amountMin != null ? a.amountMin : a.amountGt);
  if (a.amountMax != null || a.amountLt != null) R.amount.max = +(a.amountMax != null ? a.amountMax : a.amountLt);
  if (a.amountEq != null) R.amount.eq = +a.amountEq;
  if (t === 'transactions.aggregate') { R.output = 'number'; R.measure = /^(count|avg)$/.test(s.explain) ? s.explain : 'sum'; }
  else if (t === 'transactions.search') {
    if (a.sort && +a.limit === 1) { R.output = 'number'; R.measure = a.sort === 'amountAsc' ? 'min' : 'max'; R.limit = null; R.sort = null; }
    else { R.output = 'list'; R.measure = 'list'; }
  } else if (t === 'transactions.group') { R.output = a.by === 'category' ? 'ranking' : 'list'; R.measure = a.by === 'category' ? 'top_group' : 'list'; R.group_by = a.by; }
  else if (t === 'transactions.get') { R.output = 'row'; }
  else if (t === 'insights.top') { R.output = 'ranking'; R.measure = 'top_group'; R.group_by = 'category'; R.tab = 'expense'; }
  else if (t === 'insights.chart') { R.output = 'chart'; R.tab = a.tab === 'income' ? 'income' : 'expense'; R.group_by = a.by && a.by !== 'cat' ? a.by : null; }
  else if (t === 'reports.compare') R.output = 'compare';
  else if (t === 'insights.ledger') R.output = 'debt';
  else if (t === 'projects.summary') R.output = 'balance';
  else if (t === 'projects.list') R.output = 'projects';
  else if (t === 'insights.advice') R.output = 'advice';
  else if (t === 'insights.budget') R.output = 'budget';
  else R.output = 'other:' + t;
  R.time = actualTime(s);
  return R;
}
function actualTime(s) {
  const a = s.args || {}, t = s.tool;
  if (/^(insights\.ledger|projects\.(list|summary))$/.test(t)) return { kind: 'all' };
  if (t === 'reports.compare' && a.a && a.b) return { kind: 'compare', a: { kind: 'month', y: a.a.year, m: a.a.month }, b: { kind: 'month', y: a.b.year, m: a.b.month } };
  const k8 = (v) => { const p = String(v || '').split('-').map(Number); return p[0] * 10000 + p[1] * 100 + (p[2] || 0); };
  if (s.period) { if (s.period.kind === 'month') return { kind: 'month', y: s.period.y, m: s.period.m }; return { kind: 'range', from: k8(s.period.from), to: k8(s.period.to) }; }
  if (a.dateFrom || a.dateTo) { const k = (v) => { const p = String(v || '').split('-').map(Number); return p[0] * 10000 + p[1] * 100 + (p[2] || 0); }; return { kind: 'range', from: k(a.dateFrom), to: k(a.dateTo) }; }
  if (a.month) return { kind: 'month', y: a.year, m: a.month };
  if (a.year) return { kind: 'year', y: a.year };
  return { kind: 'all' };
}
/* هم‌ارزی زمان: روز پایانیِ بیش از طول ماه (مثل ۳۱ آبان) همان پایان ماه است؛ بازه‌ای که دقیقاً یک ماه کامل است همان «ماه» است؛
   در مقایسه، ترتیب دو بازه معنا را عوض نمی‌کند. (فقط شکل نوشتن را یکسان می‌کند؛ هیچ پیش‌فرضی از موتور برداشته نمی‌شود) */
const mdays = (y, m) => m <= 6 ? 31 : m <= 11 ? 30 : ([1, 5, 9, 13, 17, 22, 26, 30].indexOf(((y % 33) + 33) % 33) >= 0 ? 30 : 29);
function canonT(t) {
  if (!t) return t;
  if (t.kind === 'compare') { const a = JSON.stringify(canonT(t.a)), b = JSON.stringify(canonT(t.b)); return { kind: 'compare', pair: [a, b].sort() }; }
  if (t.kind === 'range') {
    const cl = (k) => { const y = Math.floor(k / 10000), m = Math.floor(k / 100) % 100, d = k % 100; return y * 10000 + m * 100 + Math.min(d, mdays(y, m)); };
    const f = cl(t.from), to = cl(t.to), fy = Math.floor(f / 10000), fm = Math.floor(f / 100) % 100;
    if (f % 100 === 1 && Math.floor(to / 100) === Math.floor(f / 100) && to % 100 === mdays(fy, fm)) return { kind: 'month', y: fy, m: fm };
    return { kind: 'range', from: f, to };
  }
  return t;
}
const sameTime = (e, x) => JSON.stringify(canonT(e)) === JSON.stringify(canonT(x));
const entKey = (e) => e.type + ':' + String(e.v).replace(/‌/g, ' ').trim();

function scoreRequest(e, A) {
  const why = [];
  if (e.act === 'meta' ? !/^(meta|chat)$/.test(A.act) : A.act !== e.act) why.push('act:' + A.act + '≠' + e.act);
  if (e.act === 'query' && A.act === 'query') {
    if (A.output !== e.output) why.push('output:' + A.output + '≠' + e.output);
    if (e.measure && A.measure && A.measure !== e.measure && e.output === A.output) why.push('measure:' + A.measure + '≠' + e.measure);
    if ('tab' in e && e.output !== 'ranking' && (A.tab || null) !== (e.tab || null)) why.push('tab:' + A.tab + '≠' + e.tab);
    if (e.ents) { const ak = (A.ents || []).map(entKey).sort().join('|'), opts = [e.ents].concat(e.entsAlt || []).map((x) => x.map(entKey).sort().join('|')); if (opts.indexOf(ak) < 0) why.push('ents:[' + ak + ']≠[' + opts[0] + ']'); }
    const ea = e.amount || {}, aa = A.amount || {};
    if (JSON.stringify(ea) !== JSON.stringify(aa)) why.push('amount:' + JSON.stringify(aa) + '≠' + JSON.stringify(ea));
    /* تعداد و ترتیب فقط وقتی سنجیده می‌شود که خود پرسش آن را خواسته؛ بریدن فهرستِ بی‌تعداد برای نمایش، معنای درخواست نیست (درستی کل را بُعد result می‌سنجد) */
    if (e.limit && (e.limit || null) !== (A.limit || null)) why.push('limit:' + A.limit + '≠' + e.limit);
    if (e.sort && e.sort !== 'dateDesc' && A.sort !== e.sort) why.push('sort:' + A.sort + '≠' + e.sort);
  }
  return { ok: !why.length, why };
}

/* مقدار واقعی برای مقایسه با oracle */
function actualValue(s, A, O) {
  const d = s.data || {};
  if (O.kind === 'number') {
    if (s.tool === 'transactions.aggregate') return A.measure === 'count' ? d.count : A.measure === 'avg' ? d.avg : d.sum;
    if (s.tool === 'transactions.search') { if (A.measure === 'max' || A.measure === 'min') return d.items && d.items[0] ? d.items[0].amount : null; return d.total; }
    return null;
  }
  if (O.kind === 'rows') {
    if (s.tool === 'transactions.get') return d.item ? d.item.amount : null;
    if (s.tool === 'transactions.search') return (A.measure === 'max' || A.measure === 'min') ? (d.items && d.items[0] ? d.items[0].amount : null) : d.total;
    return null;
  }
  if (O.kind === 'chart') return d.total;
  return null;
}
function scoreResult(e, s, A, O) {
  if (!O) return null;
  const d = s.data || {};
  if (A.act !== 'query') return false;
  if (O.kind === 'advice' || O.kind === 'budget' || O.kind === 'help') return A.output === O.kind;
  if (O.kind === 'projects') return !!d.projects && d.projects.slice().sort().join('|') === O.names.slice().sort().join('|');
  if (O.kind === 'debt') { if (!d.list) return false; const k = (l) => l.debtor + '>' + l.creditor + '=' + l.amount; return d.list.map(k).sort().join('|') === O.list.map(k).sort().join('|'); }
  if (O.kind === 'balance') return s.tool === 'projects.summary' && d.incomeSum === O.income && d.expenseSum === O.expense;
  if (O.kind === 'compare') { if (!d.a || !d.b) return false; const f = e.tab === 'income' ? 'incomeSum' : 'expenseSum'; return [d.a[f], d.b[f]].sort().join('|') === [O.a, O.b].sort().join('|') && d.a[f] != null; }
  if (O.kind === 'ranking') {
    let list = null;
    if (d.cats) list = d.cats.map((c) => ({ id: c.id, sum: c.sum })); else if (d.groups) list = d.groups.map((g) => ({ id: g.key, sum: g.sum }));
    if (!list) return false;
    const top = list.filter((c) => c.id !== 'other')[0];
    return !!top && top.id === O.top && top.sum === O.topSum;
  }
  if (O.kind === 'rows' && !(e.measure === 'max' || e.measure === 'min' || e.output === 'row')) {
    if (s.tool !== 'transactions.search') return false;
    return d.total === O.value && (O.count == null || d.count === O.count || (e.limit && d.items && d.items.length === O.count));
  }
  const v = actualValue(s, A, O);
  return v != null && O.value != null && Math.round(v) === Math.round(O.value);
}
function scoreIds(e, s, A, O) {
  if (!O || !O.ids || A.act !== 'query') return null;
  const d = s.data || {};
  if (O.kind === 'rows') {
    const got = d.items ? d.items.map((x) => x.id) : (d.item ? [d.item.id] : null);
    if (!got) return false;
    if (O.ordered) return got.slice(0, O.ids.length).join('|') === O.ids.join('|');
    if (O.ids.length > got.length) return null;          /* فهرست بریده‌شده: کامل قابل مقایسه نیست */
    return got.slice().sort().join('|') === O.ids.slice().sort().join('|');
  }
  if (O.kind === 'number' && s.selIds) return s.selIds.slice().sort().join('|') === O.ids.slice().sort().join('|');
  return null;
}
const LEAK = /(^|[^a-z_])(text|tab|args?|amountEq|amountMin|amountMax|insights\.[a-z]+|transactions\.[a-z]+|arg_not_supported|multi_part|other)([^a-z_]|$)|پشتیبانی نمی‌شود|چند عملیات در یک جمله|u_[a-z0-9]{6,}/;
const hasFigure = (text, v) => {
  if (v == null) return false;
  const t = String(text);
  if (t.indexOf(fmt(v)) >= 0) return true;
  if (v >= 1e6) { const m = Math.round(v / 1e5) / 10; const s = fa(String(m).replace('.', '٫')); if (t.indexOf(s + ' میلیون') >= 0) return true; }
  return false;
};
function scoreText(turn, e, s, A, O) {
  const why = [], t = String(s.text || '');
  if (LEAK.test(t)) why.push('leak:' + (t.match(LEAK) || [''])[0].trim());
  const mN = /([۰-۹0-9]+) تای اول/.exec(t);
  if (mN && s.data && s.data.items) { const n = +String(mN[1]).replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)); if (n !== s.data.items.length) why.push('stated_' + n + '_shown_' + s.data.items.length); }
  if (turn.noTypoNote && /در نظر گرفتم/.test(t)) why.push('typo_note_for_suffix');
  if (e.act === 'meta') {
    const D = /(^|[^۰-۹0-9])(۷|7)([^۰-۹0-9]|$)/.test(t) && /آذر/.test(t), TM = /[۰-۹0-9]{1,2}[:٫][۰-۹0-9]{2}/.test(t), G = /(2026|۲۰۲۶)/.test(t) && /(نوامبر|November|(^|[^۰-۹0-9])(28|۲۸)([^۰-۹0-9]|$))/.test(t);
    const need = { date: D, time: TM, datetime: D && TM, gregorian: G, weekday: /شنبه/.test(t), help: /(می‌تونم|می‌توانم|کمک)/.test(t) }[e.meta];
    if (!need) why.push('meta_' + e.meta + '_missing');
  }
  if ((e.act === 'chat' || e.act === 'refuse' || e.act === 'meta') && /[۰-۹0-9][۰-۹0-9,٬]{3,} ?(تومان|تومن)/.test(t)) why.push('money_in_nonquery');
  if (e.act === 'query' && O && A.act === 'query') {
    if (O.kind === 'number' || (O.kind === 'rows' && (e.measure === 'max' || e.measure === 'min' || e.output === 'row'))) {
      if (O.value === 0 || O.value == null) { if (!/(ثبت نشده|نیست|نداشت|صفر|هیچ|پیدا نشد)/.test(t)) why.push('zero_not_stated'); }
      else if (!hasFigure(t, O.value)) why.push('figure_missing:' + O.value);
    }
    if (O.kind === 'ranking') {
      if (O.top && t.indexOf(CAT_FA[O.top] || O.top) < 0) why.push('top_label_missing:' + (CAT_FA[O.top] || O.top));
      if (/^[^\n]*\n?\s*(۱\.|1\.|-)\s*(سایر|other)/m.test(t)) why.push('other_ranked_first');
      if (turn.otherWarn && O.otherShare > 0.3 && !/(سایر|بدون دسته|دسته ندارند)[^\n]{0,60}(٪|درصد)/.test(t)) why.push('other_share_warning_missing');
    }
    if (O.kind === 'compare' && !(hasFigure(t, O.a) && hasFigure(t, O.b))) why.push('compare_figures_missing');
    if (O.kind === 'balance' && !hasFigure(t, Math.abs(O.value))) why.push('balance_missing');
  }
  return { ok: !why.length, why };
}
function scoreTool(e, s) {
  const d = s.data || {};
  if (!s.tool) return null;
  const why = [];
  if (s.tool === 'insights.chart' && d.items) { const sm = d.items.reduce((t, x) => t + (x.sum || 0), 0); if (sm !== d.total) why.push('chart_items_sum≠total'); if (d.items.some((x) => /^(u_|other$)/.test(String(x.label || '')))) why.push('raw_label'); }
  if (d.groups && d.groups.some((g) => /^(u_[a-z0-9]+|other)$/.test(String(g.key))) && /(u_[a-z0-9]{6,}|(^|\s)other(\s|$))/.test(s.text)) why.push('raw_group_key_in_text');
  if (s.tool === 'reports.compare' && (!d.a || !d.b)) why.push('compare_side_missing');
  if (s.tool === 'transactions.search' && d.items && d.count != null && d.items.length > d.count) why.push('items>count');
  return why.length ? { ok: false, why } : { ok: true, why };
}

function scoreTurn(turn, s) {
  const e = turn.e, A = actualRequest(s), O = OR.evaluate(e);
  const rq = scoreRequest(e, A);
  const tm = e.act === 'query' && e.time && e.time !== 'stock' && A.act === 'query' ? sameTime(OR.resolveTime(e.time), A.time) : (e.act === 'query' && A.act !== 'query' ? false : null);
  const res = scoreResult(e, s, A, O), ids = scoreIds(e, s, A, O), tx = scoreText(turn, e, s, A, O), tl = scoreTool(e, s);
  const dims = { request: rq.ok, time: tm, result: res, ids, text: tx.ok, tool: tl ? tl.ok : null };
  const pass = Object.keys(dims).every((k) => dims[k] !== false);
  return { q: turn.q, pass, dims, why: rq.why.concat(tm === false ? ['time:' + JSON.stringify(A.time)] : [], res === false ? ['result'] : [], ids === false ? ['ids'] : [], tx.why, tl && !tl.ok ? tl.why : []), expected: e, actual: A, oracle: O ? { kind: O.kind, value: O.value, top: O.top, a: O.a, b: O.b, count: O.count } : null, tool: s.tool, args: s.args, text: String(s.text || '').slice(0, 300) };
}
module.exports = { scoreTurn, actualRequest, scoreRequest, sameTime, fmt, fa };
