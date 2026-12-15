'use strict';
/* مبدل قابل ممیزی برچسب نسخهٔ ۱ ← انتظار Request نسخهٔ ۲ (مرحلهٔ E1).
   فایل‌های برچسب اصلی (قفل‌شده یا نه) هرگز نوشته نمی‌شوند؛ ترجمه در حافظه ساخته می‌شود و هر ترجمه این‌ها را دارد:
     source (مجموعه/مورد/نوبت)، v1 (برچسب اصلی، دست‌نخورده)، v2، rules (قاعده‌های به‌کاررفته با شناسه)،
     status: 'certain' | 'ambiguous' (+ candidates و reason)
   مورد ambiguous تا تأیید کاربر در cases-v2/approvals.json اجرا نمی‌شود.
   قاعده‌ها فقط از برچسب v1 و متن همان پیام استفاده می‌کنند؛ هیچ خروجی موتوری دیده نمی‌شود. */
const TXN_WORD = /(تراکنش|ردیف)/;
const EXP_W = /(خرج|هزینه|مخارج|خرید|پرداخت|برداشت)/, INC_W = /(درآمد|درامد|دخل|دریافتی|واریز|حقوق گرفتم)/;

function convert(e, ctx) {
  const rules = [], out = {}, amb = [];
  const R = (id, note) => rules.push(note ? id + ' — ' + note : id);
  const q = ctx.q || '';
  if (!e) return { v2: null, rules: ['R0 نوبت زمینه (بی برچسب)'], status: 'certain' };
  if (e.act === 'chat') { out.route = 'chat_meta'; R('R1 گپ ← route=chat_meta'); return done(); }
  if (e.act === 'meta') { out.route = e.meta === 'help' ? 'help' : 'chat_meta'; if (e.meta && e.meta !== 'help') out.meta = e.meta; R('R2 متا ← route=' + out.route + (out.meta ? '، meta=' + out.meta : '')); return done(); }
  if (e.act === 'refuse') { out.route = 'refuse'; R('R3 رد ← route=refuse'); return done(); }
  if (e.act === 'ask') { out.route = 'clarify'; if (e.why) out.reason = e.why; R('R4 پرسش ← route=clarify' + (e.why ? '، دلیل ' + e.why : '')); return done(); }
  out.route = 'execute'; R('R5 مالی ← route=execute');
  out.measure = { group_by: [] };
  const o = e.output;
  if (o === 'number') { out.measure.op = e.measure || 'sum'; R('R6 عدد ← op=' + out.measure.op); }
  else if (o === 'list') { out.measure.op = 'rows'; R('R7 فهرست ← op=rows'); }
  else if (o === 'row') { out.measure.op = 'rows'; out.measure.idx = e.idx; out.of = convert(Object.assign({ act: 'query' }, e.of), { q: '' }).v2; R('R8 ترتیبی ← op=rows، idx=' + e.idx + '، of=ترجمهٔ فهرست مرجع'); }
  else if (o === 'ranking') { out.measure.op = 'breakdown'; out.measure.group_by = ['category']; R('R9 رتبه‌بندی ← op=breakdown، group_by=[category]'); }
  else if (o === 'chart') {
    out.measure.op = 'breakdown'; out.measure.group_by = [e.group_by || 'category']; out.presentation = 'chart';
    R('R10 نمودار ← op=breakdown، group_by=[' + (e.group_by || 'category') + ']، presentation=chart (تصمیم E1-۱)');
    if (ctx.dep && !/^(chart|ranking)$/.test(ctx.prevOutput || '')) amb.push({ reason: 'نمودارِ وابسته پس از پاسخِ «' + (ctx.prevOutput || 'نامشخص: نوبت زمینهٔ بی برچسب') + '»: v1 آن را تفکیک دسته‌ای گرفته، ولی اصل E1 (جدایی سنجه از نمایش) یعنی سنجهٔ پاسخ قبلی بماند', candidates: [{ op: 'breakdown', group_by: ['category'], presentation: 'chart', note: 'همان v1' }, { op: ctx.prevMeasure || ctx.prevOutput, presentation: 'chart', note: 'سنجهٔ قبلی + نمایش نمودار' }] });
    if (!ctx.dep && (e.ents || []).some((x) => x.type === 'row_term')) amb.push({ reason: 'نمودارِ یک نام ردیف («' + e.ents.filter((x) => x.type === 'row_term').map((x) => x.v).join('، ') + '»): تفکیک دسته‌ای یک نام ردیف معمولاً یک دسته است', candidates: [{ op: 'breakdown', group_by: ['category'], presentation: 'chart', note: 'همان v1 و تصمیم E1-۱' }, { op: 'breakdown', group_by: ['day'], presentation: 'chart', note: 'روند روزانهٔ همان ردیف' }] });
  }
  else if (o === 'compare') { out.measure.op = 'sum'; out.measure.compare = { axis: 'time', items: e.time.replace(/^cmp:/, '').split('|') }; R('R11 مقایسه ← op=sum، compare.axis=time'); if (e.group_by === 'tab') { out.measure.group_by = ['txn_type']; R('R11b تفکیک نوع ← group_by=[txn_type]'); } }
  else if (o === 'debt') { out.measure.op = 'debt'; R('R12 قرض ← op=debt'); }
  else if (o === 'balance') { out.measure.op = 'balance'; R('R13 مانده ← op=balance'); }
  else if (o === 'projects') { out.measure.op = 'entity_list'; R('R14 فهرست تنخواه‌ها ← op=entity_list'); }
  else if (o === 'advice' || o === 'budget') { out.measure.op = o; R('R15 ' + o); }
  if (e.limit) { out.measure.limit = e.limit; R('R16 limit'); }
  if (e.sort && e.sort !== 'dateDesc') { out.measure.sort = e.sort; R('R16 sort'); }
  if (e.presentation) { out.presentation = e.presentation; R('R17 presentation (برچسب اصلی)'); }
  /* نوع تراکنش (۴ حالت) */
  if (/^(debt|balance|entity_list|advice|budget)$/.test(out.measure.op)) { R('R18 نوع تراکنش برای این سنجه سنجیده نمی‌شود'); }
  else if (e.tab === 'expense' || e.tab === 'income') { out.txn_type = e.tab; R('R19 نوع = ' + e.tab + ' (برچسب اصلی)'); }
  else if (e.group_by === 'tab') { out.txn_type = 'both'; R('R20 «درآمد و هزینه» ← both'); }
  else if (e.tab == null && TXN_WORD.test(q)) { out.txn_type = 'both'; R('R21 tab=null و «تراکنش» در جمله ← both (صریح)'); }
  else if (e.tab == null && EXP_W.test(q) && INC_W.test(q)) { out.txn_type = 'both'; R('R22 tab=null و هر دو واژهٔ نوع ← both'); }
  else if (e.tab == null && ctx.dep) { out.txn_type = 'unspecified_or_context'; R('R23 tab=null در نوبت وابسته ← از زمینه (سنجیده نمی‌شود)'); }
  else if (e.tab == null) { out.txn_type = 'unspecified'; R('R24 tab=null و نه «تراکنش» نه واژهٔ نوع ← unspecified'); }
  if (o === 'ranking' || (o === 'chart' && e.tab === 'expense' && !EXP_W.test(q) && !ctx.dep)) { if (!EXP_W.test(q) && !INC_W.test(q)) { amb.push({ reason: 'v1 نوع «هزینه» را برای نمودار/رتبه‌بندی پیش‌فرض گرفته، ولی جمله واژهٔ نوع ندارد', candidates: [{ txn_type: 'expense', note: 'پیش‌فرض نمودار/رتبه (همان v1)' }, { txn_type: 'unspecified', note: 'قاعدهٔ «نامعلوم صریح»' }] }); } }
  /* موضوع و دامنه */
  const by = {}; (e.ents || []).forEach((x) => { (by[x.type] = by[x.type] || []).push(x.v); });
  out.subject = Object.keys(by).map((t) => ({ type: t, scope: by[t].length > 1 ? 'many' : 'one', values: by[t] }));
  if (out.subject.length) R('R25 موجودیت‌ها ← scope one/many');
  if (e.entsAlt) { out.subjectAlt = e.entsAlt.map((alt) => { const b = {}; alt.forEach((x) => { (b[x.type] = b[x.type] || []).push(x.v); }); return Object.keys(b).map((t) => ({ type: t, scope: b[t].length > 1 ? 'many' : 'one', values: b[t] })); }); R('R25b برداشت جایگزین موجودیت (برچسب اصلی)'); }
  if (out.measure.op === 'debt' && !by.person) { out.subject.push({ type: 'person', scope: 'all', values: [] }); R('R26 قرض بی نام ← person/all'); }
  if (out.measure.op === 'entity_list') { out.subject.push({ type: 'project', scope: 'all', values: [] }); R('R27 فهرست تنخواه‌ها ← project/all'); }
  if (out.measure.op === 'balance' && !by.project) { out.subject.push({ type: 'project', scope: 'all', values: [] }); R('R28 مانده بی نام ← project/all'); }
  if (Object.keys(e.amount || {}).length) { out.amount = e.amount; R('R29 مبلغ'); }
  if (e.time && o !== 'compare') { out.time = e.time; R('R30 زمان (همان spec؛ سیاست بی تغییر)'); }
  if (e.context_empty != null) { out.context_empty = e.context_empty; R('R31 context_empty'); }
  return done();
  function done() { return amb.length ? { v2: out, rules, status: 'ambiguous', ambiguity: amb } : { v2: out, rules, status: 'certain' }; }
}

/* همهٔ مجموعه‌ها (held-out جدا: متنش پنهان است و ترجمه‌اش فقط آماری گزارش می‌شود) */
function translateSet(name, cases, opts) {
  const out = [];
  cases.forEach((c) => {
    let prevOutput = null, prevMeasure = null;
    c.turns.forEach((t, i) => {
      const r = convert(t.e, { q: t.q, dep: !!t.dep || (i > 0 && c.fam === 'multiturn'), prevOutput, prevMeasure });
      out.push(Object.assign({ source: { set: name, case: c.id, turn: i, fam: c.fam, kind: c.kind || null }, q: (opts && opts.hidden) ? null : t.q, v1: (opts && opts.hidden) ? null : (t.e || null) }, r));
      if (t.e && t.e.act === 'query') { prevOutput = t.e.output; prevMeasure = t.e.measure || null; }
    });
  });
  return out;
}
module.exports = { convert, translateSet };
