/* ===== Request نسخهٔ ۲ (مرحلهٔ E1) — فقط حالت سایه =====
   طبق docs/assistant-nlu/stage-E1-design-fa.md. بیرون از src/ است؛ در index.html و APK نمی‌آید؛ مسیر اجرای نرم‌افزار را لمس نمی‌کند.
   روی L0–L2 نسخهٔ ۱ (HKNLU.parse با opts.tags) سوار است و قاب را با چهار تفکیک تازه می‌سازد:
     ۱) txn_type: income | expense | both | unspecified  (unspecified هرگز «هر دو» نیست؛ both فقط با گفتهٔ صریح)
     ۲) measure (چه حساب شود) جدا از presentation (چطور نمایش داده شود)؛ مقایسه محور دارد (compare.axis)
     ۳) subject[].scope: one | many | all | unknown
     ۴) speech_act: question | command | noun_phrase | statement | meta_dialogue | clarification_answer | social | fragment (فعل دور ریخته نمی‌شود)
   قاعدهٔ «نامعلوم صریح»: هیچ لایه‌ای نامعلوم را بی‌صدا با پیش‌فرض پر نمی‌کند؛ L4 از زمینه، L5 فقط زمان، L6 پرسش.
   تصمیم‌های کاربر (E1): «نمودار خرج آبان» پیش‌فرض تفکیک دسته‌ای؛ «همه‌ش/کل» به‌تنهایی both نیست؛ گروه اسمی بی فعل با یک برداشت اجرا می‌شود. */
(function (root) {
  'use strict';
  var N = root.HKNLU; if (!N || !N.Context) throw new Error('HKNLU و HKNLU.Context لازم است');
  var clone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
  var K = function (s) { return N._key(s); };
  var has = function (t, c) { return (t.cls || []).some(function (x) { return x.split(':')[0] === c; }); };
  var val = function (t, c) { var x = (t.cls || []).filter(function (y) { return y.split(':')[0] === c; })[0]; return x ? x.slice(c.length + 1) : null; };

  /* فعل صرف‌شده (اول‌شخص؛ گذشته یا حال): ستاک‌های رایج مالی. فقط برای تشخیص نوع جمله؛ معنای مالی از L1 می‌آید */
  var STEMS = ['زد', 'خرید', 'فروخت', 'گرفت', 'داد', 'پرداخت', 'ریخت', 'کرد', 'رفت', 'آورد', 'برد', 'خورد', 'زن', 'خر', 'فروش', 'گیر', 'ده', 'پرداز', 'کن'];
  var VERB_RE = new RegExp('^(ن|نمی|می|ب)?(' + STEMS.join('|') + ')(م|یم)$');
  var IMPER_RE = /^(بده|بگو|بکش|کن|بکن|بیار|بفرست|بنویس|ببین|نشونم|نشون|نشان|بگید|بدید|بکشید|کنید|حساب|پیداکن)$/;
  var META_DIALOGUE_RE = /(سوال|سؤال|میپرسی|پرسیدی|میپرسید|پرسید|بپرسی|سوالو|سؤالو)/;
  var PRESENT_RE = /^(جدول|نمودار|چارت|گراف)(ش|شو|شون|شم)?$/;
  var ALL_GROUP = { project: /^(پروژهها|پروژههام|پروژههای|پروژههامو|همهپروژهها)$/, person: /^(قرضهام|بدهیهام|طلبهام|بدهکاریهام|قرضها|بدهیها|طلبها)$/, account: /^(حسابها|حسابهام|کارتها|کارتهام|بانکها)$/ };

  function speechAct(R1, tags, text) {
    var ks = tags.map(function (t) { return t.k; });
    var q = /[؟?]/.test(text) || tags.some(function (t) { return has(t, 'QW') || has(t, 'MEAS') || has(t, 'CHAND'); });
    var verbs = tags.filter(function (t) { return VERB_RE.test(t.k); });
    var imper = ks.some(function (k) { return IMPER_RE.test(k); }) || (R1.text && /(نشون|نشان) ?(بده|بدید|ببینم)|حساب کن|مقایسه ?(ش)? ?کن|پیدا ?کن|رسم کن|نمودار(ش)? ?(کن|بکش)/.test(text));
    var why = tags.some(function (t) { return has(t, 'QW') && val(t, 'QW') === 'why'; });
    if (why && ks.some(function (k) { return META_DIALOGUE_RE.test(k); })) return { kind: 'meta_dialogue', evidence: 'why+ask_verb' };
    if (R1.act === 'chat' || (R1.act === 'meta' && !q && !imper)) return { kind: 'social', evidence: 'chat_lexicon' };
    var verb = verbs[0] ? { form: verbs[0].raw, person: /یم$/.test(verbs[0].k) ? '1pl' : '1sg', tense: /^(می|نمی)/.test(verbs[0].k) ? 'present' : 'past' } : null;
    if (q) return { kind: 'question', verb: verb, evidence: 'question_word_or_mark' };
    if (imper) return { kind: 'command', verb: verb, evidence: 'imperative' };
    if (verb) return { kind: 'statement', verb: verb, evidence: 'finite_verb_without_question' };
    var subj = R1.ents && R1.ents.length || tags.some(function (t) { return has(t, 'TAB') || has(t, 'TXN') || has(t, 'DEBT') || has(t, 'PROJW') || has(t, 'BAL'); });
    return subj ? { kind: 'noun_phrase', evidence: 'no_verb_no_question' } : { kind: 'fragment', evidence: 'no_subject' };
  }

  function parse2(text, world) {
    var R1 = N.parse(text, world, { tags: true }), tags = R1.tags || [];
    var R = { v: 2, text: R1.text, tokens: tags.map(function (t) { return { raw: t.raw, span: t.span }; }), speech_act: speechAct(R1, tags, String(text || '')),
      measure: { op: null, compare: null, group_by: [], limit: R1.limit || null, sort: R1.sort || null, idx: R1.idx || null }, presentation: { kind: 'default', origin: 'default' },
      txn_type: { value: 'unspecified', origin: null }, subject: [], exclude: [], amount: R1.amount || {}, time: { kind: 'unspecified', origin: null },
      dependency: clone(R1.dependency), correction: R1.correction || null, ambiguity: [], meta: R1.meta ? { kind: R1.meta } : null, v1: { act: R1.act, output: R1.output, ask: R1.ask }, evidence: R1.evidence || [], unresolved: R1.unresolved || [] };
    var deps = R.dependency && R.dependency.kind === 'needs_context';
    /* ۱) نوع تراکنش */
    var tabT = tags.filter(function (t) { return has(t, 'TAB'); }), tabs = tabT.map(function (t) { return val(t, 'TAB'); }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    if (tabs.length === 2) { R.txn_type = { value: 'both', origin: 'word' }; R.measure.group_by.push('txn_type'); }
    else if (tabs.length === 1) R.txn_type = { value: tabs[0], origin: tabT.some(function (t) { return VERB_RE.test(t.k) || /(یدم|یدیم|یدی)$/.test(t.k); }) ? 'verb' : 'word' };
    else if (tags.some(function (t) { return has(t, 'TXN') && /^(تراکنش|ردیف)/.test(t.k); })) R.txn_type = { value: 'both', origin: 'word' };
    else if ((R1.ents || []).some(function (e) { return e.type === 'category'; })) R.txn_type = { value: 'expense', origin: 'category' };
    /* ۳) موضوع و دامنه */
    var byType = {}; (R1.ents || []).forEach(function (e) { (byType[e.type] = byType[e.type] || []).push(e.v); });
    Object.keys(byType).forEach(function (ty) { R.subject.push({ type: ty, scope: byType[ty].length > 1 ? 'many' : 'one', values: byType[ty], origin: 'message' }); });
    Object.keys(ALL_GROUP).forEach(function (ty) { if (!byType[ty] && tags.some(function (t) { return ALL_GROUP[ty].test(t.k); })) R.subject.push({ type: ty, scope: 'all', values: [], origin: 'message' }); });
    var indefIdx = tags.findIndex(function (t, i) { return has(t, 'PROJW') && tags[i - 1] && /^(یه|یک|یکی)$/.test(tags[i - 1].k); });
    if (!byType.project && indefIdx > 0) R.subject.push({ type: 'project', scope: 'unknown', values: [], origin: 'message', evidence: [tags[indefIdx - 1].raw, tags[indefIdx].raw] });
    var allProj = R.subject.some(function (s) { return s.type === 'project' && s.scope === 'all'; });
    /* ۲) سنجه و نمایش */
    var chartCue = tags.some(function (t) { return has(t, 'OUT') && val(t, 'OUT') === 'chart'; }), tableCue = tags.some(function (t) { return PRESENT_RE.test(t.k) && /^جدول/.test(t.k); });
    /* E1-اصلاح ب: واژهٔ نمایش با پسوند ارجاع («جدولش»، «نمودارش»، «چارتشو») ارجاع به پاسخ قبلی است؛ تصمیم v2 دربارهٔ وابستگی، فیلدبه‌فیلد */
    var presRef = tags.filter(function (t) { var m = PRESENT_RE.exec(t.k); return m && m[2]; })[0];
    if (presRef && !deps) { R.dependency = { kind: 'needs_context', reasons: ['anaphor:' + presRef.raw], source: 'v2' }; deps = true; }
    if (chartCue) R.presentation = { kind: 'chart', origin: 'message' }; else if (tableCue) R.presentation = { kind: 'table', origin: 'message' };
    var o = R1.output, ms = R1.measure;
    if (o === 'number') R.measure.op = ms || 'sum';
    else if (o === 'list') R.measure.op = 'rows';
    else if (o === 'row') { R.measure.op = 'rows'; R.measure.idx = R1.idx; }
    else if (o === 'ranking') { R.measure.op = 'breakdown'; R.measure.group_by.push('category'); }
    else if (o === 'chart') { if (deps && !tabs.length && !(R1.ents || []).length && !(R1.time && /^(explicit|relative_to_open)$/.test(R1.time.origin))) R.measure.op = null; else { R.measure.op = 'breakdown'; R.measure.group_by.push(R1.group_by || 'category'); } }
    else if (o === 'compare') { R.measure.op = 'sum'; R.measure.compare = { axis: 'time', items: R1.time && R1.time.kind === 'compare' ? [R1.time.a, R1.time.b].filter(Boolean) : [] }; }
    else if (o === 'debt') R.measure.op = 'debt';
    else if (o === 'balance') R.measure.op = 'balance';
    else if (o === 'projects') { R.measure.op = 'entity_list'; if (!R.subject.some(function (s) { return s.type === 'project'; })) R.subject.push({ type: 'project', scope: 'all', values: [], origin: 'message' }); }
    else if (o === 'advice' || o === 'budget') R.measure.op = o;
    if (allProj && tags.some(function (t) { return has(t, 'BAL') || has(t, 'DEBT'); })) R.measure.op = 'balance';
    if (R.measure.op === 'debt' && !R.subject.some(function (s) { return s.type === 'person'; })) R.subject.push({ type: 'person', scope: 'all', values: [], origin: 'message' });
    /* زمان: فقط آنچه جمله گفته (پیش‌فرض‌ها کار L5) */
    if (R1.time && /^(explicit|relative_to_open)$/.test(R1.time.origin || '') && R1.time.kind !== 'compare') R.time = clone(R1.time);
    else if (R1.time && R1.time.kind === 'compare') R.time = { kind: 'unspecified', origin: null };
    /* ابهام‌های بی‌نیاز به داده (از L2/L3) */
    /* E1-اصلاح ب و ج: ابهامِ v1 فقط fallback است. هر دلیل یک «دقت» دارد:
         ۳ = ساخت چندواژه‌ای مستند در v2 (مثل «یه پروژه»، جملهٔ خبری با فعل صرف‌شده)
         ۲ = دلیل فیلدیِ v1 با شاهد مشخص (دو بازه، زمان دوپهلو، نقش عدد)
         ۰ = دلیل عمومی v1 (نفهمیدم، بی دامنه)
       دلیل عمومی v1 وقتی v2 برای همان جمله برداشتی مشخص دارد (سنجه، نمایشِ ارجاعی، نوع جمله، یا دلیل دقیق‌تر) کنار می‌رود.
       دلیل فیلدیِ v1 کنار می‌رود فقط اگر واژهٔ شاهدش را یک ساخت دقیق‌ترِ v2 مصرف کرده باشد (مثل «یه» در «یه پروژه»). */
    var v1Amb = R1.act === 'ask' && R1.ask ? { field: R1.ask.reason === 'two_periods' || R1.ask.reason === 'ambiguous_time' ? 'time' : R1.ask.reason === 'number_without_role' ? 'amount_or_count' : 'request', reason: R1.ask.reason, candidates: [], data_dependent: false, source: 'v1', specificity: /^(two_periods|ambiguous_time|number_without_role|tab_switch_subject|contradiction|ambiguous_amount|vague_size)$/.test(R1.ask.reason) ? 2 : 0 } : null;
    var v2Amb = [];
    if (R.speech_act.kind === 'statement' && !deps) v2Amb.push({ field: 'intent', reason: 'statement_without_request', candidates: ['query', 'other'], data_dependent: false, source: 'v2', specificity: 3, evidence: R.speech_act.verb ? [R.speech_act.verb.form] : [] });
    var unk = R.subject.filter(function (s) { return s.scope === 'unknown'; })[0];
    if (unk) v2Amb.push({ field: 'subject', reason: 'entity_unknown', candidates: [], data_dependent: false, source: 'v2', specificity: 3, evidence: unk.evidence || [] });
    var v2Decided = !!R.measure.op || (deps && R.presentation.kind !== 'default') || /^(statement|meta_dialogue)$/.test(R.speech_act.kind) || v2Amb.length;
    if (v1Amb) {
      var consumed = v1Amb.reason === 'number_without_role' && v2Amb.some(function (a) { return (a.evidence || []).some(function (w) { return (R1.unresolved || []).some(function (u) { return u.kind === 'number_without_role' && N._key(u.text) === N._key(w); }); }); });
      if (v1Amb.specificity === 0 && v2Decided) R.v1_ambiguity_dropped = { reason: v1Amb.reason, why: 'v2_has_reading' };
      else if (consumed) R.v1_ambiguity_dropped = { reason: v1Amb.reason, why: 'evidence_consumed_by_v2_construction' };
      else v2Amb.push(v1Amb);
    }
    R.ambiguity = v2Amb.sort(function (a, b) { return b.specificity - a.specificity; });
    R.v1act = R1.act; R.meta = R1.meta ? { kind: R1.meta } : (R.speech_act.kind === 'meta_dialogue' ? { kind: 'explain_pending' } : null);
    return R;
  }

  /* ---------- L4 (v2): ادغام فیلدبه‌فیلد روی فیلدهای v2 ---------- */
  var EXPLICIT = /^(anaphor|demonstrative|ordinal|correction|refine:only|incomplete:tail_question|incomplete:tab_switch|incomplete:compare_one_period)/;
  var SUBJ = /^(row_term|category)$/;
  function newState() { return { last: null, pending: null, turn: 0 }; }
  function resolve2(R, S, world) {
    var out = clone(R), prov = out.provenance = {};
    var mark = function (f, s) { prov[f] = s; };
    if (!R.dependency || R.dependency.kind !== 'needs_context') { out.resolution = 'standalone'; return out; }
    var L = S.last; if (!L) { out.ambiguity.push({ field: 'context', reason: 'missing_context', candidates: [], data_dependent: false }); out.resolution = 'no_context'; return out; }
    var P = L.req, src = 'context:' + L.turn + (L.empty ? '(empty)' : '');
    var explicitRef = (R.dependency.reasons || []).some(function (r) { return EXPLICIT.test(r); }), dropFilters = !!L.empty && !explicitRef;
    if (L.empty) { out.context_empty = true; out.context_filters_dropped = dropFilters; }
    out.resolution = 'merged';
    if (R.correction) { var C = clone(P); C.text = R.text; C.resolution = 'correction'; C.dependency = R.dependency; C.speech_act = R.speech_act; C.provenance = { all: src };
      if (R.correction.hint === 'project') { var pj = (P.subject || []).filter(function (s) { return s.type === 'project'; })[0] || (L.mentions || []).filter(function (s) { return s.type === 'project'; })[0]; if (pj) { C.measure = { op: 'balance', compare: null, group_by: [], limit: null, sort: null }; C.subject = [pj]; C.time = { kind: 'unspecified', origin: null }; } }
      return C; }
    if (R.measure.idx) { if (P.measure.op !== 'rows') { out.ambiguity.push({ field: 'context', reason: 'ordinal_without_list', candidates: [], data_dependent: false }); return out; } if (L.empty) { out.ambiguity.push({ field: 'context', reason: 'ordinal_on_empty', candidates: [], data_dependent: false }); return out; } out.of = clone(P); mark('of', src); return out; }
    /* سنجه: نامعلوم ← از زمینه (با مقایسه، تفکیک، تعداد، ترتیب)؛ تعویض شکل نمایش به سنجه دست نمی‌زند */
    if (!R.measure.op) { out.measure = clone(P.measure); out.measure.idx = null; mark('measure', src); }
    else if (/^(sum|count|avg)$/.test(R.measure.op) && P.measure.op === 'rows' && P.measure.limit && !R.measure.limit && !dropFilters) { out.measure.limit = P.measure.limit; out.measure.sort = P.measure.sort; mark('measure.limit', src); }
    if (R.measure.op && !R.measure.compare && P.measure.compare && R.measure.op === P.measure.op) { out.measure.compare = clone(P.measure.compare); mark('measure.compare', src); }
    if (R.presentation.kind === 'default' && P.presentation && P.presentation.kind !== 'default') { out.presentation = clone(P.presentation); mark('presentation', src); }
    /* نوع تراکنش: صریحِ تازه مقدم؛ تعویض نوع موضوعِ مخصوص نوع را کنار می‌گذارد (یا با هم‌نامِ دو نوع می‌پرسد؛ تصمیم C) */
    /* E1-اصلاح الف: «فقط هزینه‌ها/درآمدها» پس از درخواستی که صریحاً هر دو نوع بود = باریک کردن همان قید، نه تعویض نوع و نه ابهام.
       فقط قیدی که از خود پیام آمده (origin word/verb) باریک می‌کند؛ unspecified هرگز خودکار به یک نوع تبدیل نمی‌شود. */
    var newT = R.txn_type.value !== 'unspecified' && /^(word|verb)$/.test(R.txn_type.origin || '');
    var narrowed = newT && P.txn_type.value === 'both' && /^(income|expense)$/.test(R.txn_type.value);
    var switched = newT && !narrowed && /^(income|expense)$/.test(P.txn_type.value) && R.txn_type.value !== P.txn_type.value;
    if (narrowed) { mark('txn_type', 'message:narrowed_from_both@' + src); out.measure.group_by = (out.measure.group_by || []).filter(function (g) { return g !== 'txn_type'; }); }
    if (!newT && R.txn_type.value === 'unspecified') { out.txn_type = clone(P.txn_type); mark('txn_type', src); }
    var prevTerms = (P.subject || []).filter(function (s) { return s.type === 'row_term'; });
    if (switched && !R.subject.length && prevTerms.length && /^(income|expense)$/.test(R.txn_type.value) && N.termInTab && world && prevTerms.every(function (s) { return s.values.every(function (v) { return N.termInTab(world, v, R.txn_type.value); }); })) {
      out.ambiguity.push({ field: 'subject', reason: 'tab_switch_subject', candidates: ['keep', 'drop'], data_dependent: true, term: prevTerms.map(function (s) { return s.values.join(' '); }).join(' '), tab: R.txn_type.value });
      out.__options = { keep: prevTerms }; }
    var newTypes = R.subject.map(function (s) { return SUBJ.test(s.type) ? 'subject' : s.type; });
    var keep = dropFilters ? [] : (P.subject || []).filter(function (s) { var g = SUBJ.test(s.type) ? 'subject' : s.type; if (newTypes.indexOf(g) >= 0) return false; if (switched && g === 'subject') return false; if (out.measure.op === 'debt' && s.type !== 'person') return false; if (out.measure.op === 'balance' && s.type !== 'project') return false; return true; });
    if (keep.length) { out.subject = keep.concat(R.subject); mark('subject', src); }
    if (!dropFilters && !switched && !Object.keys(R.amount || {}).length && /^(sum|count|avg|max|min|rows)$/.test(out.measure.op || '')) { out.amount = clone(P.amount || {}); }
    /* زمان: صریحِ تازه مقدم؛ مقایسهٔ یک‌طرفه طرف دیگر را از زمینه */
    if (R.v1 && R.v1.output === 'compare' && out.measure.compare && out.measure.compare.items.length === 1) { out.measure.compare.items = [P.time, out.measure.compare.items[0]]; mark('measure.compare', 'message+' + src); }
    if (out.time.kind === 'unspecified') { out.time = clone(P.time); mark('time', src); }
    return out;
  }
  /* پاسخ به پرسش در انتظار: فقط فیلد مبهم کامل می‌شود */
  function answerPending(text, R, S) {
    var P = S.pending; if (!P || !P.req || !P.req.ambiguity || !P.req.ambiguity.length) return null;
    var A = P.req.ambiguity[0], k = N.tokenize(text).map(function (t) { return t.k; });
    if (A.reason === 'tab_switch_subject') {
      var all = k.some(function (x) { return /^(کل|همه|همهٔ|همش|تمام)$/.test(x); }), named = N.tokenize(A.term).every(function (t) { return k.some(function (y) { return y.indexOf(t.k) === 0; }); }), same = k.some(function (x) { return /^(همون|همین|همان)$/.test(x); });
      if (!(all !== (named || same))) return null;
      var r = clone(P.req); r.ambiguity = []; r.speech_act = { kind: 'clarification_answer', evidence: 'answers:' + A.reason }; r.text = text; r.resolution = 'clarified';
      if (!all) r.subject = (r.subject || []).filter(function (s) { return s.type !== 'row_term'; }).concat(P.req.__options.keep);
      return r;
    }
    return null;
  }
  /* ---------- L6 (v2) ---------- */
  function gate2(req, S) {
    if (req.v1act === 'refuse') return { route: 'refuse' };
    if (req.speech_act.kind === 'meta_dialogue') return { route: 'chat_meta', kind: S && S.pending ? 'explain_pending' : 'about_assistant' };
    if (req.meta && req.meta.kind === 'help') return { route: 'help' };
    if (req.speech_act.kind === 'social' || (req.v1act === 'meta' && !req.measure.op)) return { route: 'chat_meta', kind: (req.meta && req.meta.kind) || 'chat' };
    if (req.ambiguity && req.ambiguity.length) return { route: 'clarify', reason: req.ambiguity[0].reason };
    if (!req.measure.op) return { route: 'clarify', reason: req.speech_act.kind === 'statement' ? 'statement_without_request' : 'not_understood' };
    return { route: 'execute', via: req.resolution === 'correction' ? 'correction' : req.resolution === 'merged' ? 'reference' : req.resolution === 'clarified' ? 'clarified' : 'direct' };
  }
  /* ---------- L5 (v2): همان سیاست مصوب (HKNLU.Context.timePolicy)، با «نامعلوم» صریح ---------- */
  var STOCK = { balance: 'balance', debt: 'debt', entity_list: 'projects' };
  function time2(req, world) {
    var T = N.Context.timePolicy, out1 = STOCK[req.measure.op] || 'number';
    if (req.measure.compare && req.measure.compare.items && req.measure.compare.items.length) return { kind: 'compare', items: req.measure.compare.items.map(function (x) { return T({ output: 'number', time: x }, world); }), origin: 'explicit' };
    var t = req.time && req.time.kind !== 'unspecified' ? req.time : null;
    return T({ output: out1, time: t }, world);
  }
  function turn(text, world, S) {
    S.turn++;
    var R = parse2(text, world), ans = answerPending(text, R, S), res = ans || resolve2(R, S, world), g = gate2(res, S);
    var tm = g.route === 'execute' ? time2(res.of ? res.of : res, world) : null;
    return { request: res, gate: g, time: tm, state_turn: S.turn };
  }
  function commit(S, t, result) {
    if (!t || t.gate.route !== 'execute' || !result || result.error) { if (t && t.gate.route === 'clarify') S.pending = { req: t.request, turn: S.turn }; return S; }
    var mentions = ((S.last && S.last.mentions) || []).concat((t.request.subject || []).filter(function (s) { return !SUBJ.test(s.type); })).slice(-6);
    S.last = { req: clone(t.request), turn: S.turn, empty: !!result.empty, mentions: mentions }; S.pending = null; return S;
  }
  root.HKNLU2 = { version: 2, parse: parse2, newState: newState, resolve: resolve2, gate: gate2, time: time2, turn: turn, commit: commit };
})(typeof window !== 'undefined' ? window : this);
