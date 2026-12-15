/* ===== هستهٔ فهم معنایی دستیار (بازطراحی، مرحلهٔ B: لایه‌های L0 تا L3) =====
   (۱.۴.۵۲-آزمایشی) در index.html می‌آید ولی فقط وقتی کاربر «آزمایش موتور جدید دستیار» را روشن کند به کار می‌رود (پل: 18s-assistant-nlu-bridge.js).
   با کلید خاموش هیچ تابعی از آن صدا زده نمی‌شود. آزمون‌های سایه (tests/nlu-regress/shadow*.js) همین فایل را می‌خوانند.
   ورودی: متن کاربر + world (واژگان موجودیت‌ها و ماه باز؛ فقط‌خواندنی). خروجی: Request معنایی، مستقل از نام ابزارها.
   هیچ تابعی از دستیار فعلی صدا زده نمی‌شود، هیچ داده‌ای نوشته نمی‌شود و هیچ چیزی به کاربر نشان داده نمی‌شود.

   لایه‌ها:
   L0 normalize  شکل را یکسان می‌کند (حرف، رقم، اعراب، نیم‌فاصله)؛ متن اصلی و جای هر واژه نگه داشته می‌شود؛ معنا عوض نمی‌شود.
   L1 tag        هر واژه/عبارت (طولانی‌ترین تطبیق) برچسب نقش می‌گیرد: واژه‌نامهٔ عمومی + موجودیت‌های نوع‌دار از world؛ ریخت‌شناسی پسوند.
   L2 spans      نقش اعداد و عبارت‌های ترکیبی با قاعده‌های نحوی عمومی: مبلغ، تعداد، روز/بازهٔ روز، بازهٔ نسبی، سال، مرز مبلغ.
                 عدد بی واحد و بی ساختار نقش «نامعلوم» می‌گیرد و مبلغ فرض نمی‌شود.
   L3 frame      act، output، measure، tab، موجودیت‌ها، قیدها، زمان (با منشأ)، گروه‌بندی، وابستگی به گفتگو، شواهد و موارد حل‌نشده.
                 سیاست زمانی: بی بازهٔ صریح ← ماه باز؛ «این ماه»/«ماه قبل»/«N ماه اخیر» نسبت به ماه باز؛ نام ماه ← آخرین وقوعش تا امروز؛
                 مقدار انباشته (قرض، ماندهٔ تنخواه، فهرست تنخواه‌ها) ← همهٔ زمان‌ها؛ عبارت زمانی دوپهلو ← پرسش. */
(function (root) {
  'use strict';
  var VERSION = 1;

  /* ---------------- L0 ---------------- */
  function normChar(s) {
    return String(s == null ? '' : s).normalize('NFC')
      .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ۀة]/g, 'ه').replace(/[أإٱ]/g, 'ا').replace(/ؤ/g, 'و')
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/٫/g, '.');
  }
  var key = function (s) { return normChar(s).replace(/[‌‍\s]/g, ''); };
  function tokenize(text) {
    var src = String(text == null ? '' : text), out = [], re = /[^\s،,؟?!.:;؛"«»()\[\]…]+/g, m;
    while ((m = re.exec(src))) {
      var raw = m[0], n = normChar(raw);
      if (/^[0-9.,]+$/.test(n.replace(/[^0-9.,]/g, '')) && /[0-9]/.test(n) && /[^0-9.,]/.test(n)) {
        /* «۵تا»، «۲۰آبان»: عدد چسبیده جدا می‌شود */
        var mm = /^([0-9][0-9.,]*)(.+)$/.exec(n);
        if (mm) { out.push({ raw: raw, start: m.index, end: m.index + mm[1].length, n: mm[1], k: mm[1].replace(/,/g, '') }); out.push({ raw: raw, start: m.index + mm[1].length, end: m.index + raw.length, n: mm[2], k: key(mm[2]) }); continue; }
      }
      out.push({ raw: raw, start: m.index, end: m.index + raw.length, n: n, k: /^[0-9][0-9,]*(\.[0-9]+)?$/.test(n) ? n.replace(/,/g, '') : key(n) });
    }
    out.forEach(function (t, i) { t.i = i; });
    return out;
  }

  /* ---------------- L1: واژه‌نامهٔ عمومی ---------------- */
  var LEX = {};
  function L(cls, val) { for (var i = 2; i < arguments.length; i++) { var k = key(arguments[i]); (LEX[k] = LEX[k] || []).push({ cls: cls, val: val }); } }
  /* پرکننده و فعل‌های کمکی (بی‌معنا برای قاب) */
  L('STOP', 0, 'رو', 'را', 'که', 'من', 'ما', 'به', 'برای', 'برا', 'واسه', 'در', 'توی', 'تو', 'و', 'یه', 'لطفا', 'لطفاً', 'خب', 'حالا', 'دیگه', 'خیلی', 'بود', 'بوده', 'بودن', 'بودند', 'بودم', 'شد', 'شده', 'شدن', 'میشه', 'می‌شه', 'میشود', 'است', 'هست', 'هستن', 'هستند', 'داشتم', 'داشته', 'داشتی', 'داشت', 'دارم', 'داره', 'دارد', 'کردم', 'کردی', 'کرده', 'کردیم', 'کنم', 'کن', 'بکن', 'کنید', 'بده', 'بگو', 'بگید', 'زدم', 'زدی', 'دادم', 'رفته', 'رفتی', 'رفت', 'ای', 'های', 'ها', 'بازه', 'مبلغ', 'تومنی', 'الان', 'رو هم', 'آیا', 'ازم', 'بهم', 'برام', 'بابت', 'مال', 'اینا', 'همه', 'همهٔ', 'کلا');
  L('QW', 'what', 'چی', 'چیه', 'چیا', 'چه', 'چیست'); L('QW', 'which', 'کدوم', 'کدام', 'کدومه', 'کدوما', 'کدوم‌ها', 'کدامند'); L('QW', 'how', 'چطور', 'چطوره', 'چجوری', 'چطوری', 'چگونه', 'چه جوری', 'چیکار', 'چی کار', 'چه کار'); L('QW', 'where', 'کجا'); L('QW', 'why', 'چرا');
  L('MEAS', 'sum', 'چقدر', 'چقد', 'چقدره', 'چنده', 'جمع', 'مجموع', 'کل', 'کلش', 'جمعا'); L('MEAS', 'count', 'تعداد', 'چندتا', 'چند تا', 'چندتاست', 'چن تا', 'چنتا'); L('MEAS', 'avg', 'میانگین', 'متوسط', 'معدل');
  L('CHAND', 0, 'چند');
  L('SUP', 'max', 'بیشترین', 'بزرگترین', 'گرانترین', 'گرونترین', 'گرون‌ترین', 'بالاترین', 'سنگین‌ترین', 'پرخرج‌ترین'); L('SUP', 'min', 'کمترین', 'کوچکترین', 'کوچیکترین', 'ارزانترین', 'ارزونترین', 'پایین‌ترین'); L('SUP', 'recent', 'آخر', 'آخرین', 'اخیرترین', 'جدیدترین', 'تازه‌ترین'); L('SUP', 'first', 'اولین', 'قدیمی‌ترین');
  L('DEG', 'max', 'بزرگ', 'گرون', 'گران', 'درشت', 'سنگین'); L('DEG', 'min', 'کوچک', 'کوچیک', 'ارزون', 'ارزان', 'ریز');
  L('TAB', 'expense', 'خرج', 'خرجی', 'هزینه', 'مخارج', 'خرید', 'خریدم', 'خریدیم', 'خریدی', 'پرداختی', 'برداشت', 'برداشتی'); L('TAB', 'income', 'درآمد', 'درامد', 'دخل', 'دریافتی', 'واریزی', 'درآمدی');
  L('TXN', 0, 'تراکنش', 'ردیف', 'مورد', 'قلم');
  L('MONEY', 0, 'پول', 'پولم', 'پولمو', 'پولامو', 'پولام', 'پولمون', 'مالی', 'مالیم');
  L('OUT', 'chart', 'نمودار', 'چارت', 'گراف', 'بکش', 'رسم', 'بکشی', 'بکشید'); L('OUT', 'list', 'لیست', 'فهرست', 'نشون', 'نشان', 'نشونم', 'نمایش', 'بیار', 'ببینم');
  L('CMPW', 0, 'مقایسه', 'فرق', 'تفاوت', 'نسبت'); L('GRPW', 0, 'تفکیک', 'دسته‌بندی', 'دستهبندی', 'سهم', 'گروه‌بندی'); L('CATW', 0, 'دسته', 'دسته‌ای', 'دستهای', 'دسته‌ها', 'دسته‌ی');
  L('DAYW', 0, 'روز', 'روزانه', 'روزی'); L('MONW', 0, 'ماه', 'ماهه', 'ماهانه'); L('YEARW', 0, 'سال');
  L('DEBT', 0, 'قرض', 'بدهی', 'بدهکار', 'بدهکاره', 'طلب', 'طلبکار', 'بدهیم', 'قرضی');
  L('BAL', 0, 'مانده', 'ماندهٔ', 'باقیمانده', 'وضعیت'); L('PROJW', 0, 'تنخواه', 'تنخواه‌ها', 'تنخواه‌هام', 'تنخواه‌ام', 'تنخواهام', 'تنخواه‌های');
  L('ACCW', 0, 'حساب', 'کارت', 'بانک');
  L('SAVE', 0, 'پس‌انداز', 'پسانداز', 'سیو', 'ذخیره', 'صرفه‌جویی', 'صرفهجویی', 'کنار', 'نگه'); L('LESS', 0, 'کم', 'کمتر'); L('MORE', 0, 'بیشتر', 'زیاد'); L('BUDGET', 0, 'بودجه');
  L('META', 'time', 'ساعت'); L('META', 'date', 'تاریخ', 'چندمه', 'چندم', 'چندمیه'); L('META', 'greg', 'میلادی'); L('META', 'weekday', 'چندشنبه', 'چندشنبه‌ست', 'روزیه'); L('TODAY', 0, 'امروز');
  L('CHAT', 'hi', 'سلام', 'درود', 'صبح بخیر', 'عصر بخیر'); L('CHAT', 'hru', 'خوبی', 'چطوری', 'خوبین', 'چه خبر'); L('CHAT', 'thx', 'ممنون', 'مرسی', 'متشکرم', 'سپاس'); L('CHAT', 'bye', 'خداحافظ', 'خدانگهدار', 'بای', 'فعلا');
  L('CHAT', 'joke', 'جوک', 'لطیفه'); L('CHAT', 'who', 'اسمت', 'اسمتون', 'کی هستی', 'تو کی هستی', 'کی هستین'); L('CHAT', 'mood', 'حوصلم', 'حوصله‌ام', 'حوصله', 'ناراحتم', 'خسته‌ام'); L('CHAT', 'lang', 'فارسی', 'انگلیسی', 'عربی', 'زبان'); L('CHAT', 'praise', 'خوبی هستی', 'باهوشی');
  L('ABLE', 0, 'بلدی', 'میتونی', 'می‌تونی', 'برمیاد', 'برمیای', 'میزنی', 'حرف', 'صحبت');
  L('HELPW', 0, 'کارهایی', 'کارایی', 'کمکی', 'کاری', 'کمک');
  L('OOS', 'weather', 'هوا', 'آب و هوا', 'بارون', 'بارونیه', 'باران', 'برف', 'دما', 'هواشناسی'); L('MKT', 0, 'دلار', 'طلا', 'سکه', 'یورو', 'بیت کوین', 'بورس', 'سهام'); L('PRICE', 0, 'قیمت', 'نرخ', 'ارزش');
  L('OOS', 'general', 'پایتخت', 'اختراع', 'ترجمه', 'دستور پخت', 'فوتبال', 'اخبار', 'نتیجه بازی', 'استقلال', 'پرسپولیس');
  L('REL', 'this_month', 'این ماه', 'همین ماه', 'ماه جاری', 'این ماهم'); L('REL', 'prev_month', 'ماه قبل', 'ماه پیش', 'ماه گذشته', 'ماه قبلی'); L('REL', 'this_year', 'امسال', 'این سال'); L('REL', 'prev_year', 'پارسال', 'سال قبل', 'سال گذشته', 'سال پیش');
  L('REL', 'all', 'تا الان', 'تا حالا', 'از اول', 'از اول تا حالا', 'از اول تا الان', 'همیشه', 'تاکنون', 'از اول تا آخر'); L('REL', 'ambiguous', 'این چند وقته', 'این چند وقت', 'چند وقته', 'اخیرا', 'اخیراً', 'این اواخر', 'این مدت', 'این روزا');
  L('SPANW', 'recent', 'اخیر', 'گذشته', 'اخیرم'); L('SPANW', 'ago', 'پیش', 'قبل');
  L('REF', 0, 'همون', 'همین', 'همان', 'اون', 'اونا', 'اونها', 'همونا', 'همینا', 'اینو', 'اونو', 'قبلی'); L('ALSO', 0, 'هم'); L('ONLY', 0, 'فقط', 'تنها');
  L('ORD', 1, 'اولی', 'اولیش', 'اولیشو'); L('ORD', 2, 'دومی', 'دومیش', 'دومیشو'); L('ORD', 3, 'سومی', 'سومیش', 'سومیشو'); L('ORD', 4, 'چهارمی', 'چهارمیش'); L('ORD', 5, 'پنجمی', 'پنجمیش');
  L('CORR', 0, 'اشتباه', 'منظورم', 'نفهمیدی', 'غلط');
  L('FROM', 0, 'از'); L('TO', 0, 'تا'); L('BETWEEN', 0, 'بین'); L('OR', 0, 'یا'); L('WITH', 0, 'با');
  L('CMPOP', 'min', 'بالای', 'بالاتر از', 'بیشتر از', 'بیش از', 'حداقل', 'بزرگتر از'); L('CMPOP', 'max', 'زیر', 'کمتر از', 'کم‌تر از', 'پایین‌تر از', 'حداکثر', 'کوچکتر از'); L('CMPOP', 'eq', 'دقیقا', 'دقیقاً', 'درست', 'برابر', 'مساوی');
  L('MONEYU', 1, 'تومان', 'تومن', 'تومنی', 'تومانی'); L('MONEYU', 0.1, 'ریال'); L('MULT', 1e3, 'هزار', 'هزارتومن', 'هزارتومان'); L('MULT', 1e6, 'میلیون', 'ملیون', 'میلیونی'); L('MULT', 1e9, 'میلیارد', 'ملیارد');
  var NUMW = { 'یک': 1, 'یه': 1, 'دو': 2, 'سه': 3, 'چهار': 4, 'پنج': 5, 'شش': 6, 'شیش': 6, 'هفت': 7, 'هشت': 8, 'ده': 10, 'یازده': 11, 'دوازده': 12, 'پونزده': 15, 'پانزده': 15, 'بیست': 20, 'سی': 30, 'صد': 100, 'پونصد': 500, 'پانصد': 500, 'نیم': 0.5 };
  Object.keys(NUMW).forEach(function (w) { L('NUM', NUMW[w], w); });
  var MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  MONTHS.forEach(function (m, i) { L('MONTH', i + 1, m); });
  L('MONTH', 8, 'ابان'); L('MONTH', 9, 'اذر'); L('MONTH', 5, 'مرداد', 'امرداد');
  /* نام عمومی دسته‌ها (نام خود دسته، نه کالا: «بنزین» نام ردیف است) */
  var CAT_NAMES = { food: ['خوراکی', 'خوراکیها', 'خوراک', 'غذا', 'خوردنی'], transport: ['حمل و نقل', 'حملونقل', 'رفت و آمد', 'ایاب و ذهاب'], bills: ['قبوض', 'قبض', 'قبضها'], home: ['لوازم خانه', 'وسایل خانه', 'لوازم منزل'], health: ['سلامت', 'سلامتی', 'بهداشت', 'درمان', 'سلامت و بهداشت'], clothing: ['پوشاک', 'لباس'], education: ['آموزش', 'آموزشی'], fun: ['تفریح', 'تفریحی', 'سرگرمی'], gift: ['هدیه', 'کادو', 'هدیه و کمک'], debt: ['اقساط', 'قسط', 'اقساط و وام'], tech: ['دیجیتال'], rent: ['دسته اجاره', 'دسته ی اجاره', 'دستهٔ اجاره', 'دسته‌ی اجاره'] };
  var SUFFIX = ['هاشون', 'هاتون', 'هامون', 'هامو', 'هاشو', 'هاتو', 'هام', 'هات', 'هاش', 'هایی', 'های', 'ها', 'امو', 'اشو', 'شونو', 'شون', 'تون', 'مون', 'شو', 'مو', 'تو', 'شم', 'ای', 'ام', 'ات', 'اش', 'یش', 'ی', 'م', 'ت', 'ش', 'ا', 'و'];
  var REF_SUF = /^(ش|شو|شون|شونو|شم|یش|اش|اشو|هاش|هاشو|هاشون)$/;
  function stems(k) {
    var out = [{ base: k, suf: '' }];
    SUFFIX.forEach(function (s) { if (k.length - s.length >= 2 && k.slice(-s.length) === s) { var b = k.slice(0, -s.length); out.push({ base: b, suf: s }); SUFFIX.forEach(function (s2) { if (/^(ها|های|ا|ای)$/.test(s2) && b.length - s2.length >= 2 && b.slice(-s2.length) === s2) out.push({ base: b.slice(0, -s2.length), suf: s2 + s }); }); } });
    return out;
  }
  function dist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    var d = []; for (var i = 0; i <= a.length; i++) { d[i] = [i]; } for (var j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }

  /* واژگان موجودیت از world (نوع‌دار) */
  function buildEntityIndex(world) {
    var E = {}, add = function (k, e) { if (!k) return; (E[k] = E[k] || []).push(e); };
    (world.projects || []).forEach(function (p) { add(key(p), { type: 'project', v: p }); });
    (world.persons || []).forEach(function (p) {
      add(key(p), { type: 'person', v: p });
      var parts = normChar(p).split(/\s+/); if (parts.length > 1) { var last = parts[parts.length - 1]; if (last.length >= 3) add(key(last), { type: 'person', v: p, partial: true }); }
    });
    (world.accounts || []).forEach(function (a) {
      var n = normChar(a); add(key(n), { type: 'account', v: a });
      var nm = n.replace(/[0-9]+/g, ' ').replace(/(^| )(کارت|بانک|حساب)(?= |$)/g, ' ').trim(); if (nm.length >= 3) add(key(nm), { type: 'account', v: a, part: 'name' });
      (n.match(/[0-9]{4,6}/g) || []).forEach(function (d) { add(d, { type: 'account', v: a, part: 'digits' }); });
    });
    Object.keys(CAT_NAMES).forEach(function (id) { CAT_NAMES[id].forEach(function (w) { add(key(w), { type: 'category', v: id }); }); });
    Object.keys(world.categoryLabels || {}).forEach(function (id) { add(key(world.categoryLabels[id]), { type: 'category', v: id }); });
    (world.customCategories || []).forEach(function (c) { add(key(c.label), { type: 'category', v: c.id, custom: true }); });
    var words = {}, tabsOf = {};
    Object.keys(world.descriptionsByTab || {}).forEach(function (tab) { (world.descriptionsByTab[tab] || []).forEach(function (d) { normChar(d).split(/[\s،,]+/).filter(Boolean).forEach(function (t) { var kt = key(t); (tabsOf[kt] = tabsOf[kt] || {})[tab] = 1; }); }); });
    (world.descriptions || []).forEach(function (d) {
      var toks = normChar(d).split(/[\s،,]+/).filter(Boolean);
      if (toks.length > 1 && toks.length <= 4) add(key(toks.join(' ')), { type: 'row_term', v: toks.join(' '), phrase: true });
      /* واژهٔ دستوری (حرف اضافه، پرکننده، پرسشی) هرگز نام ردیف نیست، حتی اگر در شرحی آمده باشد («انتقال به ملی») */
      toks.forEach(function (t) { var kt = key(t); if (t.length >= 2 && !/^[0-9]+$/.test(t) && !(LEX[kt] || []).some(function (x) { return /^(STOP|QW|FROM|TO|WITH|OR|BETWEEN|ALSO|ONLY|REF)$/.test(x.cls); })) words[kt] = t; });
    });
    Object.keys(words).forEach(function (k) { add(k, { type: 'row_term', v: words[k] }); });
    return { E: E, words: words, tabsOf: tabsOf };
  }

  function tagTokens(toks, world, IX) {
    var tags = [], i = 0, corrections = [];
    while (i < toks.length) {
      var hit = null;
      for (var len = Math.min(5, toks.length - i); len >= 1 && !hit; len--) {
        var seg = toks.slice(i, i + len), k = seg.map(function (t) { return t.k; }).join('');
        var lex = LEX[k], ent = IX.E[k];
        if (len === 1 && /^[0-9]+(\.[0-9]+)?$/.test(k)) { hit = { cls: 'NUM', val: parseFloat(k), digits: true, len: 1 }; break; }
        if (lex || ent) { hit = { lex: lex || [], ent: ent || [], len: len, k: k }; break; }
        if (len === 1) {
          /* ریخت‌شناسی: پسوند جمع/ملکی/ضمیری (مخارجش، خرجامو، بنزینمو، پولامو) */
          var st = stems(k);
          for (var s = 1; s < st.length && !hit; s++) { var b = st[s].base; if (LEX[b] || IX.E[b]) hit = { lex: LEX[b] || [], ent: IX.E[b] || [], len: 1, k: b, suf: st[s].suf }; }
          if (!hit && /ترین$/.test(k)) { var adj = k.replace(/ترین$/, ''), dg = LEX[adj] && LEX[adj].filter(function (x) { return x.cls === 'DEG'; })[0]; if (dg) hit = { lex: [{ cls: 'SUP', val: dg.val }], ent: [], len: 1, k: k }; }
          if (!hit && k.length >= 5 && !/^[0-9]/.test(k)) {
            /* غلط تایپی: نزدیک‌ترین واژهٔ دادهٔ کاربر یا واژه‌نامه (تحمل ۱ تا طول ۶، ۲ بالاتر) */
            var tol = k.length <= 6 ? 1 : 2, best = null, bd = 9;
            Object.keys(IX.words).concat(Object.keys(LEX)).forEach(function (w) { if (w.length < 4) return; var d0 = dist(k, w); if (d0 < bd) { bd = d0; best = w; } });
            if (best && bd <= tol) { hit = { lex: LEX[best] || [], ent: IX.E[best] || [], len: 1, k: best, corrected: { from: toks[i].raw, to: best } }; corrections.push(hit.corrected); }
          }
        }
      }
      if (!hit) hit = { lex: [], ent: [], len: 1, k: toks[i].k, unknown: true };
      hit.start = i; hit.end = i + hit.len; hit.raw = toks.slice(i, i + hit.len).map(function (t) { return t.raw; }).join(' ');
      hit.span = [toks[i].start, toks[i + hit.len - 1].end];
      tags.push(hit); i += hit.len;
    }
    tags.forEach(function (t, j) { t.j = j; t.has = function (c) { return t.cls === c || (t.lex || []).some(function (x) { return x.cls === c; }); }; t.get = function (c) { if (t.cls === c) return t.val; var x = (t.lex || []).filter(function (y) { return y.cls === c; })[0]; return x ? x.val : undefined; }; });
    return { tags: tags, corrections: corrections };
  }

  /* ---------------- L2 + L3 ---------------- */
  /* ۲.۰ (مرحلهٔ E1): opts.tags = برچسب‌های L1 هم برگردانده شود (فقط برای L3 نسخهٔ ۲؛ خروجی نسخهٔ ۱ بی تغییر می‌ماند) */
  function parse(text, world, opts) {
    var R0 = parse1(text, world);
    if (opts && opts.tags && R0.__tagsRaw) R0.tags = R0.__tagsRaw.map(function (t) { return { raw: t.raw, k: t.k, suf: t.suf || '', cls: (t.lex || []).map(function (x) { return x.cls + ':' + x.val; }).concat(t.cls ? [t.cls + ':' + t.val] : []), ents: (t.ent || []).map(function (e) { return e.type + ':' + e.v; }), unknown: !!t.unknown, corrected: t.corrected || null, span: t.span }; });
    delete R0.__tagsRaw; return R0;
  }
  function parse1(text, world) {
    world = world || {};
    var OPEN = world.open || { y: 1405, m: 1 }, TODAY = world.today || { y: OPEN.y, m: OPEN.m, d: 1 };
    var IX = world.__ix || (world.__ix = buildEntityIndex(world));
    var toks = tokenize(text), T = tagTokens(toks, world, IX), tags = T.tags;
    var __tagsRaw = tags;
    var R = { v: VERSION, text: String(text == null ? '' : text), act: null, output: null, measure: null, tab: null, ents: [], amount: {}, limit: null, sort: null,
      time: null, group_by: null, meta: null, dependency: { kind: 'standalone', reasons: [] }, ref: null, ask: null, evidence: [], unresolved: [], corrections: T.corrections, numbers: [] };
    R.__tagsRaw = __tagsRaw;
    var ev = function (field, value, tg, rule) { R.evidence.push({ field: field, value: value, span: tg ? tg.span : null, text: tg ? tg.raw : null, rule: rule }); };
    var used = {};
    var has = function (c) { return tags.some(function (t) { return t.has(c); }); };
    var first = function (c) { return tags.filter(function (t) { return t.has(c); })[0]; };
    var metaKinds = [];

    /* --- L2: نقش اعداد --- */
    var times = [];
    var num = function (t) { return t && t.has('NUM') ? t.get('NUM') : null; };
    var moneyAt = function (j) { /* عدد در j با ضریب و واحد پول بعدش */
      var v = num(tags[j]); if (v == null) return null; var mult = 1, unit = false, e = j + 1;
      if (tags[e] && tags[e].has('MULT')) { mult = tags[e].get('MULT'); unit = true; e++; }
      if (tags[e] && tags[e].has('MONEYU')) { mult *= tags[e].get('MONEYU'); unit = true; e++; }
      return { v: Math.round(v * mult), unit: unit, end: e, mult: mult };
    };
    for (var j = 0; j < tags.length; j++) {
      var t = tags[j]; if (!t.has('NUM') || used[j]) continue;
      var n = num(t), nx = tags[j + 1], nx2 = tags[j + 2], pv = tags[j - 1], pv2 = tags[j - 2];
      /* سال کامل */
      if (t.digits && n >= 1300 && n <= 1500 && !(nx && (nx.has('MULT') || nx.has('MONEYU')))) { times.push({ kind: 'year', y: n, j: j, origin: 'explicit' }); used[j] = 1; ev('time', 'year:' + n, t, 'four_digit_year'); continue; }
      /* بازهٔ روز: NUM (تا|-) NUM ماه   |   از NUM تا NUM ماه */
      if (nx && nx.has('TO') && num(nx2) != null && tags[j + 3] && tags[j + 3].has('MONTH') && n >= 1 && n <= 31 && num(nx2) <= 31) {
        var mo = tags[j + 3].get('MONTH'), d1 = n, d2 = num(nx2);
        times.push({ kind: 'range', m1: mo, d1: d1, m2: mo, d2: d2, j: j, origin: 'explicit' }); [j, j + 1, j + 2, j + 3].forEach(function (x) { used[x] = 1; }); if (pv && pv.has('FROM')) used[j - 1] = 1;
        R.numbers.push({ value: d1, role: 'day' }, { value: d2, role: 'day' }); ev('time', 'days ' + d1 + '-' + d2 + '/' + mo, t, 'day_range_before_month'); j += 3; continue;
      }
      /* روز مشخص: NUM ماه */
      if (nx && nx.has('MONTH') && n >= 1 && n <= 31 && t.digits !== false) {
        times.push({ kind: 'range', m1: nx.get('MONTH'), d1: n, m2: nx.get('MONTH'), d2: n, j: j, origin: 'explicit' }); used[j] = used[j + 1] = 1; R.numbers.push({ value: n, role: 'day' }); ev('time', 'day ' + n + '/' + nx.get('MONTH'), t, 'day_before_month'); j++; continue;
      }
      /* N ماه/سال اخیر|گذشته|پیش */
      if (nx && (nx.has('MONW') || nx.has('YEARW')) && nx2 && nx2.has('SPANW')) {
        var unitM = nx.has('MONW'); if (nx2.get('SPANW') === 'recent') times.push({ kind: unitM ? 'last_n_months' : 'last_n_years', n: n, j: j, origin: 'relative_to_open' }); else times.push({ kind: unitM ? 'n_months_ago' : 'n_years_ago', n: n, j: j, origin: 'relative_to_open' });
        used[j] = used[j + 1] = used[j + 2] = 1; R.numbers.push({ value: n, role: unitM ? 'months' : 'years' }); ev('time', nx2.raw + ' ' + n, t, 'n_units_relative'); j += 2; continue;
      }
      /* مبلغ: عدد + ضریب/واحد پول؛ بازهٔ مبلغ «بین A تا/و B میلیون» */
      var mA = moneyAt(j);
      if (nx && (nx.has('TO') || (nx.k === 'و')) && num(nx2) != null) {
        var mB = moneyAt(j + 2);
        if (mB && mB.unit) { var lo = Math.round(n * mB.mult), hi = mB.v; R.amount.min = Math.min(lo, hi); R.amount.max = Math.max(lo, hi); for (var x = j; x < mB.end; x++) used[x] = 1; if (pv && (pv.has('BETWEEN') || pv.has('FROM'))) used[j - 1] = 1; R.numbers.push({ value: R.amount.min, role: 'amount_min' }, { value: R.amount.max, role: 'amount_max' }); ev('amount', 'between', t, 'amount_range_with_unit'); j = mB.end - 1; continue; }
      }
      var op = null, opT = null;
      [pv, pv2].forEach(function (p) { if (!op && p && p.has('CMPOP')) { op = p.get('CMPOP'); opT = p; } });
      if (!op && pv && pv.has('FROM') && pv2 && pv2.has('CMPOP')) { op = pv2.get('CMPOP'); opT = pv2; }
      var after = mA ? tags[mA.end] : null;
      if (!op && after && (after.has('MORE') || after.has('LESS')) && pv && pv.has('FROM')) { op = after.has('MORE') ? 'min' : 'max'; opT = after; }
      if (mA && (mA.unit || op)) {
        R.amount[op || 'eq'] = mA.v; for (var y = j; y < mA.end; y++) used[y] = 1; if (opT) used[opT.j] = 1;
        R.numbers.push({ value: mA.v, role: 'amount_' + (op || 'eq') }); ev('amount', (op || 'eq') + ':' + mA.v, t, mA.unit ? 'number_with_money_unit' : 'number_with_comparison'); j = mA.end - 1; continue;
      }
      /* تعداد: NUM تا | NUM تراکنش/مورد | NUM (خرج|خرید|درآمد) + صفت ترتیب */
      var isLimit = nx && (nx.has('TO') && !(nx2 && nx2.has('NUM'))) || (nx && nx.has('TXN')) || (nx && nx.has('TAB') && nx2 && (nx2.has('DEG') || nx2.has('SUP')));
      if (isLimit && n >= 1 && n <= 200) { R.limit = n; used[j] = 1; if (nx.has('TO')) used[j + 1] = 1; R.numbers.push({ value: n, role: 'count_limit' }); ev('limit', n, t, 'number_before_count_unit'); continue; }
      R.numbers.push({ value: n, role: 'unknown' }); R.unresolved.push({ kind: 'number_without_role', text: t.raw, span: t.span }); used[j] = 1;
    }
    /* «ردیف N»، «تراکنش N» بدون واحد: همان عدد بی‌نقش بالا */

    /* --- زمان واژگانی --- */
    tags.forEach(function (tg, k) {
      if (used[k]) return;
      if (tg.has('MONTH')) { var yr = null, nn = tags[k + 1]; if (nn && nn.has('NUM') && nn.digits && num(nn) >= 1300) { yr = num(nn); used[k + 1] = 1; } times.push({ kind: 'month_name', m: tg.get('MONTH'), y: yr, j: k, origin: 'explicit', ref: REF_SUF.test(tg.suf || '') }); used[k] = 1; ev('time', 'month:' + tg.get('MONTH'), tg, 'month_name'); }
      else if (tg.has('REL')) { var rv = tg.get('REL'); if (rv === 'ambiguous') R.unresolved.push({ kind: 'ambiguous_time', text: tg.raw, span: tg.span }); else times.push({ kind: rv, j: k, origin: rv === 'all' ? 'explicit' : 'relative_to_open' }); used[k] = 1; ev('time', rv, tg, 'relative_time_phrase'); }
    });

    /* --- موجودیت‌ها --- */
    var ents = [], debtCue = has('DEBT'), catMark = function (k) { return tags[k - 1] && tags[k - 1].has('CATW'); };
    tags.forEach(function (tg, k) {
      if (used[k] || !tg.ent || !tg.ent.length) return;
      var lexCls = (tg.lex || []).map(function (x) { return x.cls; }).filter(function (c) { return c !== 'STOP'; });
      var E = tg.ent.slice();
      /* واژهٔ کلیدی دامنه بر نام دستهٔ هم‌نام مقدم است مگر «دستهٔ …» گفته شود («قرض» دفتر قرض است، نه دستهٔ «قرض») */
      if (lexCls.length && !catMark(k)) { E = E.filter(function (e) { return e.type === 'project' || e.type === 'person' || (e.type === 'account' && (e.part !== 'name' || (tags[k - 1] && tags[k - 1].has('ACCW')))); }); if (!E.length) return; }
      var pri = { person: 5, project: 5, account: 4, category: 3, row_term: 1 };
      E.sort(function (a, b) { return (pri[b.type] - pri[a.type]) || ((b.phrase ? 1 : 0) - (a.phrase ? 1 : 0)) || ((a.partial ? 1 : 0) - (b.partial ? 1 : 0)); });
      var e0 = E[0];
      if (e0.type === 'account' && e0.part === 'name' && !(tags[k - 1] && tags[k - 1].has('ACCW')) && E.some(function (e) { return e.type === 'row_term'; })) e0 = E.filter(function (e) { return e.type === 'row_term'; })[0];
      if (e0.type === 'account' && e0.part === 'digits' && !(tags[k - 1] && tags[k - 1].has('ACCW'))) return;
      ents.push({ type: e0.type, v: e0.v, j: k, alt: E.slice(1).map(function (e) { return e.type + ':' + e.v; }) }); used[k] = 1; ev('entity', e0.type + ':' + e0.v, tg, 'entity_lexicon' + (tg.corrected ? '+typo' : ''));
      if (tags[k - 1] && (tags[k - 1].has('ACCW') || tags[k - 1].has('PROJW') || tags[k - 1].has('CATW'))) used[k - 1] = 1;
    });

    /* --- نشانه‌ها --- */
    var tabs = [], meas = null, sup = null, deg = null, out = {}, cmp = false, grp = null, ordinal = null, refs = [], corr = false;
    tags.forEach(function (tg, k) {
      if (used[k]) return;
      var refSuf = REF_SUF.test(tg.suf || '');
      if (tg.has('TAB')) { tabs.push(tg.get('TAB')); if (refSuf) refs.push('anaphor:' + tg.raw); }
      if (tg.has('MEAS')) { meas = meas || tg.get('MEAS'); if (refSuf) refs.push('anaphor:' + tg.raw); }
      if (tg.has('CHAND')) { var nxx = tags[k + 1]; if (nxx && (nxx.has('TXN') || nxx.has('TO'))) meas = meas || 'count'; else if (nxx && nxx.has('MONEYU')) meas = meas || 'sum'; else meas = meas || 'sum_or_count'; }
      if (tg.has('SUP')) { sup = sup || tg.get('SUP'); if (refSuf) refs.push('anaphor:' + tg.raw); }
      if (tg.has('DEG')) deg = deg || tg.get('DEG');
      if (tg.has('OUT')) { out[tg.get('OUT')] = true; if (refSuf) refs.push('anaphor:' + tg.raw); }
      if (tg.has('CMPW')) { cmp = true; if (refSuf || /ش$/.test(tg.k)) refs.push('anaphor:' + tg.raw); }
      if (tg.has('GRPW')) { var dim = tags[k + 1]; grp = dim && dim.has('DAYW') ? 'day' : dim && dim.has('MONW') ? 'month' : 'category'; }
      if (tg.has('CATW') && tags.some(function (q) { return q.has('QW') || q.has('SUP') || q.has('MORE'); })) grp = grp || 'category';
      if (tg.has('ORD')) { ordinal = tg.get('ORD'); refs.push('ordinal:' + tg.raw); }
      if (tg.has('REF')) refs.push('demonstrative:' + tg.raw);
      if (tg.has('CORR') || (tg.has('QW') && tg.get('QW') === 'why' && tags[k + 1] && /رفتی|گفتی|کردی|فهمیدی/.test(tags[k + 1].raw))) corr = true;
      if (tg.has('META')) metaKinds.push(tg.get('META'));
    });
    times.forEach(function (tm) { if (tm.ref) refs.push('anaphor:month'); });
    var qw = tags.filter(function (q) { return q.has('QW'); }).map(function (q) { return q.get('QW'); });
    var lastTag = tags[tags.length - 1], tailQ = lastTag && lastTag.has('QW') && /^(what|how)$/.test(lastTag.get('QW'));
    if (tags.some(function (q) { return q.has('QW') && q.get('QW') === 'where'; }) && tags.some(function (q) { return /^(رفته|رفت|میره|میرود|رفتن)$/.test(q.raw); }) && (has('MONEY') || tabs.length)) grp = grp || 'category';
    var unknownWords = tags.filter(function (q, k) { return !used[k] && q.unknown && !/^[0-9]/.test(q.k); });

    /* --- act --- */
    var onlyCue = has('ONLY'), alsoCue = has('ALSO'), save = has('SAVE') && (has('MONEY') || qw.indexOf('how') >= 0 || /(کنم|بذارم|بزارم|دارم)/.test(R.text)) , lessSpend = has('LESS') && tabs.indexOf('expense') >= 0 && qw.indexOf('how') >= 0;
    var moneyCollect = has('MONEY') && qw.indexOf('how') >= 0 && /(جمع|کنار|نگه)/.test(normChar(R.text));
    /* «چقدر/چنده/بیشترین» شکل پرسش‌اند نه موضوع مالی؛ فقط کنار یک موضوع یا بازه مالی‌اند («ساعت چنده؟» مالی نیست) */
    var subj = tabs.length || has('TXN') || ents.length || has('MONEY') || times.length;
    var fin = tabs.length || has('TXN') || (subj && (meas || sup)) || ents.length || Object.keys(R.amount).length || R.limit || has('DEBT') || has('PROJW') || save || has('BUDGET') || grp || cmp || out.chart || ordinal || (out.list && (times.length || ents.length));
    var oos = tags.some(function (q) { return q.has('OOS'); }) || (has('PRICE') && has('MKT')) || (has('MKT') && qw.length && !ents.length && !tabs.length);
    var chatK = tags.filter(function (q) { return q.has('CHAT'); }).map(function (q) { return q.get('CHAT'); });
    var helpQ = has('HELPW') && (has('ABLE') || qw.length) && !tabs.length && !ents.length;
    if (oos && !(tabs.length || has('TXN') || ents.some(function (e) { return e.type !== 'row_term'; }))) { R.act = 'refuse'; R.ask = { reason: 'out_of_domain' }; ev('act', 'refuse', null, 'out_of_domain_lexicon'); return finish(R); }
    if (!fin && (metaKinds.length || (has('TODAY') && qw.length))) {
      R.act = 'meta'; var mk = metaKinds;
      R.meta = mk.indexOf('greg') >= 0 ? 'gregorian' : (mk.indexOf('time') >= 0 && mk.indexOf('date') >= 0) ? 'datetime' : mk.indexOf('weekday') >= 0 || (has('TODAY') && /روزی|روزه|شنبه/.test(R.text)) ? 'weekday' : mk.indexOf('time') >= 0 ? 'time' : 'date';
      ev('act', 'meta:' + R.meta, null, 'meta_lexicon'); return finish(R);
    }
    if (!fin && helpQ) { R.act = 'meta'; R.meta = 'help'; ev('act', 'meta:help', null, 'capability_question'); return finish(R); }
    if (!fin && (chatK.length || has('ABLE'))) { R.act = 'chat'; ev('act', 'chat:' + (chatK[0] || 'ability'), null, 'chat_lexicon'); return finish(R); }
    if (moneyCollect || save || lessSpend) { R.act = 'query'; R.output = 'advice'; R.time = timeOf([], 'flow'); ev('output', 'advice', null, 'saving_or_reduce_question'); return finish(R); }
    if (has('BUDGET')) { R.act = 'query'; R.output = 'budget'; R.time = timeOf([], 'flow'); ev('output', 'budget', null, 'budget_word'); return finish(R); }

    /* --- وابستگی به گفتگو (L3 فقط علامت می‌زند؛ حل آن کار L4 است) --- */
    if (corr) {
      /* اعتراض («قرض چرا رفتی؟ تنخواه»): واژه‌ای که رد شده برداشت نیست؛ فقط نوع موجودیتی که کاربر می‌گوید (تنخواه/شخص/…) راهنمای L4 است */
      refs.push('correction');
      R.correction = { rejected: tags.filter(function (q) { return q.has('DEBT') || q.has('TAB') || q.has('OUT'); }).map(function (q) { return q.raw; }), hint: has('PROJW') ? 'project' : ents[0] ? ents[0].type : null };
      R.act = 'query'; R.output = null; R.dependency = { kind: 'needs_context', reasons: refs }; R.time = null; return finish(R);
    }
    var noSubject = !tabs.length && !has('TXN') && !ents.length && !has('DEBT') && !has('PROJW');
    if (!fin && !times.length && !refs.length) {
      if (unknownWords.length || !tags.length) { R.act = 'ask'; R.ask = { reason: 'not_understood' }; R.unresolved = R.unresolved.concat(unknownWords.map(function (q) { return { kind: 'unknown_word', text: q.raw, span: q.span }; })); return finish(R); }
    }
    if (noSubject && (times.length || onlyCue || alsoCue) && !meas && !sup && !grp && !out.list) refs.push('incomplete:no_subject');
    var domainCue = meas || sup || grp || out.chart || out.list || cmp || has('DEBT') || has('BAL') || has('BUDGET') || save || (has('MONEY') && has('BAL'));
    if (tailQ && !domainCue && !tabs.length && !has('TXN')) refs.push('incomplete:tail_question');
    /* «X چی؟» با نوع («درآمدش چی؟»): نوع تازه روی همان پرسش قبلی؛ عملیات از پیام قبل می‌آید */
    if (tailQ && !domainCue && tabs.length && refs.some(function (r) { return /^anaphor/.test(r); })) refs.push('incomplete:tab_switch');
    if (onlyCue && !times.length && !meas) refs.push('incomplete:refine');
    /* سیاست (تصمیم کاربر، مرحلهٔ C): «فقط …» بی موضوع تازه، ادامهٔ صریح همان درخواست است («فقط آبان» = همان پرسش، محدود به آبان) */
    if (onlyCue && noSubject && !meas && !sup && !grp) refs.push('refine:only');

    /* --- output و measure --- */
    R.act = 'query';
    var tSet = times.filter(function (tm) { return tm.kind !== 'all'; });
    var distinctT = []; tSet.forEach(function (tm) { var s = JSON.stringify([tm.kind, tm.m || tm.m1, tm.y, tm.d1, tm.d2, tm.n]); if (distinctT.indexOf(s) < 0) distinctT.push(s); });
    var orCmp = has('OR') && has('MORE') && distinctT.length >= 2, whichMore = qw.indexOf('which') >= 0 && has('MORE') && distinctT.length >= 2;
    var projEnt = ents.filter(function (e) { return e.type === 'project'; })[0], personEnt = ents.filter(function (e) { return e.type === 'person'; })[0];
    if (cmp || orCmp || whichMore) { R.output = 'compare'; ev('output', 'compare', first('CMPW') || first('OR'), cmp ? 'comparison_word' : 'which_more_of_two_periods'); }
    else if (distinctT.length >= 2) { R.act = 'ask'; R.ask = { reason: 'two_periods' }; ev('act', 'ask', null, 'two_periods_without_comparison'); }
    else if (has('DEBT') && !projEnt) { R.output = 'debt'; }
    else if (projEnt && (has('DEBT') || has('BAL') || (has('ACCW') && qw.indexOf('how') >= 0) || (has('MONEY') && qw.indexOf('how') >= 0))) { R.output = 'balance'; }
    else if (has('PROJW') && !projEnt && (qw.length || out.list || meas === 'count' || meas === 'sum_or_count')) { R.output = 'projects'; }
    else if (ordinal) { R.output = 'row'; R.idx = ordinal; }
    else if (grp === 'category' || (grp && !out.chart)) { R.output = 'ranking'; R.measure = 'top_group'; R.group_by = 'category'; }
    else if (out.chart) { R.output = 'chart'; if (grp === 'day' || grp === 'month') R.group_by = grp; }
    else if (R.limit) { R.output = 'list'; R.measure = 'list'; }
    else if (sup === 'max' || sup === 'min') { R.output = 'number'; R.measure = sup; }
    else if (meas === 'count' || meas === 'avg' || meas === 'sum') { R.output = 'number'; R.measure = meas; }
    else if (meas === 'sum_or_count') { R.output = 'number'; R.measure = has('TXN') ? 'count' : 'sum'; }
    else if (out.list || (tags.some(function (q, k) { return q.has('QW') && q.get('QW') === 'what' && k < tags.length - 1; }) && tabs.length && !meas) || qw.indexOf('which') >= 0 || Object.keys(R.amount).length || (has('TXN') && !meas) || tags.some(function (q, k) { return !used[k] && q.has('TAB') && /(ها|های|ای|ا|هام|امو)$/.test(q.suf || ''); })) { R.output = 'list'; R.measure = 'list'; }
    else if (!noSubject) { R.output = 'number'; R.measure = 'sum'; ev('measure', 'sum', null, 'default_amount_question'); }
    var incomplete = refs.some(function (r) { return /^incomplete/.test(r); }), ownCue = meas || sup || grp || out.chart || out.list || cmp || R.limit || ordinal || has('DEBT') || has('BAL') || (has('PROJW') && !projEnt);
    if (incomplete && !ownCue) { R.output = null; R.measure = null; ev('output', null, null, 'incomplete_left_for_context'); }
    if (R.output === 'list') { R.sort = sup === 'max' || deg === 'max' ? 'amountDesc' : sup === 'min' || deg === 'min' ? 'amountAsc' : sup === 'recent' ? 'dateDesc' : sup === 'first' ? 'dateAsc' : null; }
    if (R.output === 'number' && (sup === 'max' || sup === 'min') && R.limit) { R.output = 'list'; R.measure = 'list'; R.sort = sup === 'max' ? 'amountDesc' : 'amountAsc'; }
    if (R.output === 'number' && R.measure === 'sum' && R.limit && refs.length) { R.sort = 'amountDesc'; }

    /* --- tab --- */
    var tu = tabs.filter(function (x, i) { return tabs.indexOf(x) === i; });
    R.tab = tu.length === 1 ? tu[0] : null;
    /* دسته‌ها (پیش‌فرض و ساخت کاربر) دستهٔ هزینه‌اند؛ نوع از نوعِ موجودیت برمی‌آید */
    if (!R.tab && !tu.length && ents.some(function (e) { return e.type === 'category'; })) { R.tab = 'expense'; ev('tab', 'expense', null, 'category_entity_is_expense'); }
    if (R.output === 'chart' && !R.tab && !refs.length) R.tab = 'expense';
    if (R.output === 'ranking') R.tab = R.tab || 'expense';
    if (R.output === 'number' && (R.measure === 'max' || R.measure === 'min') && !R.tab && !has('TXN') && !has('MONEY') && !refs.length && !ents.length) R.tab = null;

    /* --- موجودیت‌ها در Request --- */
    R.ents = ents.filter(function (e) { return !(R.output === 'debt' && e.type !== 'person') && !(R.output === 'balance' && e.type !== 'project'); }).map(function (e) { return { type: e.type, v: e.v, alt: e.alt }; });
    /* واژهٔ ناشناخته کنار نشانهٔ مالی = نام ردیف (شاید در داده نباشد؛ تطبیق با داده کار لایهٔ بعد است) */
    if (R.act === 'query' && /^(number|list|chart|compare)$/.test(R.output || '')) unknownWords.forEach(function (q) { if (q.k.length >= 2) { R.ents.push({ type: 'row_term', v: normChar(q.raw), alt: [], unseen: true }); ev('entity', 'row_term:' + q.raw, q, 'unknown_word_in_financial_frame'); } });
    else unknownWords.forEach(function (q) { R.unresolved.push({ kind: 'unknown_word', text: q.raw, span: q.span }); });

    /* --- زمان --- */
    var stock = /^(debt|balance|projects)$/.test(R.output || '');
    R.time = R.output === 'compare' ? { kind: 'compare', a: resolveOne(tSet[0]), b: resolveOne(tSet[1]), origin: 'explicit' } : timeOf(times, stock ? 'stock' : 'flow');
    if (R.output === 'compare' && (!R.time.a || !R.time.b)) { refs.push('incomplete:compare_one_period'); R.time = { kind: 'compare', a: resolveOne(tSet[0]) || null, b: null, origin: 'partial' }; }

    /* --- ابهام: عدد بی‌نقش و زمان دوپهلو --- */
    if (R.unresolved.some(function (u) { return u.kind === 'ambiguous_time'; })) { R.act = 'ask'; R.ask = { reason: 'ambiguous_time' }; }
    else if (R.unresolved.some(function (u) { return u.kind === 'number_without_role'; }) && R.act === 'query') { R.act = 'ask'; R.ask = { reason: 'number_without_role' }; }
    if (refs.length) R.dependency = { kind: 'needs_context', reasons: refs };
    if (R.act === 'query' && !R.output) { if (refs.length) R.output = null; else { R.act = 'ask'; R.ask = { reason: 'not_understood' }; } }
    return finish(R);

    function resolveOne(tm) {
      if (!tm) return null;
      var add = function (y, m, k) { var i0 = y * 12 + (m - 1) + k; return { y: Math.floor(i0 / 12), m: i0 % 12 + 1 }; };
      var yearFor = function (m) { return m <= TODAY.m ? TODAY.y : TODAY.y - 1; };
      if (tm.kind === 'month_name') return { kind: 'month', y: tm.y || yearFor(tm.m), m: tm.m, origin: tm.origin };
      if (tm.kind === 'this_month') return { kind: 'month', y: OPEN.y, m: OPEN.m, origin: 'relative_to_open' };
      if (tm.kind === 'prev_month') { var p = add(OPEN.y, OPEN.m, -1); return { kind: 'month', y: p.y, m: p.m, origin: 'relative_to_open' }; }
      if (tm.kind === 'n_months_ago') { var q = add(OPEN.y, OPEN.m, -tm.n); return { kind: 'month', y: q.y, m: q.m, origin: 'relative_to_open' }; }
      if (tm.kind === 'last_n_months') { var s = add(OPEN.y, OPEN.m, -(tm.n - 1)); return { kind: 'range', from: { y: s.y, m: s.m, d: 1 }, to: { y: OPEN.y, m: OPEN.m, d: 31 }, origin: 'relative_to_open' }; }
      if (tm.kind === 'this_year') return { kind: 'year', y: OPEN.y, origin: 'relative_to_open' };
      if (tm.kind === 'prev_year') return { kind: 'year', y: OPEN.y - 1, origin: 'relative_to_open' };
      if (tm.kind === 'year') return { kind: 'year', y: tm.y, origin: 'explicit' };
      if (tm.kind === 'range') { var yy = yearFor(tm.m1); return { kind: 'range', from: { y: yy, m: tm.m1, d: tm.d1 }, to: { y: yearFor(tm.m2), m: tm.m2, d: tm.d2 }, origin: 'explicit' }; }
      if (tm.kind === 'all') return { kind: 'all', origin: 'explicit' };
      return null;
    }
    function timeOf(list, mode) {
      var exp = list.filter(function (tm) { return tm.kind !== 'all'; }), all = list.some(function (tm) { return tm.kind === 'all'; });
      if (exp.length) { var r = resolveOne(exp[0]); if (exp[0].kind === 'year' && list.some(function (tm) { return tm.kind === 'month_name'; })) r = resolveOne(list.filter(function (tm) { return tm.kind === 'month_name'; })[0]); return r; }
      if (all || mode === 'stock') return { kind: 'all', origin: all ? 'explicit' : 'default_stock' };
      return { kind: 'month', y: OPEN.y, m: OPEN.m, origin: 'default_open_month' };
    }
  }
  function finish(R) {
    if (R.act !== 'query') { R.output = R.output || null; }
    if (R.act === 'query' && !R.time) R.time = { kind: 'month', y: 0, m: 0, origin: 'none' };
    return R;
  }

  /* world از خود نرم‌افزار، فقط‌خواندنی (برای اجرای سایه کنار موتور فعلی) */
  function worldFromApp() {
    var w = { projects: [], persons: [], accounts: [], descriptions: [], categoryLabels: {}, customCategories: [], open: null, today: null };
    try { (loadFinancialSubjects() || []).forEach(function (s) { if (s && s.name) w.projects.push(String(s.name)); }); } catch (e) {}
    try { w.persons = (ledgerPeopleList() || []).slice(); } catch (e) {}
    var acc = {}, ds = {}, dt = {};
    try { iterAllPeriodData(function (pd) { ['expense', 'income'].forEach(function (tab) { ((pd && pd[tab] && pd[tab].sections) || []).forEach(function (sec) { (sec.rows || []).forEach(function (r) { if (!r || r.deletedAt) return; if (r.account) acc[String(r.account)] = 1; if (r.desc) { ds[String(r.desc)] = 1; (dt[tab] = dt[tab] || {})[String(r.desc)] = 1; } }); }); }); }); } catch (e) {}
    try { (selectedBankAccounts || []).forEach(function (a) { if (a && a.label) acc[String(a.label)] = 1; }); } catch (e) {}
    w.accounts = Object.keys(acc); w.descriptions = Object.keys(ds); w.descriptionsByTab = { expense: Object.keys(dt.expense || {}), income: Object.keys(dt.income || {}) };
    try { w.categoryLabels = Object.assign({}, HK_ASST_CAT_LABELS); delete w.categoryLabels.rent; /* ۴.۳: «اجاره» تنها هم‌نام ردیف درآمد/هزینه است؛ فقط «دستهٔ اجاره» نام دسته است */ } catch (e) {}
    try { w.customCategories = (JSON.parse(localStorage.getItem(STORAGE_KEY + '_catCustom') || '[]') || []).filter(function (c) { return c && c.id && c.label; }).map(function (c) { return { id: String(c.id), label: String(c.label) }; }); } catch (e) {}
    try { w.open = { y: currentYear, m: currentMonth }; } catch (e) {}
    try { var g = getTodayPersian(); w.today = { y: g.y, m: g.m, d: g.d }; } catch (e) { w.today = w.open; }
    return w;
  }
  /* آیا نام ردیف در این نوع تراکنش ردیفی دارد؟ (فقط از world؛ برای تصمیم ابهام در L4) */
  function termInTab(world, term, tab) { var IX = world.__ix || (world.__ix = buildEntityIndex(world)); var ks = normChar(term).split(/\s+/).map(key); return ks.every(function (k) { return IX.tabsOf[k] && IX.tabsOf[k][tab]; }); }
  root.HKNLU = { version: VERSION, parse: parse, tokenize: tokenize, worldFromApp: worldFromApp, termInTab: termInTab, _key: key };
})(typeof window !== 'undefined' ? window : this);
