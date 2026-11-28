/* ===== هستهٔ فهم معنایی، مرحلهٔ C: L4 (حل وابستگی گفتگو)، L5 (سیاست زمانی واحد + QueryPlan آزمایشی)، L6 (دروازهٔ تصمیم) — فقط حالت سایه =====
   روی HKNLU.parse (L0–L3) سوار است؛ بیرون از src/ است و در index.html و APK نمی‌آید. هیچ ابزار مالی اجرا نمی‌شود و چیزی به کاربر نشان داده نمی‌شود.
   L4: یک ConversationState واحد. وابستگی فقط وقتی حل می‌شود که L3 آن را با دلیل علامت زده باشد (ارجاع، ناقص، پالایش، ترتیبی، اعتراض).
       ادغام فیلدبه‌فیلد: فیلد صریح پیام تازه مقدم است؛ تغییر نوع، شرط‌های مخصوص نوع را پاک می‌کند؛ تغییر خروجی قاب را نگه می‌دارد؛ منشأ هر فیلد ثبت می‌شود.
       وضعیت: فقط Request اجراشده بی خطا ذخیره می‌شود (پرسش، گپ، رد و خطا هرگز)؛ نتیجهٔ صفر هم ذخیره می‌شود ولی با empty=true.
       نتیجهٔ صفر: با ارجاع صریح (ضمیر/اشاره، ترتیبی، اعتراض، «X چی؟»، تعویض نوعِ ارجاعی، مقایسهٔ یک‌طرفه) شرط‌های کاربر می‌مانند و Request
       علامت context_empty می‌گیرد (پرسش قبلی صفر بود)؛ با نشانهٔ ضعیف («فقط/هم/…» یا فقط بازه) شرط‌های آن پرسش بی‌نتیجه منتقل نمی‌شوند؛
       ارجاع ترتیبی به فهرست خالی ← پرسش.
   L5: یک تابع برای بازهٔ همهٔ ابزارها: پیش‌فرض جریان‌ها = ماه باز؛ مقدار انباشته = همهٔ زمان‌ها؛ خروجی = بازهٔ روزانهٔ صریح (from/to) با منشأ.
   L6: مسیر یکی از execute | clarify | chat_meta | help | refuse؛ پیام کاربر فقط متن ساده (بی هیچ اصطلاح فنی). */
(function (root) {
  'use strict';
  var N = root.HKNLU; if (!N) throw new Error('HKNLU (L0–L3) بارگذاری نشده');
  var mdays = function (y, m) { return m <= 6 ? 31 : m <= 11 ? 30 : ([1, 5, 9, 13, 17, 22, 26, 30].indexOf(((y % 33) + 33) % 33) >= 0 ? 30 : 29); };
  var clone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
  var STOCK = /^(debt|balance|projects)$/;
  var SUBJ = /^(row_term|category)$/;

  function newState() { return { last: null, pending: null, turn: 0 }; }
  var explicitTime = function (t) { return !!t && /^(explicit|relative_to_open|partial)$/.test(t.origin || ''); };

  /* ---------- L4 ---------- */
  function resolve(R, S, world) {
    var prov = {}, out = clone(R);
    out.provenance = prov;
    var mark = function (f, src) { prov[f] = src; };
    ['output', 'measure', 'tab', 'ents', 'amount', 'limit', 'sort', 'time', 'group_by'].forEach(function (f) { var v = R[f]; if (v != null && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) mark(f, f === 'time' && !explicitTime(v) ? 'default' : 'message'); });
    if (!R.dependency || R.dependency.kind !== 'needs_context') { out.resolution = 'standalone'; return out; }
    var L = S.last;
    if (!L) { out.act = 'ask'; out.ask = { reason: 'missing_context' }; out.resolution = 'no_context'; return out; }
    var P = L.req, src = 'context:' + L.turn + (L.empty ? '(empty)' : '');
    out.act = 'query'; out.resolution = 'merged';
    var EXPLICIT = /^(anaphor|demonstrative|ordinal|correction|refine:only|incomplete:tail_question|incomplete:tab_switch|incomplete:compare_one_period)/;
    var explicitRef = (R.dependency.reasons || []).some(function (r) { return EXPLICIT.test(r); });
    var dropFilters = !!L.empty && !explicitRef;   /* صفرِ قبلی بی ارجاع صریح: شرط‌هایش زمینه نمی‌شوند */
    if (L.empty) { out.context_empty = true; out.context_filters_dropped = dropFilters; }
    /* اعتراض: همان پرسش قبلی دوباره، با نوع موجودیتی که کاربر می‌گوید */
    if (R.correction) {
      var C = clone(P); C.provenance = {}; Object.keys(P).forEach(function (f) { C.provenance[f] = src; });
      if (R.correction.hint === 'project') { var pj = (P.ents || []).filter(function (e) { return e.type === 'project'; })[0] || (L.mentions || []).filter(function (e) { return e.type === 'project'; })[0]; if (pj) { C.output = 'balance'; C.measure = null; C.ents = [pj]; C.time = { kind: 'all', origin: 'default_stock' }; C.provenance.output = 'correction'; } }
      C.resolution = 'correction'; C.act = 'query'; C.dependency = R.dependency; C.text = R.text; return C;
    }
    /* ترتیبی: ردیف N-ام فهرست قبلی */
    if (R.output === 'row') {
      if (P.output !== 'list') { out.act = 'ask'; out.ask = { reason: 'ordinal_without_list' }; return out; }
      if (L.empty) { out.act = 'ask'; out.ask = { reason: 'ordinal_on_empty' }; return out; }
      out.of = clone(P); out.idx = R.idx; mark('of', src); return out;
    }
    var newOut = R.output && R.output !== P.output;
    if (!R.output) { out.output = P.output; out.measure = P.measure; mark('output', src); mark('measure', src); }
    else if (!R.measure && P.output === R.output) { out.measure = P.measure; mark('measure', src); }
    if (out.output === 'row') { out.act = 'ask'; out.ask = { reason: 'missing_context' }; return out; }
    /* نوع: صریح مقدم؛ تعویض نوع شرط‌های مخصوص نوع (نام ردیف، دسته، مبلغ) را کنار می‌گذارد */
    var tabSwitch = !!(R.tab && P.tab && R.tab !== P.tab) || (R.tab && !P.tab && (P.ents || []).some(function (e) { return SUBJ.test(e.type); }));
    /* سیاست (تصمیم کاربر، مرحلهٔ C): تعویض نوع با ارجاع («خرجش چی؟» پس از «درآمد اجاره آبان»)، وقتی نام ردیف قبلی در نوع تازه هم ردیف دارد،
       دو برداشت معتبر دارد (همان ردیف در نوع تازه، یا کل نوع تازه در همان بازه) ← پرسش؛ پاسخ کاربر فقط همین فیلد را کامل می‌کند.
       اگر نام ردیف در نوع تازه ردیفی ندارد، فقط برداشت «کل نوع تازه» معتبر است. */
    var subjPrev = (P.ents || []).filter(function (e) { return e.type === 'row_term'; });
    if (tabSwitch && R.tab && !(R.ents || []).length && subjPrev.length && world && N.termInTab && subjPrev.every(function (e) { return N.termInTab(world, e.v, R.tab); })) {
      var base = resolve(Object.assign({}, R, { dependency: R.dependency }), { last: { req: Object.assign({}, P, { ents: (P.ents || []).filter(function (e) { return !SUBJ.test(e.type); }) }), turn: L.turn, empty: L.empty, mentions: L.mentions }, turn: S.turn }, null);
      var withSubj = clone(base); withSubj.ents = (base.ents || []).concat(subjPrev); withSubj.provenance = Object.assign({}, base.provenance, { ents: src + '+clarified' });
      out.act = 'ask'; out.ask = { reason: 'tab_switch_subject', term: subjPrev.map(function (e) { return e.v; }).join(' '), tab: R.tab, options: { keep: withSubj, drop: base } }; out.resolution = 'ambiguous'; return out;
    }
    if (!R.tab || (out.output === 'ranking' && R.tab === 'expense' && !prov.tab)) { out.tab = P.tab; mark('tab', src); }
    /* موجودیت‌ها: هم‌نوعِ تازه جایگزین می‌شود؛ بقیه از قبل می‌آیند (مگر تعویض نوع یا خروجیِ ناسازگار) */
    var newTypes = (R.ents || []).map(function (e) { return SUBJ.test(e.type) ? 'subject' : e.type; });
    var keep = dropFilters ? [] : (P.ents || []).filter(function (e) {
      var g = SUBJ.test(e.type) ? 'subject' : e.type;
      if (newTypes.indexOf(g) >= 0) return false;
      if (tabSwitch && g === 'subject') return false;
      if (out.output === 'debt' && e.type !== 'person') return false;
      if (out.output === 'balance' && e.type !== 'project') return false;
      return true;
    });
    if (keep.length) { out.ents = keep.concat(R.ents || []); mark('ents', R.ents && R.ents.length ? 'message+' + src : src); }
    /* مبلغ و ترتیب: فقط اگر خروجی همان خانواده بماند و نوع عوض نشده باشد */
    if (!dropFilters && !Object.keys(R.amount || {}).length && !tabSwitch && /^(number|list)$/.test(out.output || '')) { out.amount = clone(P.amount || {}); if (Object.keys(out.amount).length) mark('amount', src); }
    if (!dropFilters && R.limit == null && !tabSwitch && /^(number|list)$/.test(out.output || '') && P.limit != null) { out.limit = P.limit; out.sort = R.sort || P.sort; mark('limit', src); }
    if (/^(chart|ranking|compare|debt|balance)$/.test(out.output || '')) { out.limit = null; out.sort = null; }
    /* زمان: صریحِ پیام تازه مقدم؛ مقایسهٔ یک‌طرفه طرف دیگر را از زمینه می‌گیرد */
    if (R.output === 'compare' && R.time && R.time.kind === 'compare' && !R.time.b) { out.time = { kind: 'compare', a: P.time, b: R.time.a, origin: 'message+' + src }; mark('time', 'message+' + src); }
    else if (!explicitTime(R.time)) { out.time = clone(P.time); mark('time', src); }
    if (!R.group_by && !newOut) { out.group_by = P.group_by || null; }
    return out;
  }

  /* ---------- L5 ---------- */
  var k8 = function (y, m, d) { return y * 10000 + m * 100 + d; };
  function timePolicy(req, world) {
    var OPEN = (world && world.open) || { y: 1405, m: 1 }, t = req.time, o = req.output;
    if (STOCK.test(o || '') && (!t || !explicitTime(t))) return { kind: 'all', origin: 'default_stock', range: null };
    if (!t || t.kind == null || t.origin === 'none') return { kind: 'month', y: OPEN.y, m: OPEN.m, origin: 'default_open_month', range: { from: k8(OPEN.y, OPEN.m, 1), to: k8(OPEN.y, OPEN.m, mdays(OPEN.y, OPEN.m)) } };
    var rng = function (x) {
      if (!x) return null;
      if (x.kind === 'month') return { from: k8(x.y, x.m, 1), to: k8(x.y, x.m, mdays(x.y, x.m)) };
      if (x.kind === 'year') return { from: k8(x.y, 1, 1), to: k8(x.y, 12, mdays(x.y, 12)) };
      if (x.kind === 'range') return { from: k8(x.from.y, x.from.m, x.from.d), to: k8(x.to.y, x.to.m, Math.min(x.to.d, mdays(x.to.y, x.to.m))) };
      return null;
    };
    if (t.kind === 'compare') return { kind: 'compare', a: t.a, b: t.b, origin: t.origin, ranges: [rng(t.a), rng(t.b)] };
    if (t.kind === 'all') return { kind: 'all', origin: t.origin, range: null };
    return Object.assign({}, t, { range: rng(t) });
  }
  /* QueryPlan آزمایشی: خانوادهٔ عملیات مستقل از نام ابزار فعلی؛ فقط برای سنجش سیاست زمانی (L7 ابزار واقعی را انتخاب می‌کند) */
  function plan(req, world) {
    var fam = req.output === 'number' ? 'tx.' + (req.measure || 'sum') : req.output === 'list' ? 'tx.list' : req.output === 'row' ? 'tx.row' : req.output === 'chart' ? 'tx.chart' : req.output === 'ranking' ? 'tx.group_category' : req.output === 'compare' ? 'tx.compare' : req.output === 'debt' ? 'ledger.net' : req.output === 'balance' ? 'project.balance' : req.output === 'projects' ? 'project.list' : req.output === 'advice' ? 'insight.advice' : req.output === 'budget' ? 'insight.budget' : 'unknown';
    var tp = timePolicy(req.output === 'row' && req.of ? req.of : req, world);
    return { family: fam, tab: req.tab || null, ents: req.ents || [], amount: req.amount || {}, limit: req.limit || null, sort: req.sort || null, group_by: req.group_by || null, time: tp };
  }

  /* ---------- L6 ---------- */
  var MSG = {
    tab_switch_subject: function (r) { var a = r.ask || {}; return 'منظورت ' + (a.tab === 'income' ? 'درآمد' : 'خرج') + 'ِ همان «' + a.term + '» است، یا کل ' + (a.tab === 'income' ? 'درآمدها' : 'خرج‌ها') + 'ی همان بازه؟'; },
    number_without_role: function (r) { var u = (r.unresolved || []).filter(function (x) { return x.kind === 'number_without_role'; })[0]; return 'منظورت از «' + (u ? u.text : 'این عدد') + '» چیه؟ تعداد تراکنش، مبلغ یا روز ماه؟'; },
    two_periods: function () { return 'دو بازهٔ زمانی گفتی. می‌خوای این دو را با هم مقایسه کنم، یا هر کدام را جدا حساب کنم؟'; },
    ambiguous_time: function () { return 'منظورت کدوم بازه است؟ مثلاً «این ماه»، «ماه قبل» یا «سه ماه اخیر».'; },
    missing_context: function () { return 'دربارهٔ کدوم پرسش؟ پرسشت را کامل بگو تا حساب کنم.'; },
    ordinal_on_empty: function () { return 'فهرست قبلی هیچ ردیفی نداشت؛ کدام مورد را می‌خواهی؟'; },
    ordinal_without_list: function () { return 'اول یک فهرست بخواه (مثلاً «۵ تا بزرگترین خرج آبان») تا بگویم کدام ردیف منظورت است.'; },
    not_understood: function () { return 'منظورت را کامل نفهمیدم؛ می‌شه جور دیگری بپرسی؟'; },
    out_of_domain: function () { return 'این را نمی‌دانم؛ من فقط دربارهٔ خرج‌ها، درآمدها و حساب‌های خودت جواب می‌دهم.'; }
  };
  function gate(req) {
    if (req.act === 'refuse') return { route: 'refuse', message: MSG.out_of_domain(req) };
    if (req.act === 'meta' && req.meta === 'help') return { route: 'help' };
    if (req.act === 'meta' || req.act === 'chat') return { route: 'chat_meta', kind: req.meta || 'chat' };
    if (req.act === 'ask') { var rs = (req.ask && req.ask.reason) || 'not_understood'; return { route: 'clarify', reason: rs, message: (MSG[rs] || MSG.not_understood)(req) }; }
    if (req.act === 'query' && req.output) return { route: 'execute', via: req.resolution === 'correction' ? 'correction' : req.resolution === 'merged' ? 'reference' : 'direct' };
    return { route: 'clarify', reason: 'not_understood', message: MSG.not_understood(req) };
  }

  /* ---------- یک نوبت کامل L0–L6 ---------- */
  /* پاسخ به پرسش «کدام برداشت؟»: فقط فیلد مبهم کامل می‌شود؛ پاسخ نامربوط پرسش را کنار می‌گذارد و پیام تازه عادی تحلیل می‌شود */
  function answerPending(text, world, S) {
    var P = S.pending && S.pending.req && S.pending.req.ask; if (!P || P.reason !== 'tab_switch_subject' || !P.options) return null;
    var k = N.tokenize(text).map(function (t) { return t.k; }), all = k.some(function (x) { return /^(کل|همه|همهٔ|همش|تمام)$/.test(x); });
    var termK = N.tokenize(P.term).map(function (t) { return t.k; }), named = termK.every(function (x) { return k.some(function (y) { return y === x || y.indexOf(x) === 0; }); }), same = k.some(function (x) { return /^(همون|همین|همان|همونه|همینه)$/.test(x); });
    var pick = all && !named ? P.options.drop : (named || same) && !all ? P.options.keep : null;
    if (!pick) return null;
    var r = clone(pick); r.act = 'query'; r.resolution = 'clarified'; r.text = text; return r;
  }
  function turn(text, world, S) {
    S.turn++;
    var R = N.parse(text, world), ans = answerPending(text, world, S), res = ans || resolve(R, S, world), g = gate(res), pl = g.route === 'execute' ? plan(res, world) : null;
    if (g.route === 'execute' && pl) res.time = Object.assign({}, res.time || {}, pl.time.kind === 'compare' ? { kind: 'compare', a: pl.time.a, b: pl.time.b } : {}, { origin: (res.time && res.time.origin) || pl.time.origin });
    return { parsed: R, request: res, gate: g, plan: pl, state_turn: S.turn };
  }
  /* بعد از اجرا (در سایه: شبیه‌ساز نتیجه) فقط Request اجرا‌شده با نتیجهٔ معتبر در وضعیت می‌ماند */
  function commit(S, t, result) {
    if (!t || t.gate.route !== 'execute' || !result || result.error) { if (t && t.gate.route === 'clarify') S.pending = { req: t.request, turn: S.turn }; return S; }
    var mentions = ((S.last && S.last.mentions) || []).concat((t.request.ents || []).filter(function (e) { return !SUBJ.test(e.type); })).slice(-6);
    S.last = { req: clone(t.request), turn: S.turn, empty: !!result.empty, mentions: mentions }; S.pending = null;
    return S;
  }
  root.HKNLU.Context = { version: 1, newState: newState, resolve: resolve, timePolicy: timePolicy, plan: plan, gate: gate, turn: turn, commit: commit, MSG: MSG };
})(typeof window !== 'undefined' ? window : this);
