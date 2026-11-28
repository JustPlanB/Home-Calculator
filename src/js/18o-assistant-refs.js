    /* ===== ۱.۴.۵۱: ارجاع به نتیجهٔ قبلی و تحلیل «چرا» =====
       گفتگو فقط «آخرین پرسش» را به یاد نمی‌آورد؛ «آخرین نتیجه» (فهرست ردیف‌های نمایش‌داده‌شده با شناسهٔ پایدار) هم نگه داشته می‌شود تا:
       • «لیستشون رو می‌خوام» / «نشونم بده کدوم خرجا بودن» / «خود ردیف‌ها» ← همان شرط‌های پاسخ قبلی، این بار فهرست ردیف‌ها؛
       • «دومی رو باز کن» / «آخری چیه؟» ← همان ردیف از فهرست قبلی (با شناسه، نه شماره‌ٔ آرایه)؛
       • «بیشترش مال چی بود؟» ← تفکیک همان نتیجه بر اساس دسته (یا بزرگ‌ترین ردیف)؛
       • «قبلی چقدر بود؟» ← همان پرسش برای دورهٔ قبلی؛
       • «چرا اینقدر زیاد شده؟» ← مقایسهٔ همان بازه با دورهٔ قبل و سهم هر دسته در تغییر (ابزار قطعی insights.why).
       بدون زمینه یا وقتی پیام موضوع تازه دارد، هیچ‌کدام فعال نمی‌شود (پرسش تازه، زمینهٔ نامرتبط نمی‌گیرد). همه فقط‌خواندنی‌اند. */
    var _hkAsstLastList = null;      /* { items: [ردیف عمومی با id], tool, args, at } */
    function hkAsstListSave(reply) {
      try {
        if (_hkAsstDry || !reply || reply.kind !== 'result') return;
        var d = reply.data || {};
        if (d.items && d.items.length && /^transactions\.search$/.test(reply.tool || '')) _hkAsstLastList = { items: d.items.slice(0, 50), tool: reply.tool, args: (reply.cmd && reply.cmd.args) || null, at: Date.now() };
        else if ((reply.tool === 'transactions.get' && d.found) || (reply.tool === 'insights.row' && d.row)) _hkAsstLastList = { items: [d.item || d.row], tool: reply.tool, args: null, at: Date.now() };
      } catch (e) {}
    }
    function hkAsstListValid() { return !!(_hkAsstLastList && Date.now() - _hkAsstLastList.at <= 900000); }
    var HK_ASST_ORD = { 'اول': 1, 'اولی': 1, 'اولین': 1, 'یکمی': 1, 'دوم': 2, 'دومی': 2, 'دومین': 2, 'سوم': 3, 'سومی': 3, 'سومین': 3, 'چهارم': 4, 'چهارمی': 4, 'چهارمین': 4, 'پنجم': 5, 'پنجمی': 5, 'پنجمین': 5, 'ششم': 6, 'ششمی': 6, 'هفتم': 7, 'هفتمی': 7, 'هشتم': 8, 'هشتمی': 8, 'نهم': 9, 'نهمی': 9, 'دهم': 10, 'دهمی': 10 };
    /* واژه‌هایی که «محتوا» نیستند (فعل، ضمیر، پرکننده)؛ اگر پیام جز این‌ها چیزی نداشته باشد، به نتیجهٔ قبلی اشاره دارد */
    var HK_ASST_REF_FILL = ' رو را هم همه همشون همه‌شون همشو کل کلش خودشون خود خوده ردیف ردیفا ردیفها ردیف‌ها تراکنش تراکنشا تراکنشها تراکنش‌ها مورد موردا موارد اون اونا اونها اینا اینها همونا همینا همان آن این ها هاش هاشو شون شو ش لیست لیستش لیستشون فهرست فهرستش فهرستشون نشون نشونم نشونمون بده بدین بدید ببینم ببینیم میخوام می‌خوام می خوام میخواستم بگو بگین بنویس کدوم کدوما کدومها کدام کدامها بودن بود هستن چیا چی جزئیات جزئیاتش ریز ریزش ریزشون خرج خرجا خرجها خرج‌ها هزینه هزینه‌ها هزینه ها هزینها درآمد درآمدا درآمدها درامد لطفا لطفاً حالا خب پس ';
    function hkAsstRefOnly(T, extra) {
      var ws = T.replace(/[،,.؟?!:؛]/g, ' ').split(' ').filter(Boolean), allow = HK_ASST_REF_FILL + ' ' + (extra || '') + ' ';
      return ws.every(function (w) { return allow.indexOf(' ' + w + ' ') >= 0; });
    }
    function hkAsstRefCtx() { var L = _hkAsstCtx; return (L && Date.now() - L.at <= 900000 && /^transactions\.(aggregate|search|group)$/.test(L.tool)) ? L : null; }
    function hkAsstRefPlain(args) { var A = Object.assign({}, args || {}); ['sort', 'limit', 'by'].forEach(function (k) { delete A[k]; }); return A; }
    /* T: متن نرمال‌شدهٔ پرسش؛ خروجی: فرمان (یا پاسخ مستقیم) یا null */
    function hkAsstRefIntent(T) {
      try {
        var L = hkAsstRefCtx(), tool = function (name, args, explain, understood) { return { tool: name, args: args, explain: explain || '', understood: understood || '', followUps: [], corrections: [], chipRaw: true, memory: true, refIntent: true }; };
        /* ۱) ردیف nام فهرست قبلی */
        var om = /(^| )(اولی|اولین|دومی|دومین|سومی|سومین|چهارمی|چهارمین|پنجمی|پنجمین|ششمی|هفتمی|هشتمی|نهمی|دهمی|آخری|آخرین|اخری)( |$)|(^| )(ردیف|مورد|شماره|تراکنش) ([0-9]+)( |$)/.exec(T);
        if (om && hkAsstListValid() && hkAsstRefOnly(T.replace(om[0], ' '), 'باز بازش کن بکن برو ببر ببرم ببرمت چیه چی کدومه کدوم یکی ردیفش جدولش توی تو جدول')) {
          var list = _hkAsstLastList.items, n = om[6] ? parseInt(om[6], 10) : (/آخر|اخر/.test(om[2] || '') ? list.length : HK_ASST_ORD[om[2]]);
          var it = list[n - 1];
          if (!it) return { why: 'ref_out_of_range', ask: 'فهرست قبلی ' + toPersianDigits(String(list.length)) + ' ردیف داشت؛ ردیف ' + toPersianDigits(String(n)) + ' نیست.', final: true, understood: '', corrections: [], suggestions: [], decision: 'ask' };
          var open = /(باز|برو|ببر|جدول)/.test(T);
          if (open) { try { hkAsstOpenTarget({ type: 'row', item: it }); } catch (eO) {} }
          var o = tool('transactions.get', { id: it.id }, 'row', 'ردیف ' + toPersianDigits(String(n)) + ' فهرست قبلی');
          o.refOpen = open; return o;
        }
        if (!L) return null;
        var A = hkAsstRefPlain(L.args);
        /* ۲) فهرست ردیف‌های همان پاسخ */
        var wantsList = /(^| )(لیست|لیستش|لیستشون|فهرست|فهرستش|فهرستشون|ریزش|ریزشون|جزئیات|جزئیاتش|خود ردیف|خود تراکنش|ردیف‌هاش|ردیفهاش|ردیفاش)( |$)|(نشون(م)? بده|ببینم|ببینیم).*(کدوم|کدام|چیا|چی بود|ردیف|تراکنش|خرجا|اونا|همونا|همینا)|(کدوم|کدام|چیا)(ها|ا)? (بودن|بود|هستن)/.test(T);
        if (wantsList && hkAsstRefOnly(T)) return tool('transactions.search', Object.assign(A, { sort: 'amountDesc', limit: 20 }), 'list', 'ردیف‌های همان پاسخ قبلی');
        /* ۳) «بیشترش مال چی بود؟» = سهم دسته‌ها؛ «بیشترش کدوم بود؟» = بزرگ‌ترین ردیف */
        var most = /(^| )(بیشترش|بیشتریش|عمده‌ش|عمدش|بیشترشون|اکثرش|بیشتر پولش|بیشترین سهمش)( |$)/.test(T);
        if (most && hkAsstRefOnly(T, 'بیشترش بیشتریش عمده‌ش عمدش بیشترشون اکثرش بیشتر پولش بیشترین سهمش مال سر بابت برای واسه کجا کجاها رفت رفته دسته دسته‌ای کدوم چه')) {
          if (/(مال|سر|بابت|برای|واسه|کجا|دسته|رفت|رفته)/.test(T)) return tool('transactions.group', Object.assign(A, { by: (A.tab === 'income' ? 'section' : 'category') }), 'group', 'تفکیک همان پاسخ قبلی بر اساس ' + (A.tab === 'income' ? 'بخش' : 'دسته'));
          return tool('transactions.search', Object.assign(A, { sort: 'amountDesc', limit: 1 }), 'max', 'بزرگ‌ترین ردیف همان پاسخ قبلی');
        }
        /* ۴) «قبلی چقدر بود؟» / «قبلیش؟» = همان پرسش برای دورهٔ قبل */
        if (/(^| )(قبلی|قبلیش|قبلیه|قبلیو)( |$)/.test(T) && hkAsstRefOnly(T, 'قبلی قبلیش قبلیه قبلیو چقدر چقد چند چنده چقدره بود بوده شد شده')) {
          if (A.month && A.year) { var pm = A.month - 1, py = A.year; if (pm < 1) { pm = 12; py--; } A.month = pm; A.year = py; }
          else if (A.year && !A.month) A.year = A.year - 1;
          else return { why: 'missing_scope', ask: 'منظورت از «قبلی» کدوم دوره است؟ مثلاً «ماه قبل» یا «پارسال».', final: true, understood: '', corrections: [], suggestions: ['ماه قبل چی؟', 'پارسال چی؟'], chipRaw: true, decision: 'ask' };
          return tool(L.tool === 'transactions.group' ? 'transactions.aggregate' : L.tool, A, L.explain || 'sum', 'همان پرسش برای دورهٔ قبل');
        }
        /* ۵) «چرا اینقدر زیاد/کم شده؟» */
        if (/(^| )(چرا|چطور شد|علتش|دلیلش|علت|دلیل)( |$)/.test(T) && /(زیاد|کم|بیشتر|کمتر|بالا|پایین|اینقدر|انقدر|اینهمه|این همه|شده|رفته)/.test(T) && hkAsstRefOnly(T, 'چرا چطور شد علتش دلیلش علت دلیل زیاد کم بیشتر کمتر بالا پایین اینقدر انقدر اینهمه این همه شده رفته رفت چیه بوده'))
          return tool('insights.why', { tab: A.tab || 'expense', year: A.year, month: A.month, dateFrom: A.dateFrom, dateTo: A.dateTo, context: A.context }, 'why', 'علت تغییر نسبت به دورهٔ قبل');
      } catch (e) {}
      return null;
    }
    /* ---------- ابزار قطعی: «چرا تغییر کرد؟» (مقایسهٔ دورهٔ پرسش با دورهٔ قبلش، به تفکیک دسته) ---------- */
    HK_ASST_TOOLS['insights.why'] = {
      readOnly: true, args: ['tab', 'year', 'month', 'dateFrom', 'dateTo', 'context'],
      run: function (a) {
        var cy = hkAsstCY(), cm = hkAsstCM(), y = a.year || cy, m = a.month || (a.year ? null : cm);
        if (!m) return { ok: false, reason: 'need_month' };
        var py = y, pm = m - 1; if (pm < 1) { pm = 12; py--; }
        var tab = a.tab === 'income' ? 'income' : 'expense', R = hkAsstRows();
        var cur = hkAsstFilter(R, { tab: tab, year: y, month: m, context: a.context }), prev = hkAsstFilter(R, { tab: tab, year: py, month: pm, context: a.context });
        var key = function (r) { return tab === 'income' ? (r.desc || '—') : (hkAsstCatOf(r) || 'other'); }, lbl = function (k) { return tab === 'income' ? k : (HK_ASST_CAT_LABELS[k] || (k === 'other' ? 'بی‌دسته' : k)); };
        var g = {}; cur.forEach(function (r) { var k = key(r); (g[k] = g[k] || { cur: 0, prev: 0, n: 0 }).cur += r.amount; g[k].n++; }); prev.forEach(function (r) { var k = key(r); (g[k] = g[k] || { cur: 0, prev: 0, n: 0 }).prev += r.amount; });
        var sc = hkAsstSum(cur), sp = hkAsstSum(prev), diff = sc - sp;
        var parts = Object.keys(g).map(function (k) { return { key: k, label: lbl(k), cur: g[k].cur, prev: g[k].prev, delta: g[k].cur - g[k].prev }; }).filter(function (p) { return p.delta !== 0; });
        parts.sort(function (x, z) { return diff >= 0 ? z.delta - x.delta : x.delta - z.delta; });
        var big = cur.slice().sort(function (x, z) { return z.amount - x.amount; })[0] || null;
        return { ok: true, tab: tab, cur: { y: y, m: m, sum: sc, count: cur.length }, prev: { y: py, m: pm, sum: sp, count: prev.length }, diff: diff, drivers: parts.slice(0, 3), biggest: big ? hkAsstPublic(big) : null, partial: y === cy && m === cm };
      }
    };
    function hkAsstWhyText(res) {
      if (!res || !res.ok) return 'برای «چرا» یک ماه مشخص لازم است؛ مثلاً «خرج این ماه چرا زیاد شده؟».';
      var M = function (v) { return hkAsstMoney(Math.abs(v)); }, ml = function (p) { return hkAsstMonthLabel(p.y, p.m); }, kind = res.tab === 'income' ? 'درآمدت' : 'خرجت';
      if (!res.prev.count && !res.cur.count) return 'برای ' + ml(res.cur) + ' و ماه قبلش ردیفی ثبت نشده؛ چیزی برای مقایسه نیست.';
      if (!res.prev.count) return 'برای ' + ml(res.prev) + ' ردیفی ثبت نشده، پس نمی‌تونم بگم نسبت به قبل چرا تغییر کرده. ' + kind + ' در ' + ml(res.cur) + ' ' + M(res.cur.sum) + ' است.';
      var L = [];
      if (res.diff === 0) L.push(kind + ' در ' + ml(res.cur) + ' با ' + ml(res.prev) + ' برابر است (' + M(res.cur.sum) + ').');
      else L.push(kind + ' در ' + ml(res.cur) + ' ' + M(res.cur.sum) + ' است؛ ' + M(res.diff) + ' ' + (res.diff > 0 ? 'بیشتر' : 'کمتر') + ' از ' + ml(res.prev) + ' (' + M(res.prev.sum) + ').' + (res.partial ? ' (این ماه هنوز تمام نشده.)' : ''));
      var dr = res.drivers.filter(function (p) { return res.diff >= 0 ? p.delta > 0 : p.delta < 0; });
      if (dr.length) L.push('بیشترِ این تغییر از اینجاست: ' + dr.map(function (p) { return '«' + p.label + '» ' + (p.delta > 0 ? '+' : '−') + M(p.delta) + ' (' + M(p.prev) + ' ← ' + M(p.cur) + ')'; }).join('، ') + '.');
      if (res.biggest && res.diff > 0) L.push('بزرگ‌ترین ردیف این ماه: «' + res.biggest.desc + '» ' + M(res.biggest.amount) + '.');
      return L.join('\n');
    }
