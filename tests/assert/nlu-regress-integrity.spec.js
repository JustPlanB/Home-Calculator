// مرحلهٔ A بازطراحی دستیار: درستیِ خودِ زیرساخت سنجش (بی مرورگر، بی تغییر در نرم‌افزار).
// مجموعه‌ها خوش‌ساخت‌اند، مرجع مستقل روی لنگرهای دست‌حساب درست است، دادهٔ ساختگی قطعی است و held-out قفل مانده.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const D = path.join(__dirname, '..', 'nlu-regress');
const FX = require(path.join(D, 'lib', 'fixture.js')), OR = require(path.join(D, 'lib', 'oracle.js')), DSL = require(path.join(D, 'lib', 'dsl.js'));
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }

console.log('• دادهٔ ساختگی fx-R1');
const h = crypto.createHash('sha256').update(JSON.stringify(FX.ROWS)).digest('hex').slice(0, 16);
ok(FX.ROWS.length === 312 && new Set(FX.ROWS.map((r) => r.id)).size === FX.ROWS.length, 'قطعی و شناسه‌ها یکتا (' + FX.ROWS.length + ' ردیف، اثر ' + h + ')');
ok(FX.OPEN.m === 8 && FX.TODAY.m === 9, 'ماه باز (آبان) با ماه تقویم (آذر) فرق دارد، مثل گفتگوی واقعی');

console.log('• مرجع مستقل روی لنگرهای دست‌حساب');
const v = (q) => (OR.evaluate(q) || {}).value;
ok(v(DSL.sum('expense', DSL.M(7), [DSL.term('پیتزا')])) === 1003200 + 1132000 + 3064000, 'پیتزای خرج مهر = ۵,۱۹۹,۲۰۰');
ok(v(DSL.sum(null, DSL.M(7), [DSL.term('پیتزا')])) === 5199200 + 1800000, 'پیتزای مهر بی قید نوع = هزینه + درآمد هم‌نام (برچسب نوع واقعاً اثر دارد)');
ok(v(DSL.sum('income', DSL.M(8), [DSL.term('اجاره')])) === 18000000 && v(DSL.sum('expense', DSL.M(8), [DSL.term('اجاره')])) === 25000000, 'اجارهٔ آبان: درآمد و هزینهٔ هم‌نام جدا');
ok(v(DSL.sum('expense', DSL.M(8), [DSL.term('بنزین')])) === 49730 + 120000 + 228000 + 306000, 'بنزین آبان = ۷۰۳,۷۳۰');
ok(v(DSL.sum('expense', DSL.M(8), [DSL.term('پیتزا')])) === 0, 'پیتزای خرج آبان = ۰ (نتیجهٔ صفر واقعی)');
ok(v(DSL.debt('بابا')) === 315650000, 'قرض بابا = ۳۱۵,۶۵۰,۰۰۰');
const bal = OR.evaluate(DSL.balance('ققنوس'));
ok(bal.income === 30000000 && bal.expense > 0 && bal.value === bal.income - bal.expense, 'ماندهٔ تنخواهٔ ققنوس = درآمد − هزینه');
ok(v(DSL.max('expense', DSL.M(9))) === 168000000, 'بزرگ‌ترین خرج آذر = ۱۶۸,۰۰۰,۰۰۰');
const lim = OR.evaluate(DSL.list('expense', DSL.M(8), [], { sort: 'amountDesc', limit: 3 }));
ok(lim.ids.length === 3 && lim.ids.map((id) => FX.ROWS.find((r) => r.id === id).amount).every((a, i, A) => !i || A[i - 1] >= a), '«۳ تا گرون‌ترین» = سه ردیف به ترتیب نزولی');
ok(OR.evaluate(DSL.sum('expense', DSL.D(8, 15, 8, 17))).ids.every((id) => { const r = FX.ROWS.find((x) => x.id === id); return r.m === 8 && r.d >= 15 && r.d <= 17; }), 'بازهٔ ۱۵ تا ۱۷ آبان فقط همان روزها');
ok(!FX.ROWS.some((r) => r.transfer && OR.evaluate(DSL.sum('expense', DSL.M(8))).ids.indexOf(r.id) >= 0), 'جیب‌به‌جیب در جمع شمرده نمی‌شود');

const ba = OR.evaluate({ act: 'query', output: 'balance', time: 'stock', ents: [] });
ok(ba.kind === 'balance_all' && ba.projects.length === FX.PROJECTS.length && ba.projects.every((p) => p.value === OR.evaluate(DSL.balance(p.project)).value), 'ماندهٔ همهٔ تنخواه‌ها = ماندهٔ تک‌تک تنخواه‌ها');
const cb = OR.evaluate({ act: 'query', output: 'compare', tab: null, group_by: 'tab', time: 'cmp:1405/7|1405/8', ents: [] });
ok(cb.a.expense === v(DSL.sum('expense', DSL.M(7))) && cb.b.income === v(DSL.sum('income', DSL.M(8))), 'مقایسهٔ درآمد و هزینه جدا = جمع هر نوع در هر ماه');
console.log('• استقلال مرجع و سیاست‌ها');
ok(!/hkAsst|HK_ASST|HKCategorizer|page\.evaluate|index\.html/.test(fs.readFileSync(path.join(D, 'lib', 'oracle.js'), 'utf8') + fs.readFileSync(path.join(D, 'lib', 'fixture.js'), 'utf8')), 'مرجع و داده هیچ کدی از نرم‌افزار را صدا نمی‌زنند');
ok(JSON.stringify(OR.resolveTime('open')) === JSON.stringify({ kind: 'month', y: 1405, m: 8 }), 'پیش‌فرض و «این ماه» = ماه باز (آبان)، نه آذرِ تقویم');
ok(OR.evaluate(DSL.sum('expense', DSL.D(6, 1, 8, 30))).ids.every((id) => { const r = FX.ROWS.find((x) => x.id === id); return r.y === 1405 && r.m >= 6 && r.m <= 8; }), '«سه ماه اخیر» = شهریور تا آبان (منتهی به ماه باز)');
ok(OR.evaluate(DSL.list(null, 'open', [], { sort: 'amountDesc', limit: 5 })).ids.some((id) => FX.ROWS.find((x) => x.id === id).tab === 'income'), '«تراکنش» بی نام نوع = درآمد و هزینه هر دو');
ok(OR.evaluate(DSL.debt(null)).value === FX.LEDGER.reduce((t, l) => t + l.amount, 0) && OR.evaluate(DSL.balance('ققنوس')).count > 3, 'قرض و ماندهٔ تنخواه انباشته (همهٔ زمان‌ها)');
ok(!JSON.stringify([require(path.join(D, 'cases', 'real-35.js')), require(path.join(D, 'cases', 'families.js')), require(path.join(D, 'cases', 'multiturn.js')), require(path.join(D, 'cases', 'multiturn-c.js'))]).includes('"tab":"*"'), 'هیچ برچسب شلِ «*» برای نوع تراکنش نمانده');
console.log('• مجموعه‌های آزمون');
const sets = { real: require(path.join(D, 'cases', 'real-35.js')), families: require(path.join(D, 'cases', 'families.js')), multiturn: require(path.join(D, 'cases', 'multiturn.js')) };
const man = JSON.parse(fs.readFileSync(path.join(D, 'heldout', 'MANIFEST.json'), 'utf8')), raw = fs.readFileSync(path.join(D, 'heldout', 'heldout.b64'), 'utf8').trim();
ok(crypto.createHash('sha256').update(raw).digest('hex') === man.sha256, 'held-out دست‌نخورده (sha256 با MANIFEST می‌خواند)');
sets.heldout = JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
ok(sets.heldout.length === man.cases, 'held-out: ' + man.cases + ' مورد');
ok(sets.real.length === 1 && sets.real[0].turns.length === 35 && sets.real[0].turns.every((t) => t.e), 'گفتگوی واقعی: ۳۵ نوبت، همه با Request مورد انتظار');
const ACT = /^(query|chat|meta|refuse|ask|howto)$/;
Object.keys(sets).forEach((k) => {
  const ids = new Set(), bad = [];
  sets[k].forEach((c) => {
    if (ids.has(c.id)) bad.push('تکراری:' + c.id); ids.add(c.id);
    c.turns.forEach((t) => { if (!t.q) bad.push(c.id + ':بی‌متن'); if (!t.e) return; if (!ACT.test(t.e.act)) bad.push(c.id + ':act'); try { OR.evaluate(t.e); if (t.e.time) OR.resolveTime(t.e.time); } catch (e) { bad.push(c.id + ':' + e.message); } });
    if (!c.turns.some((t) => t.e)) bad.push(c.id + ':بی نوبت امتیازدار');
  });
  ok(!bad.length, k + ': ' + sets[k].length + ' مورد خوش‌ساخت' + (bad.length ? ' — ' + bad.slice(0, 5).join('، ') : ''));
});
const seen = new Set(); sets.families.concat(sets.multiturn, sets.real).forEach((c) => c.turns.forEach((t) => seen.add(t.q)));
const leaked = sets.heldout.filter((c) => c.turns.some((t) => t.e && seen.has(t.q))).length;
ok(leaked === 0, 'هیچ جملهٔ امتیازدار held-out در مجموعه‌های دیده‌شده تکرار نشده');
ok(fs.existsSync(path.join(D, 'baseline', 'v1.4.51.json')), 'خط مبنای ۱.۴.۵۱ ثبت شده');
console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
