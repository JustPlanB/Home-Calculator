'use strict';
/* ماتریس چندمرحله‌ای: «نوع پرسش قبلی × نوع پیام بعدی».
   پیام بعدی: مستقل (هیچ ارث)، ارجاع صریح، ناقص («مهر چی؟»)، تعویض نوع (فقط شرط مخصوص نوع پاک)، تعویض خروجی (قاب حفظ)، پس از پرسش روشن‌کننده.
   نوبت‌های آماده‌سازی (e:null) امتیاز ندارند؛ فقط نوبت آخر و نوبت‌های دارای e سنجیده می‌شوند. */
const { term, cat, sum, count, max, list, chart, ranking, debt, chat, meta, ask, M } = require('../lib/dsl.js');
const C = [];
/* نوع‌هایی که نوبت دومشان به پیام قبلی وابسته است (برای سنجش L3)؛ زنجیرهٔ سه‌نوبتی جدا علامت دارد */
const DEPK = ['ref', 'incomplete', 'tab_switch', 'output_switch'];
const seq = (kind, turns, note) => C.push({ id: 'mt-' + kind + '-' + (C.filter((c) => c.kind === kind).length + 1), fam: 'multiturn', kind, note: note || '', turns: turns.map(([q, e, x], i) => Object.assign({ q, e }, x || {}, (x && 'dep' in x) || !e || i === 0 ? {} : { dep: DEPK.indexOf(kind) >= 0 })) });

/* قبلی: جمع با موجودیت و ماه */
const P1 = ['خرج بنزین آبان چقدر شد؟', null];
seq('standalone', [P1, ['خرج مهر چقدر شد؟', sum('expense', M(7))]]);
seq('ref', [P1, ['تعدادش چند تا بود؟', count('expense', M(8), [term('بنزین')])]]);
seq('incomplete', [P1, ['مهر چی؟', sum('expense', M(7), [term('بنزین')])]]);
seq('tab_switch', [['خرج آبان چقدر شد؟', null], ['درآمدش چی؟', sum('income', M(8))]]);
seq('tab_switch', [P1, ['درآمد آبان چی؟', sum('income', M(8))]], 'تعویض نوع: «بنزین» (شرط مخصوص هزینه) نباید بماند');
seq('output_switch', [P1, ['نمودارش رو بکش', chart('expense', M(8), [term('بنزین')])]]);
seq('output_switch', [P1, ['لیستشون', list('expense', M(8), [term('بنزین')])]]);

/* قبلی: فهرست با ترتیب و تعداد */
const P2 = ['۵ تا بزرگترین خرج آبان', null];
seq('standalone', [P2, ['درآمد مهر چقدر بود؟', sum('income', M(7))]]);
seq('ref', [P2, ['جمعشون؟', sum('expense', M(8), [], { sort: 'amountDesc', limit: 5 })]]);
seq('incomplete', [P2, ['مهر چی؟', list('expense', M(7), [], { sort: 'amountDesc', limit: 5 })]]);
seq('standalone', [P2, ['خرج خوراکی مهر چقدره؟', sum('expense', M(7), [cat('food')])]]);

/* قبلی: نمودار */
const P3 = ['نمودار خرج آبان رو بکش', null];
seq('standalone', [P3, ['خرج نان مهر چقدر شد؟', sum('expense', M(7), [term('نان')])]]);
seq('incomplete', [P3, ['مهر چی؟', chart('expense', M(7))]]);
seq('tab_switch', [P3, ['درآمدش رو هم بکش', chart('income', M(8))]]);

/* قبلی: قرض */
const P4 = ['قرض به بابا چقدره؟', null];
seq('standalone', [P4, ['خرج آبان چقدر شد؟', sum('expense', M(8))]]);
seq('standalone', [P4, ['تاریخ و ساعت رو بگو', meta('datetime')]]);
seq('ref', [P4, ['دایی حمید چی؟', debt('دایی حمید')]]);

/* قبلی: گپ */
seq('standalone', [['سلام', null], ['بزرگترین خرج آبان چقدر بود؟', max('expense', M(8))]]);
seq('standalone', [['خوبی؟', null], ['مهر چی؟', ask('missing_context'), { dep: true }]], 'ارجاع بی زمینهٔ داده‌ای: باید پرسیده شود');

/* قبلی: نتیجهٔ صفر */
const P5 = ['پیتزا آبان چقدر خریدم؟', null];
seq('standalone', [P5, ['بیشترین خرج آبان چی بود؟', max('expense', M(8))]]);
seq('incomplete', [P5, ['آذر چطور؟', sum('expense', M(9), [term('پیتزا')])]]);

/* قبلی: پرسش روشن‌کننده */
seq('after_ask', [['۵۰۰ خرج آبان', null], ['بیشترین خرج آبان چقدر بود؟', max('expense', M(8))]], 'پرسش بی‌جواب ماند؛ پیام تازه مستقل است');

/* زنجیرهٔ سه‌نوبتی */
seq('chain3', [['خرج آبان چقدر شد؟', null], ['فقط خوراکی', sum('expense', M(8), [cat('food')]), { dep: true }], ['مهر چی؟', sum('expense', M(7), [cat('food')]), { dep: true }]]);
seq('chain3', [['نمودار درآمد آبان رو بکش', null], ['مخارجش هم بکش', chart('expense', M(8)), { dep: true }], ['بزرگترینش کدوم بود؟', max('expense', M(8)), { dep: true }]]);
seq('chain3', [['۵ تراکنش بزرگ آبان', null], ['بزرگترین درآمد چقدر بود؟', max('income', 'open'), { dep: false }], ['ساعت چنده؟', meta('time'), { dep: false }]]);

module.exports = C;
