'use strict';
/* ماتریس آزمون E1 (طراحی کننده نوشته؛ فقط رگرسیون داخلی، نه سنجش مستقل). قفل یا اجرا نشده تا تأیید کاربر.
   انتظارها مستقیم با قالب v2: route، measure{op, group_by, compare, limit, sort, idx}، presentation، txn_type، subject[{type, scope, values}]، time، reason، meta. */
const C = [];
const X = (fam, turns) => C.push({ id: 'e1-' + fam + '-' + (C.filter((c) => c.fam === fam).length + 1), fam, turns: turns.map(([q, E]) => ({ q, E: E || null })) });
const ex = (op, o) => Object.assign({ route: 'execute', measure: Object.assign({ op, group_by: [] }, (o && o.m) || {}) }, o || {}, { m: undefined });
const T = (v) => ({ type: 'row_term', scope: 'one', values: [v] });
const clar = (reason) => ({ route: 'clarify', reason });

/* ۱. نوع تراکنش */
X('txn_type', [['درآمد اجاره آبان', ex('sum', { txn_type: 'income', subject: [T('اجاره')], time: 'm:1405/8' })]]);
X('txn_type', [['پیتزا آبان چقدر خریدم؟', ex('sum', { txn_type: 'expense', subject: [T('پیتزا')], time: 'm:1405/8' })]]);
X('txn_type', [['تراکنش‌های پیتزا رو نشون بده', ex('rows', { txn_type: 'both', subject: [T('پیتزا')], time: 'open' })]]);
X('txn_type', [['درآمد و هزینهٔ آبان چقدر شد؟', ex('sum', { m: { group_by: ['txn_type'] }, txn_type: 'both', time: 'm:1405/8' })]]);
X('txn_type', [['کل خرج آبان چقدر شد؟', ex('sum', { txn_type: 'expense', time: 'm:1405/8' })]]);   /* «کل» دامنه است، نه both (تصمیم E1-۲) */
X('txn_type', [['همه‌ش چقدر شد آبان؟', ex('sum', { txn_type: 'unspecified', time: 'm:1405/8' })]]);
X('txn_type_neg', [['پیتزا آبان چقدر؟', clar('txn_type_homonym')]]);   /* هم‌نام؛ نه both — دروازهٔ داده‌محور (E3)؛ در E1 فقط txn_type=unspecified سنجیده می‌شود */
X('txn_type_neg', [['بنزین آبان چقدر؟', ex('sum', { txn_type: 'unspecified', subject: [T('بنزین')], time: 'm:1405/8' })]]);
X('txn_type_multi', [['تراکنش‌های پیتزا رو نشون بده', null], ['فقط هزینه‌ها', ex('rows', { txn_type: 'expense', subject: [T('پیتزا')], time: 'open' })]]);
X('txn_type_multi', [['درآمد اجاره آبان', null], ['خرجش چی؟', clar('tab_switch_subject')], ['همون اجاره', ex('sum', { txn_type: 'expense', subject: [T('اجاره')], time: 'm:1405/8' })]]);

/* ۲. سنجه در برابر نمایش */
X('presentation', [['نمودار خرج آبان', ex('breakdown', { m: { group_by: ['category'] }, presentation: 'chart', txn_type: 'expense', time: 'm:1405/8' })]]);
X('presentation', [['درآمد و هزینه مهر و آبان رو مقایسه کن', null], ['نمودارش کن', ex('sum', { m: { group_by: ['txn_type'], compare: { axis: 'time', items: ['1405/7', '1405/8'] } }, presentation: 'chart', txn_type: 'both' })]]);
X('presentation', [['۵ تا بزرگترین خرج آبان', null], ['جدولش کن', ex('rows', { m: { limit: 5, sort: 'amountDesc' }, presentation: 'table', txn_type: 'expense', time: 'm:1405/8' })]]);
X('presentation', [['خرج آبان و مهر رو مقایسه کن', null], ['نمودارش رو بکش', ex('sum', { m: { compare: { axis: 'time', items: ['1405/8', '1405/7'] } }, presentation: 'chart', txn_type: 'expense' })]]);
X('presentation_neg', [['قرض‌هام چقدره؟', null], ['نمودارش کن', ex('debt', { presentation: 'chart', subject: [{ type: 'person', scope: 'all', values: [] }] })]]);
X('presentation_neg', [['نمودارش کن', clar('missing_context')]]);
X('presentation_multi', [['خرج آبان و مهر رو مقایسه کن', null], ['نمودارش رو بکش', null], ['فقط خوراکی', ex('sum', { m: { compare: { axis: 'time', items: ['1405/8', '1405/7'] } }, presentation: 'chart', txn_type: 'expense', subject: [{ type: 'category', scope: 'one', values: ['food'] }] })]]);

/* ۳. دامنهٔ موجودیت */
X('scope', [['ماندهٔ تنخواهٔ ققنوس چقدره؟', ex('balance', { subject: [{ type: 'project', scope: 'one', values: ['ققنوس'] }], time: 'stock' })]]);
X('scope', [['ماندهٔ تنخواه‌ها چقدره؟', ex('balance', { subject: [{ type: 'project', scope: 'all', values: [] }], time: 'stock' })]]);
X('scope', [['قرض‌هام چقدره؟', ex('debt', { subject: [{ type: 'person', scope: 'all', values: [] }], time: 'stock' })]]);
X('scope', [['تنخواه‌هام چیا هستن؟', ex('entity_list', { subject: [{ type: 'project', scope: 'all', values: [] }], time: 'stock' })]]);
X('scope', [['خرج ققنوس و البرز آبان', ex('sum', { txn_type: 'expense', subject: [{ type: 'project', scope: 'many', values: ['ققنوس', 'البرز'] }], time: 'm:1405/8' })]]);
X('scope_neg', [['تنخواهٔ ققنوس چقدر خرج داشته آبان؟', ex('sum', { txn_type: 'expense', subject: [{ type: 'project', scope: 'one', values: ['ققنوس'] }], time: 'm:1405/8' })]]);
X('scope_ambig', [['ماندهٔ یه تنخواه', clar('entity_unknown')]]);
X('scope_multi', [['ماندهٔ تنخواه‌ها چقدره؟', null], ['فقط ققنوس', ex('balance', { subject: [{ type: 'project', scope: 'one', values: ['ققنوس'] }], time: 'stock' })]]);

/* ۴. نوع جمله و قصد */
X('speech_act', [['چقدر بنزین زدم؟', ex('sum', { subject: [T('بنزین')], time: 'open' })]]);
X('speech_act', [['هزینه‌های مهر رو نشون بده', ex('rows', { txn_type: 'expense', time: 'm:1405/7' })]]);
X('speech_act', [['خرج باشگاه آبان', ex('sum', { txn_type: 'expense', time: 'm:1405/8' })]]);
X('speech_act', [['بنزین زدم.', clar('statement_without_request')]]);
X('speech_act', [['پیتزا خریدم.', clar('statement_without_request')]]);
X('speech_act', [['حقوق گرفتم.', clar('statement_without_request')]]);
X('speech_act', [['چرا این سؤال رو از من می‌پرسی؟', { route: 'chat_meta', meta: 'about_assistant' }]]);
X('speech_act_neg', [['چرا خرجم زیاد شد؟', { route: 'execute' }]]);
X('speech_act_neg', [['چقدر بنزین زدم', ex('sum', { subject: [T('بنزین')], time: 'open' })]]);   /* بی «؟» (ورودی صوتی) */
X('speech_act_ambig', [['فروختم.', clar('statement_without_request')]]);
X('speech_act_ambig', [['آبان', clar('missing_context')]]);
X('speech_act_multi', [['فروختم.', null], ['چرا می‌پرسی؟', { route: 'chat_meta', meta: 'explain_pending' }]]);
X('speech_act_multi', [['خرج اسنپ مهر چقدر شد؟', null], ['آبان', ex('sum', { txn_type: 'expense', subject: [T('اسنپ')], time: 'm:1405/8' })]]);

module.exports = C.map((c) => { c.turns.forEach((t) => { if (t.E) delete t.E.m; }); return c; });
