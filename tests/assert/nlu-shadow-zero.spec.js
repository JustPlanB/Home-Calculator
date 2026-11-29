// مرحلهٔ C (سایه): رفتار L4 با نتیجهٔ صفر، مستقل از مرورگر و از داده‌های آزمون رگرسیون.
// world کوچک دست‌نوشته؛ «نتیجه» به‌صورت صریح (empty: true/false) به وضعیت داده می‌شود.
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = path.join(__dirname, '..', '..', 'src', 'js');
const box = { console }; box.window = box; vm.createContext(box);
['18p-nlu-core.js', '18q-nlu-context.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(D, f), 'utf8'), box, { filename: f }));
const N = box.HKNLU, X = N.Context;
const world = { open: { y: 1405, m: 8 }, today: { y: 1405, m: 9, d: 7 }, projects: [], persons: ['بابا'], accounts: [], descriptions: ['نان', 'اسنپ', 'سیگار برگ', 'اجاره'], descriptionsByTab: { expense: ['نان', 'اسنپ', 'سیگار برگ', 'اجاره'], income: ['اجاره'] }, categoryLabels: {}, customCategories: [] };
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
const run = (turns) => { const S = X.newState(); return turns.map(([q, empty]) => { const t = X.turn(q, world, S); X.commit(S, t, { empty: !!empty }); return t; }); };
const terms = (t) => (t.request.ents || []).filter((e) => e.type === 'row_term').map((e) => e.v);

console.log('• ذخیره در وضعیت');
let S = X.newState(), t = X.turn('خرج اسنپ مهر چقدر شد؟', world, S); X.commit(S, t, { empty: true });
ok(S.last && S.last.empty === true, 'نتیجهٔ صفرِ پرسش اجراشده با empty=true ذخیره می‌شود');
t = X.turn('۵۰۰ خرج آبان', world, S); X.commit(S, t, { empty: false });
ok(S.last.req.text === 'خرج اسنپ مهر چقدر شد؟' && S.pending, 'پرسش روشن‌کننده زمینه نمی‌شود (وضعیت قبلی می‌ماند)');
t = X.turn('سلام', world, S); X.commit(S, t, { empty: false });
ok(S.last.req.text === 'خرج اسنپ مهر چقدر شد؟', 'گپ زمینه نمی‌شود');
X.commit(S, X.turn('خرج نان آبان', world, S), { error: 'x' });
ok(S.last.req.text === 'خرج اسنپ مهر چقدر شد؟', 'اجرای خطادار زمینه نمی‌شود');

console.log('• پیام بعد از نتیجهٔ صفر');
let r = run([['خرج اسنپ مهر چقدر شد؟', true], ['بیشترین خرج آبان چقدر بود؟']]);
ok(!terms(r[1]).length && r[1].request.resolution === 'standalone', 'جملهٔ مستقل: هیچ شرطی از پرسش صفر نمی‌آید');
r = run([['خرج اسنپ مهر چقدر شد؟', true], ['آبان چی؟']]);
ok(terms(r[1]).join() === 'اسنپ' && r[1].request.context_empty === true && r[1].request.context_filters_dropped === false, 'ارجاع صریح («آبان چی؟»): شرط کاربر می‌ماند و Request می‌داند پرسش قبلی صفر بود');
ok(/\(empty\)/.test(JSON.stringify(r[1].request.provenance)), 'منشأ فیلدهای ارثی «زمینهٔ صفر» ثبت می‌شود');
r = run([['خرج اسنپ مهر چقدر شد؟', true], ['فقط آبان']]);
const tm = r[1].request.time || {};
ok(terms(r[1]).join() === 'اسنپ' && r[1].request.tab === 'expense' && tm.kind === 'month' && tm.m === 8 && r[1].gate.route === 'execute', '«فقط آبان» پس از صفر (تصمیم کاربر): ادامهٔ صریح؛ شرط‌ها می‌مانند، فقط زمان آبان می‌شود و اجرا می‌شود');
ok(r[1].request.context_empty === true && r[1].request.context_filters_dropped === false, 'صفر بودن پرسش قبلی در سابقه می‌ماند ولی مانع اجرا نیست');
r = run([['خرج اسنپ مهر چقدر شد؟', false], ['فقط آبان']]);
ok(terms(r[1]).join() === 'اسنپ' && !r[1].request.context_empty, 'همان پیام پس از نتیجهٔ معتبر: همان رفتار، بی علامت صفر');
r = run([['خرج اسنپ مهر چقدر شد؟', true], ['آبان هم']]);
ok(!terms(r[1]).length && r[1].request.context_filters_dropped === true, 'نشانهٔ ضعیف («آبان هم») پس از صفر: شرط پرسش صفر منتقل نمی‌شود');

console.log('• تعویض نوع با نام ردیفِ هم‌نام (تصمیم کاربر: پرسیده شود)');
r = run([['درآمد اجاره آبان'], ['خرجش چی؟']]);
ok(r[1].gate.route === 'clarify' && r[1].gate.reason === 'tab_switch_subject' && !/[a-z_]{3,}/.test(r[1].gate.message), '«خرجش چی؟» پس از «درآمد اجاره آبان»: حدس نمی‌زند، می‌پرسد (پیام بی اصطلاح فنی)');
r = run([['درآمد اجاره آبان'], ['خرجش چی؟'], ['همون اجاره']]);
let q3 = r[2].request;
ok(r[2].gate.route === 'execute' && q3.tab === 'expense' && terms(r[2]).join() === 'اجاره' && q3.time.m === 8, 'پاسخ «همون اجاره»: خرجِ اجاره در آبان (فقط فیلد مبهم کامل شد)');
r = run([['درآمد اجاره آبان'], ['خرجش چی؟'], ['کل آبان']]);
q3 = r[2].request;
ok(r[2].gate.route === 'execute' && q3.tab === 'expense' && !terms(r[2]).length && q3.time.m === 8, 'پاسخ «کل آبان»: کل خرج آبان، بی نام ردیف');
r = run([['خرج اسنپ آبان چقدر شد؟'], ['درآمدش چی؟']]);
ok(r[1].gate.route === 'execute' && r[1].request.tab === 'income' && !terms(r[1]).length, 'نام ردیفی که در نوع تازه ردیف ندارد («اسنپ»): فقط یک برداشت معتبر، بی پرسش');
r = run([['۵ تا بزرگترین خرج مهر', true], ['دومی چقدر بود؟']]);
ok(r[1].gate.route === 'clarify' && r[1].gate.reason === 'ordinal_on_empty', 'ارجاع ترتیبی به فهرست خالی: پرسش، نه اجرای ردیف ناموجود');
r = run([['۵ تا بزرگترین خرج مهر', false], ['دومی چقدر بود؟']]);
ok(r[1].gate.route === 'execute' && r[1].request.idx === 2, 'ارجاع ترتیبی به فهرست پُر: اجرا');
ok(!/[a-z_]{3,}/.test(X.MSG.ordinal_on_empty()), 'پیام کاربر بی اصطلاح فنی');
console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
