'use strict';
/* آزمون‌های هدفمند اصلاح‌های E1 (طراح نوشته؛ رگرسیون داخلی). الف) باریک کردن نوع؛ ب) اولویت فیلدبه‌فیلد v2 بر v1؛ ج) اولویت دلیل پرسش. */
const C = [];
const X = (fam, turns) => C.push({ id: 'e1c-' + fam + '-' + (C.filter((c) => c.fam === fam).length + 1), fam, turns: turns.map(([q, E]) => ({ q, E: E || null })) });
const ex = (op, o) => { o = o || {}; const E = Object.assign({ route: 'execute', measure: Object.assign({ op, group_by: [] }, o.m || {}) }, o); delete E.m; return E; };
const T = (v) => ({ type: 'row_term', scope: 'one', values: [v] });
const clar = (reason) => ({ route: 'clarify', reason });

/* الف) باریک کردن نوع تراکنش */
X('narrow_pos', [['تراکنش‌های پیتزا رو نشون بده', null], ['فقط هزینه‌ها', ex('rows', { txn_type: 'expense', subject: [T('پیتزا')], time: 'open' })]]);
X('narrow_pos', [['تراکنش‌های اجاره آبان رو نشون بده', null], ['فقط درآمدها', ex('rows', { txn_type: 'income', subject: [T('اجاره')], time: 'm:1405/8' })]]);
X('narrow_pos', [['درآمد و هزینهٔ آبان چقدر شد؟', null], ['فقط درآمد', ex('sum', { txn_type: 'income', time: 'm:1405/8' })]]);
X('narrow_neg', [['بنزین آبان چقدر؟', null], ['فقط مهر', ex('sum', { txn_type: 'unspecified', subject: [T('بنزین')], time: 'm:1405/7' })]]);   /* unspecified خودکار به یک نوع تبدیل نشود */
X('narrow_neg', [['درآمد اجاره آبان', null], ['خرجش چی؟', clar('tab_switch_subject')]]);   /* تعویض واقعی درآمد↔هزینه با هم‌نام: همچنان پرسش (تصمیم C) */
X('narrow_neg', [['خرج اسنپ آبان چقدر شد؟', null], ['درآمدش چی؟', ex('sum', { txn_type: 'income', time: 'm:1405/8' })]]);   /* تعویض واقعی بی هم‌نام: بی پرسش */
X('narrow_multi', [['تراکنش‌های پیتزا رو نشون بده', null], ['فقط هزینه‌ها', null], ['مهر چی؟', ex('rows', { txn_type: 'expense', subject: [T('پیتزا')], time: 'm:1405/7' })]]);

/* ب) اولویت v2 (فیلدبه‌فیلد)؛ تغییر نمایش محاسبه و موضوع را نگه می‌دارد */
X('v2_priority_pos', [['۵ تا بزرگترین خرج آبان', null], ['جدولش کن', ex('rows', { m: { limit: 5, sort: 'amountDesc' }, presentation: 'table', txn_type: 'expense', time: 'm:1405/8' })]]);
X('v2_priority_pos', [['خرج آبان و مهر رو مقایسه کن', null], ['جدولش کن', ex('sum', { m: { compare: { axis: 'time', items: ['1405/8', '1405/7'] } }, presentation: 'table', txn_type: 'expense' })]]);
X('v2_priority_pos', [['قرض‌هام چقدره؟', null], ['جدولش کن', ex('debt', { presentation: 'table', subject: [{ type: 'person', scope: 'all', values: [] }] })]]);
X('v2_priority_pos', [['خرج نان آبان چقدر شد؟', null], ['نمودارشو بکش', ex('sum', { presentation: 'chart', txn_type: 'expense', subject: [T('نان')], time: 'm:1405/8' })]]);
X('v2_priority_neg', [['جدولش کن', clar('missing_context')]]);
X('v2_priority_neg', [['جدول ضرب رو بگو', { route: 'clarify' }]]);   /* «جدول» بی ارجاع و بی موضوع مالی: اجرا نشود */
X('v2_priority_multi', [['۳ تا بزرگترین خرج آبان', null], ['نمودارش', null], ['جدولش کن', ex('rows', { m: { limit: 3, sort: 'amountDesc' }, presentation: 'table', txn_type: 'expense', time: 'm:1405/8' })]]);

/* ج) اولویت دلیل پرسش (دقیق‌تر مقدم؛ بی دلیل دقیق ← fallback به v1) */
X('reason_pos', [['فروختم.', clar('statement_without_request')]]);
X('reason_pos', [['ماندهٔ یه تنخواه', clar('entity_unknown')]]);
X('reason_pos', [['بنزین زدم.', clar('statement_without_request')]]);
X('reason_fallback', [['۵۰۰ خرج آبان', clar('number_without_role')]]);
X('reason_fallback', [['بنزین مهر و پیتزا آبان', clar('two_periods')]]);
X('reason_fallback', [['بلابلا', clar('not_understood')]]);
X('reason_multi', [['فروختم.', null], ['چرا می‌پرسی؟', { route: 'chat_meta', meta: 'explain_pending' }]]);
module.exports = C;
