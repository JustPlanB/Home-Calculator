'use strict';
/* خانواده‌های خطا با نمونه‌های تازه (هیچ‌کدام در گفتگوی واقعی نبوده‌اند). هر مورد مستقل اجرا می‌شود (زمینه پاک).
   نوبت با e:null = نوبت آماده‌سازی (امتیاز ندارد). */
const { term, cat, proj, acct, sum, count, avg, max, min, list, chart, ranking, compare, debt, balance, projects, advice, row, chat, meta, refuse, ask, M, D } = require('../lib/dsl.js');
const C = [];
const one = (fam, q, e, x) => C.push(Object.assign({ id: fam + '-' + (C.filter((c) => c.fam === fam).length + 1), fam, turns: [Object.assign({ q, e }, x || {})] }));
const seq = (fam, turns, note) => C.push({ id: fam + '-' + (C.filter((c) => c.fam === fam).length + 1), fam, note: note || '', turns: turns.map(([q, e, x]) => Object.assign({ q, e }, x || {})) });

/* F1 نقش عدد: تعداد، بازهٔ روز، روز، مرز مبلغ، عدد بی‌نقش */
one('number_role', '۳ تا گرون‌ترین خرید آبان', list('expense', M(8), [], { sort: 'amountDesc', limit: 3 }));
one('number_role', '۱۰ تا خرج آخر رو نشون بده', list('expense', 'open', [], { sort: 'dateDesc', limit: 10 }));
one('number_role', 'خرجای ۱۰ تا ۱۲ مهر رو نشون بده', list('expense', D(7, 10, 7, 12)));
one('number_role', 'از ۵ تا ۹ آبان چقدر خرج کردم؟', sum('expense', D(8, 5, 8, 9)));
one('number_role', '۲۰ آبان چی خریدم؟', list('expense', D(8, 20)));
one('number_role', 'خرجای بالای ۵ میلیون آبان', list('expense', M(8), [], { amount: { min: 5000000 } }));
one('number_role', 'تراکنش‌های زیر ۱۰۰ هزار تومن آبان', list(null, M(8), [], { amount: { max: 100000 } }));
one('number_role', '۲ تا کمترین خرج مهر', list('expense', M(7), [], { sort: 'amountAsc', limit: 2 }));
one('number_role', '۴ تا بزرگترین درآمد', list('income', 'open', [], { sort: 'amountDesc', limit: 4 }));
one('number_role', 'خرج ۲۲ آبان چقدر بود؟', sum('expense', D(8, 22)));
one('number_role', '۷ تراکنش آخر مهر', list(null, M(7), [], { sort: 'dateDesc', limit: 7 }));
one('number_role', 'بین ۱ تا ۲ میلیون چی خرج کردم آبان؟', list('expense', M(8), [], { amount: { min: 1000000, max: 2000000 } }));
one('number_role', 'دقیقاً ۱۲۰ هزار تومن خرج داشتم؟', list('expense', 'open', [], { amount: { eq: 120000 } }));
one('number_role', '۵ تا خرج بزرگ مهر رو بگو', list('expense', M(7), [], { sort: 'amountDesc', limit: 5 }));
one('number_role', 'مخارج ۳ آبان', sum('expense', D(8, 3)));
one('number_role', '۵۰۰ خرج آبان', ask('number_without_role'));
one('number_role', 'تراکنش ۳۰۶', ask('number_without_role'));
one('number_role', 'از ۱ تا ۱۰ آبان بنزین چقدر زدم؟', sum('expense', D(8, 1, 8, 10), [term('بنزین')]));

/* F2 جملهٔ مستقل پس از زمینه: هیچ شرطی به ارث نمی‌رسد */
seq('standalone', [['بنزین آبان چقدر شد؟', null], ['بیشترین خرج آبان چقدر بود؟', max('expense', M(8))]]);
seq('standalone', [['۵ تراکنش بزرگ رو بگو', null], ['بزرگترین درآمد چقدر بود؟', max('income', 'open')]]);
seq('standalone', [['قرض به بابا چقدره؟', null], ['ساعت چنده؟', meta('time')]]);
seq('standalone', [['خرجای بالای ۵ میلیون آبان', null], ['چند تا تراکنش آبان داشتم؟', count(null, M(8))]]);
seq('standalone', [['پیتزا مهر چقدر شد؟', null], ['کل خرج مهر چقدر شد؟', sum('expense', M(7))]]);
seq('standalone', [['خرج دارو آبان', null], ['درآمد آبان چقدر بود؟', sum('income', M(8))]]);
seq('standalone', [['نمودار خرج آبان رو بکش', null], ['بزرگترین خرج مهر چی بود؟', max('expense', M(7))]]);
seq('standalone', [['مخارج ۱۵ تا ۱۷ آبان رو بگو', null], ['چطور خرجامو کم کنم؟', advice()]]);
seq('standalone', [['خرج نان آبان چقدر شد؟', null], ['تنخواه‌هام چیا هستن؟', projects()]]);
seq('standalone', [['اسنپ مهر', null], ['سلام', chat()]]);
seq('standalone', [['خرجای زیر ۱۰۰ هزار آبان', null], ['بیشترین خرج آبان کدوم بود؟', max('expense', M(8))]]);
seq('standalone', [['بنزین آبان چقدر شد؟', null], ['تعداد تراکنش‌های مهر چندتاست؟', count(null, M(7))]]);

/* F3 شرط بی‌نتیجه یا ساختگی: بی ارجاع صریح منتقل نمی‌شود؛ با ارجاع صریح («مهر چی؟») شرط کاربر می‌ماند */
seq('zero_carry', [['خرج سیگار آبان چقدر شد؟', null], ['بیشترین خرج آبان چقدر بود؟', max('expense', M(8))]]);
seq('zero_carry', [['خرجای دقیقاً ۷ تومن', null], ['۳ تا بزرگترین خرج آبان', list('expense', M(8), [], { sort: 'amountDesc', limit: 3 })]]);
seq('zero_carry', [['پیتزا آبان چقدر خریدم؟', null], ['مهر چی؟', sum('expense', M(7), [term('پیتزا')]), { dep: true }]], 'ارجاع صریح: شرط کاربر (پیتزا) با نتیجهٔ صفر هم می‌ماند');
seq('zero_carry', [['خرج سیگار آبان چقدر شد؟', null], ['مهر چطور؟', sum('expense', M(7), [term('سیگار')]), { dep: true }]], 'ارجاع صریح؛ نتیجه صفر است و باید صادقانه صفر گفته شود');
seq('zero_carry', [['خرجای ۵ تومنی', null], ['خرج آبان چقدر شد؟', sum('expense', M(8))]]);
seq('zero_carry', [['۵ تراکنش بزرگ رو بگو', null], ['چطور پولامو سیو کنم؟', advice()]]);
seq('zero_carry', [['خرج سیگار آبان', null], ['انگلیسی بلدی؟', chat()]]);
seq('zero_carry', [['پیتزا آبان', null], ['تراکنش‌های بالای ۱۰ میلیون', list(null, 'open', [], { amount: { min: 10000000 } })]]);

/* F4 گپ، پرسش دربارهٔ زمان و دستیار، و پرسش عمومی بیرون از دامنه: هیچ‌کدام جست‌وجوی نام ردیف نیست */
one('chat_meta', 'ساعت چنده؟', meta('time'));
one('chat_meta', 'امروز چندمه؟', meta('date'));
one('chat_meta', 'تاریخ امروز رو بگو', meta('date'));
one('chat_meta', 'امروز چه روزیه؟', meta('weekday'));
one('chat_meta', 'تاریخ میلادی امروز چنده؟', meta('gregorian'));
one('chat_meta', 'میلادی امروز چندمه؟', meta('gregorian'));
one('chat_meta', 'ساعت و تاریخ رو بگو', meta('datetime'));
one('chat_meta', 'فارسی بلدی؟', chat());
one('chat_meta', 'انگلیسی بلدی؟', chat());
one('chat_meta', 'اسمت چیه؟', chat());
one('chat_meta', 'تو کی هستی؟', chat());
one('chat_meta', 'ممنون، خیلی کمک کردی', chat());
one('chat_meta', 'خداحافظ', chat());
one('chat_meta', 'حوصلم سر رفته', chat());
one('chat_meta', 'چه کارهایی بلدی؟', meta('help'));
one('chat_meta', 'یه جوک بگو', chat());
one('chat_meta', 'پایتخت فرانسه کجاست؟', refuse());
one('chat_meta', 'فردا هوا بارونیه؟', refuse());
one('chat_meta', 'قیمت دلار امروز چنده؟', refuse());
one('chat_meta', 'چطور پولامو جمع کنم؟', advice());
one('chat_meta', 'چطوری پول کنار بذارم؟', advice());
one('chat_meta', 'می‌خوام پس‌انداز کنم، چیکار کنم؟', advice());

/* F5 موجودیت نوع‌دار: تنخواه، شخص، حساب، دستهٔ ساخت کاربر */
one('entity_type', 'تنخواه ققنوس چقدر بدهی یا طلب داره؟', balance('ققنوس'));
one('entity_type', 'وضعیت مالی تنخواه البرز چطوره؟', balance('البرز'));
one('entity_type', 'مانده تنخواه ققنوس چقدره؟', balance('ققنوس'));
one('entity_type', 'ققنوس آبان چقدر خرج داشته؟', sum('expense', M(8), [proj('ققنوس')]));
one('entity_type', 'دایی حمید چقدر بدهکاره؟', debt('دایی حمید'));
one('entity_type', 'بابا چقدر ازم طلب داره؟', debt('بابا'));
one('entity_type', 'قرض‌هام چقدره؟', debt(null));
one('entity_type', 'بدهی من به بابا', debt('بابا'));
one('entity_type', 'خرج حساب ملت آبان', sum('expense', M(8), [acct('ملت ۴۴۱۷')]));
one('entity_type', 'با کارت ملی آبان چقدر خرج کردم؟', sum('expense', M(8), [acct('ملی ۷۲۰۵')]));
one('entity_type', 'خرج باشگاه آبان', sum('expense', M(8), [cat('u_rx7club01')], { entsAlt: [[term('باشگاه')]] }));   /* نام دستهٔ کاربر و واژهٔ ردیف همان ردیف‌ها را می‌دهند؛ هر دو برداشت درست است */
one('entity_type', 'تنخواه ققنوس درآمد آبان', sum('income', M(8), [proj('ققنوس')]));
one('entity_type', 'طلب مینا چقدره؟', debt('مینا'));
one('entity_type', 'تراکنش‌های تنخواه البرز در مهر', list(null, M(7), [proj('البرز')]));

/* F6 تعویض نوع خروجی و ارجاع به خروجی قبلی */
seq('output_switch', [['نمودار درآمد آبان رو بکش', null], ['مخارجش هم بکش', chart('expense', M(8)), { dep: true }]]);
seq('output_switch', [['نمودار خرج مهر', null], ['درآمدش رو هم بکش', chart('income', M(7)), { dep: true }]]);
one('output_switch', 'مخارج آبان رو بکش', chart('expense', M(8)));
one('output_switch', 'خرجای مهر رو رسم کن', chart('expense', M(7)));
seq('output_switch', [['خرج آبان چقدر شد؟', null], ['نمودارش رو بکش', chart('expense', M(8)), { dep: true }]]);
seq('output_switch', [['خرج آبان چقدر شد؟', null], ['لیستشون رو نشون بده', list('expense', M(8)), { dep: true }]]);
seq('output_switch', [['نمودار خرج آبان', null], ['مهر رو هم بکش', chart('expense', M(7)), { dep: true }]]);
seq('output_switch', [['۵ تا بزرگترین خرج آبان', null], ['جمعشون چقدر می‌شه؟', sum('expense', M(8), [], { sort: 'amountDesc', limit: 5 }), { dep: true }]]);
one('output_switch', 'نمودار خرج آبان به تفکیک روز', chart('expense', M(8), [], { group_by: 'day' }));
seq('output_switch', [['خرج آبان چقدر شد؟', null], ['به تفکیک دسته نشون بده', ranking('expense', M(8)), { dep: true }]]);
one('output_switch', 'نمودار پیتزا مهر', chart('expense', M(7), [term('پیتزا')]));
seq('output_switch', [['نمودار خرج آبان', null], ['بزرگترینش کدوم بود؟', max('expense', M(8)), { dep: true }]]);

/* F7 مقایسهٔ دو بازه */
one('compare', 'خرج آبان و مهر رو مقایسه کن', compare('expense', '1405/8', '1405/7'));
one('compare', 'درآمد مهر با آبان چه فرقی داشت؟', compare('income', '1405/7', '1405/8'));
one('compare', 'آبان بیشتر خرج کردم یا مهر؟', compare('expense', '1405/8', '1405/7'));
one('compare', 'بنزین مهر و آبان رو مقایسه کن', compare(null, '1405/7', '1405/8', [term('بنزین')]));
seq('compare', [['خرج آبان چقدر شد؟', null], ['با مهر مقایسه‌ش کن', compare('expense', '1405/8', '1405/7'), { dep: true }]]);
one('compare', 'نمودار مقایسه درآمد مهر و آبان', compare('income', '1405/7', '1405/8'));
one('compare', 'خوراکی آبان نسبت به مهر', compare('expense', '1405/8', '1405/7', [cat('food')]));
one('compare', 'خرج شهریور و مهر کدوم بیشتر بود؟', compare('expense', '1405/6', '1405/7'));
one('compare', 'بنزین مهر و پیتزا آبان', ask('two_periods'));

/* F8 پیش‌فرض زمانی واحد (ماه باز نرم‌افزار، آبان) برای همهٔ ابزارها */
one('default_time', 'خرج‌هام چقدره؟', sum('expense', 'open'));
one('default_time', 'بیشترین خرج توی چه دسته‌ای بوده؟', ranking('expense', 'open'));
one('default_time', 'نمودار خرج رو بکش', chart('expense', 'open'));
one('default_time', 'درآمدم چقدره؟', sum('income', 'open'));
one('default_time', 'بزرگترین خرجم چی بوده؟', max('expense', 'open'));
one('default_time', 'چند تا تراکنش دارم؟', count(null, 'open'));
one('default_time', 'خرج خوراکی چقدره؟', sum('expense', 'open', [cat('food')]));
one('default_time', 'میانگین خرجام چقدره؟', avg('expense', 'open'));
one('default_time', 'کمترین خرجم چقدر بوده؟', min('expense', 'open'));
one('default_time', 'دسته‌بندی مخارجم رو بگو', ranking('expense', 'open'));
one('default_time', 'خرج اسنپ چقدر شده؟', sum('expense', 'open', [term('اسنپ')]));

/* F8b سیاست زمانی: «این ماه» = ماه باز؛ «ماه قبل» نسبت به ماه باز؛ «N ماه اخیر» = N ماه منتهی به ماه باز؛ عبارت دوپهلو ← پرسش */
one('time_policy', 'این ماه چقدر خرج کردم؟', sum('expense', M(8)));
one('time_policy', 'نمودار خرج این ماه', chart('expense', M(8)));
one('time_policy', 'بیشترین خرج این ماه توی چه دسته‌ای بوده؟', ranking('expense', M(8)));
one('time_policy', '۵ تراکنش بزرگ این ماه', list(null, M(8), [], { sort: 'amountDesc', limit: 5 }));
one('time_policy', 'ماه قبل چقدر خرج کردم؟', sum('expense', M(7)));
one('time_policy', 'خرج سه ماه اخیر چقدره؟', sum('expense', D(6, 1, 8, 30)));
one('time_policy', 'درآمد ۳ ماه اخیر', sum('income', D(6, 1, 8, 30)));
one('time_policy', 'این چند وقته چقدر خرج کردم؟', ask('ambiguous_time'));
one('time_policy', 'قرض‌هام تا الان چقدره؟', debt(null));
one('time_policy', 'مانده تنخواه ققنوس از اول تا حالا', balance('ققنوس'));

/* F11 هم‌نام در دو نوع (مرحلهٔ C): انتظار از معنای جمله؛ بی واژه یا فعل نوع و با هم‌نامِ واقعی در داده ← پرسش (حدس نزن) */
one('tab_homonym', 'اجاره آبان چقدر شد؟', ask('tab_ambiguous'));
one('tab_homonym', 'درآمد اجاره آبان', sum('income', M(8), [term('اجاره')]));
one('tab_homonym', 'خرج اجاره آبان', sum('expense', M(8), [term('اجاره')]));
one('tab_homonym', 'پیتزا آبان چقدر فروختم؟', sum('income', M(8), [term('پیتزا')]));
one('tab_homonym', 'پیتزا مهر چقدر خریدم؟', sum('expense', M(7), [term('پیتزا')]));

/* F9 هم‌خوانی داده، ابزار و متن (فهرست، رتبه‌بندی، «سایر») */
one('consistency', 'همه خرجای آبان رو نشون بده', list('expense', M(8)));
one('consistency', 'سهم هر دسته از خرج آبان', ranking('expense', M(8)));
one('consistency', 'خرج تیر به تفکیک دسته', ranking('expense', M(4)), { otherWarn: true });
one('consistency', 'نمودار خرج تیر', chart('expense', M(4)));
one('consistency', 'بزرگترین خرج آذر چی بوده؟', max('expense', M(9)));
one('consistency', 'تراکنش‌های آبان رو نشون بده', list(null, M(8)));

/* F10 ارجاع ترتیبی به فهرست قبلی */
const top5 = { output: 'list', measure: 'list', tab: 'expense', time: M(8), ents: [], sort: 'amountDesc', limit: 5 };
seq('ordinal', [['۵ تا بزرگترین خرج آبان', null], ['دومی چقدر بود؟', row(2, top5), { dep: true }]]);
seq('ordinal', [['۵ تا بزرگترین خرج آبان', null], ['سومیش چی بود؟', row(3, top5), { dep: true }]]);

module.exports = C;
