// ۴.۲: تست مستقل scorer نسخهٔ ۱٫۱ (lib/score-v11.js). بی مرورگر و بی هیچ کد دستیار؛ «خروجی دستیار» اینجا ساختگی است و oracle از lib/oracle.js (مستقل از دستیار) می‌آید.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const L = path.join(__dirname, '..', 'nlu-regress', 'lib'), V1 = require(path.join(L, 'score.js')), V11 = require(path.join(L, 'score-v11.js')), OR = require(path.join(L, 'oracle.js'));
let passed = 0, failed = 0, cur = '';
function ok(c, msg, extra) { if (c) passed++; else failed++; console.log('  ' + (c ? '✓' : '✗') + ' [' + cur + '] ' + msg + (c || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 300))); }
const fm = V1.fmt;
// ۰) scorer نسخهٔ ۱ دست‌نخورده می‌ماند (هش ثبت‌شدهٔ 4.2)
cur = 'FREEZE';
const h = crypto.createHash('sha256').update(fs.readFileSync(path.join(L, 'score.js'))).digest('hex');
ok(h === 'e2836629b395649be5c1bbdf' + h.slice(24) && h.startsWith('e2836629b395649be5c1bbdf'), 'score.js (نسخهٔ ۱، مرجع baselineها) تغییر نکرده', h.slice(0, 24));
// ۱) compare_by_tab
const eCmp = { act: 'query', ents: [], output: 'compare', tab: null, group_by: 'tab', time: 'cmp:1405/7|1405/8' }, O1 = OR.evaluate(eCmp);
const cmpSnap = (a, b, text, extra) => Object.assign({ q: 'x', kind: 'result', tool: 'reports.compare', args: { a: { year: 1405, month: 7 }, b: { year: 1405, month: 8 } }, decision: '', text, data: { a, b } }, extra || {});
const sd = (o) => ({ incomeSum: o.income, expenseSum: o.expense });
const goodText = 'مقایسه: ' + [O1.a.income, O1.b.income, O1.a.expense, O1.b.expense].map((v) => fm(v) + ' تومان').join(' و ');
cur = 'CMP';
let r = V11.scoreTurn({ e: eCmp }, cmpSnap(sd(O1.a), sd(O1.b), goodText));
ok(O1.kind === 'compare_by_tab' && r.dims.result === true && r.dims.text === true && r.pass, 'مقایسهٔ هر دو نوع، اعداد درست ← result و text و pass', [r.dims, r.why]);
ok(V1.scoreTurn({ e: eCmp }, cmpSnap(sd(O1.a), sd(O1.b), goodText)).dims.result === false, 'همان خروجی در نسخهٔ ۱ همیشه result=false بود (دلیل اصلاح)');
r = V11.scoreTurn({ e: eCmp }, cmpSnap(sd(O1.b), sd(O1.a), goodText));
ok(r.dims.result === true, 'ترتیب a و b عوض شود، همچنان درست', r.dims);
r = V11.scoreTurn({ e: eCmp }, cmpSnap(sd({ income: O1.a.income + 1, expense: O1.a.expense }), sd(O1.b), goodText));
ok(r.dims.result === false && !r.pass, 'یک عدد غلط (+۱ تومان) ← result نادرست', r.dims);
r = V11.scoreTurn({ e: eCmp }, cmpSnap({ expenseSum: O1.a.expense }, { expenseSum: O1.b.expense }, 'خرج: ' + fm(O1.a.expense) + ' و ' + fm(O1.b.expense), { args: { a: { year: 1405, month: 7 }, b: { year: 1405, month: 8 }, tab: 'expense' } }));
ok(r.dims.result === false && r.dims.request === false && !r.pass, 'مقایسهٔ فقط‌هزینه (نیمی از پرسش) نادرست است، هم در آرگومان و هم در عدد', [r.dims, r.why]);
r = V11.scoreTurn({ e: eCmp }, cmpSnap(sd(O1.a), sd(O1.b), 'مقایسهٔ مهر و آبان: ' + fm(O1.a.expense) + ' و ' + fm(O1.b.expense)));
ok(r.dims.result === true && r.dims.text === false && !r.pass && r.args_ok && !r.answer_ok, 'داده درست ولی متن بی عددهای درآمد ← text نادرست؛ args_ok درست و answer_ok نادرست', [r.dims, r.args_ok, r.answer_ok]);
// ۲) balance_all
const eBal = { act: 'query', ents: [], output: 'balance', time: 'stock' }, O2 = OR.evaluate(eBal);
const pfOf = (O) => O.projects.map((p) => ({ name: p.project, incomeSum: p.income, expenseSum: p.expense }));
const balText = O2.projects.map((p) => '• ' + p.project + ': ' + fm(p.value)).join('\n') + '\nجمع: ' + fm(O2.value);
const balSnap = (pf, text, tool) => ({ q: 'x', kind: 'result', tool: tool || 'projects.list', args: {}, decision: '', text, data: { projects: pf.map((x) => x.name), projectsFull: pf } });
cur = 'BAL';
r = V11.scoreTurn({ e: eBal }, balSnap(pfOf(O2), balText));
ok(O2.kind === 'balance_all' && r.dims.result === true && r.dims.request === true && r.pass && r.limits.indexOf('no_all_projects_balance_tool') >= 0, 'مانده همهٔ تنخواه‌ها از projects.list: داده و متن درست ← pass با ثبت limitation نبود ابزار اختصاصی', [r.dims, r.why, r.limits]);
r = V11.scoreTurn({ e: eBal }, balSnap(pfOf(O2), O2.projects.map((p) => '• ' + p.project + ': ' + p.income + ' و ' + p.expense).join('\n')));
ok(!r.pass && r.dims.text === false && r.why.indexOf('output:projects≠balance') >= 0, 'فهرست ساده (بی مانده در متن) «مانده» حساب نمی‌شود؛ نگاشت ابزار بخشیده نمی‌شود', [r.dims, r.why]);
const bad = pfOf(O2); bad[0] = Object.assign({}, bad[0], { expenseSum: bad[0].expenseSum + 5 });
r = V11.scoreTurn({ e: eBal }, balSnap(bad, balText));
ok(r.dims.result === false && !r.pass, 'عدد یک تنخواه غلط ← نادرست', r.dims);
r = V11.scoreTurn({ e: eBal }, balSnap(pfOf(O2).slice(0, 1), balText));
ok(r.dims.result === false, 'یک تنخواه کم ← نادرست', r.dims);
r = V11.scoreTurn({ e: eBal }, { q: 'x', kind: 'result', tool: 'projects.summary', args: { project: O2.projects[0].project }, decision: '', text: balText, data: { projects: null, projectsFull: null, incomeSum: O2.projects[0].income, expenseSum: O2.projects[0].expense } });
ok(r.dims.result === false && !r.pass, 'ماندهٔ فقط یک تنخواه به‌جای همه ← نادرست', r.dims);
r = V11.scoreTurn({ e: eBal }, { q: 'x', kind: 'text', tool: '', args: null, decision: 'ask', text: 'منظورت چیه؟', data: {} });
ok(!r.pass, 'پاسخ پرسشی به جای عدد ← نادرست', r.dims);
// ۳) نمودار
const eChart = Object.assign({}, eCmp, { presentation: 'chart' });
cur = 'PRES';
const note = 'نمودار مقایسهٔ دو ماه هنوز ندارم؛ همین مقایسه را به‌صورت عدد می‌گذارم:\n' + goodText;
r = V11.scoreTurn({ e: eChart, capability: ['presentation'] }, cmpSnap(sd(O1.a), sd(O1.b), note));
ok(r.dims.presentation === true && r.pass && r.limits.join().indexOf('no_chart_tool_for_compare') >= 0, 'نبود ابزار نمودار مقایسه + اعلام صریح + برچسب capability ← پذیرفته و limitation ثبت می‌شود', [r.dims, r.limits]);
r = V11.scoreTurn({ e: eChart, capability: ['presentation'] }, cmpSnap(sd(O1.a), sd(O1.b), goodText));
ok(r.dims.presentation === false && !r.pass && r.why.indexOf('presentation:chart_ignored') >= 0, 'همان مقایسه ولی بی‌صدا (بی ذکر نبود نمودار) ← نادرست', [r.dims, r.why]);
r = V11.scoreTurn({ e: eChart }, cmpSnap(sd(O1.a), sd(O1.b), note));
ok(r.dims.presentation === false && !r.pass, 'اعلام محدودیت بی برچسب capability پذیرفته نمی‌شود (محدودیت را برچسب‌گذار تعیین می‌کند، نه پاسخ)', r.dims);
r = V11.scoreTurn({ e: eChart, capability: ['presentation'] }, cmpSnap(sd(O1.a), sd(O1.b), note.replace(O1.a.income.toLocaleString('en-US'), '')) );
ok(typeof r.pass === 'boolean', 'ساختار خروجی کامل است');
const eChart2 = { act: 'query', ents: [], output: 'chart', tab: 'expense', time: 'm:1405/8', presentation: 'chart' };
r = V11.scoreTurn({ e: eChart2 }, { q: 'x', kind: 'result', tool: 'insights.chart', args: { tab: 'expense', by: 'cat', year: 1405, month: 8 }, decision: '', text: 'اینم نمودار', data: { total: (OR.evaluate(eChart2) || {}).total, items: [], cats: [] } });
ok(r.dims.presentation === true, 'ابزار نمودار واقعی ← presentation درست', r.dims);
// ۴) سازگاری با نسخهٔ ۱ روی نوبت‌های بی ارتباط
cur = 'PARITY';
const eNum = { act: 'query', ents: [], output: 'number', measure: 'sum', tab: 'expense', time: 'm:1405/8' }, ON = OR.evaluate(eNum);
const numSnap = (sum, text, tab) => ({ q: 'x', kind: 'result', tool: 'transactions.aggregate', explain: '', args: { tab: tab || 'expense', year: 1405, month: 8 }, decision: '', text, data: { sum, count: 3 } });
[numSnap(ON.value, fm(ON.value)), numSnap(ON.value + 1, fm(ON.value + 1)), numSnap(ON.value, 'بدون عدد'), numSnap(ON.value, fm(ON.value), 'income')].forEach((sn, i) => {
  const a = V1.scoreTurn({ e: eNum }, sn), b = V11.scoreTurn({ e: eNum }, sn);
  ok(a.pass === b.pass && JSON.stringify(a.why) === JSON.stringify(b.why) && ['request', 'time', 'result', 'ids', 'text', 'tool'].every((k) => a.dims[k] === b.dims[k]) && b.dims.presentation === null, 'نوبت عددی ' + (i + 1) + ': v1.1 = v1 (pass=' + a.pass + ')', [a.dims, b.dims]);
});
const eChat = { act: 'chat' };
['سلام', ''].forEach((t, i) => { const sn = { q: 'x', kind: 'text', tool: '', args: null, decision: 'chat', text: t, data: {} }; ok(V1.scoreTurn({ e: eChat }, sn).pass === V11.scoreTurn({ e: eChat }, sn).pass, 'گپ ' + (i + 1) + ': v1.1 = v1'); });
// ۵) تفکیک ابزار/آرگومان از عدد/متن
cur = 'SPLIT';
r = V11.scoreTurn({ e: eNum }, numSnap(ON.value + 7, fm(ON.value + 7)));
ok(r.args_ok === true && r.answer_ok === false && !r.pass, 'آرگومان درست، عدد غلط ← args_ok درست، answer_ok نادرست', [r.args_ok, r.answer_ok]);
r = V11.scoreTurn({ e: eNum }, numSnap(ON.value, fm(ON.value), 'income'));
ok(r.args_ok === false && !r.pass, 'آرگومان غلط (نوع) ← args_ok نادرست', [r.args_ok, r.why]);
console.log('\nnlu-scorer-v11: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
