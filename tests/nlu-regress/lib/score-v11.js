'use strict';
/* Scorer نسخهٔ ۱٫۱ (مأموریت ۴.۲). score.js (نسخهٔ ۱) دست‌نخورده و مرجع baselineهاست؛ این فایل آن را صدا می‌زند و فقط این چهار رفتار را اضافه یا درست می‌کند
   (برای هر نوبت و هر موتور یکسان؛ هیچ oracle یا برچسبی عوض نمی‌شود):
   ۱) result برای oracle نوع compare_by_tab (v1 آن را نمی‌شناخت و همیشه false می‌داد): هر دو جمع درآمد و هزینهٔ هر دو بازه از دادهٔ ابزار (ترتیب a/b مهم نیست)؛
      بُعد text هم باید هر چهار عدد را در متن ببیند.
   ۲) result برای oracle نوع balance_all: درآمد و هزینهٔ هر تنخواه از دادهٔ ابزار (projectsFull) = oracle، و در متن مانده هر تنخواه و جمع مانده آمده باشد.
      خروجی ابزارِ «فهرست تنخواه‌ها» فقط وقتی «ماندهٔ همه» حساب می‌شود که همین هر دو شرط برقرار باشد؛ فهرست ساده (بی مانده در متن) همچنان نادرست است.
   ۳) presentation (نمودار): insights.chart ← درست. اگر ابزار نمودارِ آن خروجی (مثلاً مقایسه) وجود ندارد، فقط وقتی «محدودیت قابلیت» پذیرفته می‌شود که
      برچسب نوبت capability:['presentation'] داشته باشد و متن پاسخ نبود نمودار را صریحاً بگوید؛ بی‌صدا نادیده‌گرفتن درخواست نمودار نادرست است.
   ۴) تفکیک: args_ok = request و time (ابزار و آرگومان‌ها) در برابر answer_ok = result، ids، text، tool، presentation (عدد و متن).
   هر چیز دیگر همان v1 است (v1.pass و v1.dims در خروجی هر نوبت می‌آید). */
const V1 = require('./score.js'), OR = require('./oracle.js');
const { fmt } = V1;
const hasFig = (text, v) => v != null && String(text).indexOf(fmt(Math.abs(v))) >= 0;
const LIMIT_TXT = /نمودار[^\n]{0,60}(ندارم|ندارد|نمی‌تونم|نمی‌توانم|پشتیبانی نمی|ممکن نیست)/;
function scoreTurn(turn, s) {
  const r = V1.scoreTurn(turn, s), e = turn.e, O = OR.evaluate(e), d = (s && s.data) || {}, text = String((s && s.text) || '');
  r.v1 = { pass: r.pass, dims: Object.assign({}, r.dims), why: r.why.slice() };
  const limits = [];
  if (O && r.actual && r.actual.act === 'query') {
    if (O.kind === 'compare_by_tab') {
      const side = (x) => x && x.incomeSum != null && x.expenseSum != null ? { income: x.incomeSum, expense: x.expenseSum } : null, a = side(d.a), b = side(d.b);
      const eq = (x, y) => !!x && !!y && x.income === y.income && x.expense === y.expense;
      r.dims.result = s.tool === 'reports.compare' && !!a && !!b && ((eq(a, O.a) && eq(b, O.b)) || (eq(a, O.b) && eq(b, O.a)));
      const figs = [O.a.income, O.a.expense, O.b.income, O.b.expense], miss = figs.filter((v) => !hasFig(text, v));
      if (miss.length) { r.dims.text = false; r.why.push('compare_by_tab_figures_missing:' + miss.length); }
    }
    if (O.kind === 'balance_all') {
      const pf = Array.isArray(d.projectsFull) ? d.projectsFull : null;
      let dataOk = false;
      if (pf && s.tool === 'projects.list' && pf.length === O.projects.length) dataOk = O.projects.every((p) => pf.some((x) => x.name === p.project && x.incomeSum === p.income && x.expenseSum === p.expense));
      const textOk = dataOk && O.projects.every((p) => hasFig(text, p.value)) && hasFig(text, O.value);
      r.dims.result = dataOk;
      if (dataOk && !textOk) { r.dims.text = false; r.why.push('balance_all_figures_missing'); }
      if (dataOk && textOk) {
        const k = r.why.indexOf('output:projects≠balance');
        if (k >= 0) { r.why.splice(k, 1); r.dims.request = !r.why.some((w) => /^(act|output|measure|tab|ents|amount|limit|sort):/.test(w)); limits.push('no_all_projects_balance_tool'); }
      }
    }
  }
  /* نمودار */
  let pres = null;
  if (e.presentation === 'chart' && r.actual && r.actual.act === 'query') {
    if (s.tool === 'insights.chart') pres = true;
    else if (LIMIT_TXT.test(text) && Array.isArray(turn.capability) && turn.capability.indexOf('presentation') >= 0) { pres = true; limits.push('no_chart_tool_for_' + (r.actual.output || 'output')); }
    else pres = false;
    if (pres === false) r.why.push('presentation:chart_ignored');
  }
  r.dims.presentation = pres;
  r.pass = Object.keys(r.dims).every((k) => r.dims[k] !== false);
  /* تفکیک ابزار/آرگومان از عدد/متن */
  const ok = (ks) => ks.every((k) => r.dims[k] !== false);
  r.args_ok = ok(['request', 'time']); r.answer_ok = ok(['result', 'ids', 'text', 'tool', 'presentation']); r.limits = limits;
  return r;
}
module.exports = Object.assign({}, V1, { scoreTurn, SCORER: '1.1' });
