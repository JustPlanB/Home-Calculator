    /* ===== ۱.۴.۵۳-آزمایشی: بازخورد محلی + ناشناس‌سازی fail-closed (فقط با «آزمایش موتور جدید دستیار») =====
       - هر پاسخ شناسهٔ پایدار دارد (reply_id = r-<boot>-<n>)؛ بازخورد به همان پاسخ وصل است.
       - فقط روی همین دستگاه ذخیره می‌شود؛ هیچ ارسال شبکه‌ای نیست.
       - هیچ متن خام پرسش یا پاسخ ذخیره یا خروجی گرفته نمی‌شود. خروجی فقط از «اجازه‌نامهٔ بسته» ساخته می‌شود:
         واژه‌ای که در واژگان ثابت دستیار هست و در دادهٔ کاربر (شرح ردیف، تنخواه، شخص، حساب، دستهٔ ساخت کاربر) نیست باقی می‌ماند؛
         هر چیز دیگر («نامطمئن») حذف و با [؟] جایگزین می‌شود. هر رقم [#] می‌شود. نظر کاربر فقط محلی می‌ماند و هرگز در خروجی نمی‌آید. */
    var HK_FB_KEY = STORAGE_KEY + '_asstNluFb2', HK_FB_OLD_KEY = STORAGE_KEY + '_asstNluFb', HK_FB_MAX = 200;
    var HK_FB_ERRTYPES = [
      { id: 'intent', fa: 'نیت اشتباه' }, { id: 'routing', fa: 'مسیر اشتباه' }, { id: 'slot_extraction', fa: 'مقدار اشتباه' }, { id: 'context', fa: 'زمینهٔ گفتگو' },
      { id: 'typo', fa: 'غلط املایی' }, { id: 'tool_selection', fa: 'ابزار اشتباه' }, { id: 'calculation', fa: 'محاسبه' }, { id: 'response_rendering', fa: 'متن یا نمایش' }, { id: 'privacy', fa: 'حریم خصوصی' }];
    var HK_ANON_STOP = /^(و|یا|با|از|به|در|تا|را|رو|که|این|آن|اون|همین|همون|من|ما|تو|برای|هم|فقط|حالا|بعد|قبل|پیش|چقدر|چند|چنده|چی|کدوم|کی|کجا|چرا|چطور|چه|ولی|اما|نه|بله|آره|اره)$/;
    function hkFbList() { try { var a = JSON.parse(localStorage.getItem(HK_FB_KEY) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return x && x.v === 2; }) : []; } catch (e) { return []; } }
    function hkFbSave(a) { try { localStorage.setItem(HK_FB_KEY, JSON.stringify(a.slice(-HK_FB_MAX))); } catch (e) {} }
    function hkFbClear() { try { localStorage.removeItem(HK_FB_KEY); localStorage.removeItem(HK_FB_OLD_KEY); } catch (e) {} }
    /* واژه‌های دادهٔ کاربر (کلید نرمال‌شده)؛ هر واژه‌ای از این مجموعه هرگز در خروجی نمی‌آید */
    function hkAnonUserWords() {
      var set = {}, add = function (s) { String(s || '').split(/[\s‌،,.:؛\-_\/()«»"']+/).forEach(function (w) { if (w) set[hkAsstKey(w)] = 1; }); };
      try {
        var w = HKNLU.worldFromApp();
        (w.projects || []).forEach(add); (w.persons || []).forEach(add); (w.accounts || []).forEach(add); (w.descriptions || []).forEach(add);
        (w.customCategories || []).forEach(function (c) { add(c.label); add(c.id); });
      } catch (e) {}
      try { (hkAsstDataWords() || []).forEach(function (d) { if (d && d.key) set[d.key] = 1; }); } catch (e2) {}
      try { hkAsstAliasList().forEach(function (x) { add(x.from); add(x.to); }); } catch (e3) {}
      return set;
    }
    /* شکل امن یک متن: فقط واژهٔ مجاز می‌ماند؛ مطمئن نیستی ← حذف */
    function hkAnonShape(text, userWords) {
      var uw = userWords || hkAnonUserWords();
      return String(text == null ? '' : text).slice(0, 300).split(/([\s‌،,؟?!.؛:"«»()\/\-]+)/).map(function (tok, i) {
        if (i % 2 === 1) return /[«»"]/.test(tok) ? ' ' : tok;                 /* جداکننده؛ نقل‌قول بریده می‌شود */
        if (!tok) return '';
        if (/[0-9۰-۹٠-٩]/.test(tok)) return '[#]';
        if (/[a-zA-Z@_]/.test(tok)) return '[؟]';
        var k = hkAsstKey(tok);
        if (uw[k]) return '[؟]';
        var allowed = false;
        try { allowed = !!hkAsstLookup(k); } catch (e) { allowed = false; }
        if (allowed || HK_ANON_STOP.test(k) || (typeof HKNLU2 !== 'undefined' && (HKNLU2.ROLE.cmd.test(k) || HKNLU2.ROLE.fill.test(k)))) return tok;
        return '[؟]';
      }).join('').replace(/(\[؟\]\s*){2,}/g, '[؟] ').replace(/\s+/g, ' ').trim();
    }
    function hkFbSnapshotSafe(n) {
      n = n || {};
      var subj = (n.subject || []).map(function (s) { var p = String(s).split(':'); return p[0] + ':' + (p[1] || ''); });
      return { route: n.route || '', reason: n.reason || '', op: n.op || '', group_by: (n.group_by || []).slice(0, 2), presentation: n.presentation || '', txn_type: n.txn_resolved || n.txn_type || '',
        subject: subj, time_kind: n.time_kind || '', limit: typeof n.limit === 'number' && n.limit <= 200 ? n.limit : null, tool: n.tool || '', executed: !!n.executed, fallback: n.fallback || '',
        violations: (n.violations || []).map(function (v) { return String(v).split(':')[0]; }), exec_real: n.exec ? n.exec.real : null, exec_blocked: n.exec ? n.exec.blocked : null, unresolved: (n.unresolved || []).length };
    }
    /* رکورد بازخورد برای یک پاسخ (✓ یا ×) */
    function hkFbRecord(msg, q, good) {
      try {
        var a = hkFbList(), n = msg.nlu || {}, uw = hkAnonUserWords();
        var rid = msg.reply_id || 'r-?';
        a = a.filter(function (x) { return x.reply_id !== rid; });
        a.push({ v: 2, feedback_id: 'f-' + rid.slice(2), reply_id: rid, scope: hkConvScopeKey(), at: new Date().toISOString().slice(0, 10), verdict: good ? 'correct' : 'incorrect', error_type: null,
          q_shape: hkAnonShape(q, uw), answer: { kind: msg.kind || '', tool: msg.tool || '', len: Math.min(9, Math.floor(String(msg.text || '').length / 50)) }, snapshot: hkFbSnapshotSafe(n), comment_local: '' });
        hkFbSave(a); return rid;
      } catch (e) { return null; }
    }
    function hkFbSetError(rid, type) {
      var a = hkFbList(), ok = HK_FB_ERRTYPES.some(function (t) { return t.id === type; });
      a.forEach(function (x) { if (x.reply_id === rid && ok) x.error_type = type; }); hkFbSave(a); return ok;
    }
    /* نظر کوتاه: فقط محلی؛ هرگز در خروجی نمی‌آید */
    function hkFbComment(text) {
      var a = hkFbList(), t = String(text || '').trim().slice(0, 160);
      if (!a.length || !t) return false;
      a[a.length - 1].comment_local = t; hkFbSave(a); return true;
    }
    /* خروجی اختیاری و ناشناس‌شده (متن آمادهٔ کپی) */
    function hkFbExportText() {
      var a = hkFbList(), cur = hkConvScopeKey(), mine = a.filter(function (x) { return x.scope === cur; });
      var ver = ''; try { ver = (typeof _appInfo !== 'undefined' && _appInfo && _appInfo.name) ? String(_appInfo.name) : ''; } catch (e) {}
      var lines = ['بازخورد موتور آزمایشی دستیار (ناشناس‌شده، فقط ساختار؛ بدون متن خام، نام، مبلغ یا شرح)', 'تعداد: ' + toPersianDigits(String(mine.length)) + (ver ? ' | نسخه: ' + ver : '')];
      mine.forEach(function (x, i) {
        var s = x.snapshot || {}, et = HK_FB_ERRTYPES.filter(function (t) { return t.id === x.error_type; })[0];
        lines.push(toPersianDigits(String(i + 1)) + '. ' + x.reply_id + ' | ' + (x.verdict === 'correct' ? 'درست' : 'نادرست') + (et ? ' | خطا: ' + et.id : '') +
          '\n   مسیر=' + s.route + (s.reason ? '(' + s.reason + ')' : '') + ' سنجه=' + (s.op || '-') + ' نوع=' + (s.txn_type || '-') + ' موضوع=' + ((s.subject || []).join(',') || '-') + ' زمان=' + (s.time_kind || '-') + (s.limit ? ' N=' + s.limit : '') + ' ابزار=' + (s.tool || '-') + (s.fallback ? ' fallback=' + s.fallback : '') +
          '\n   پرسش(شکل): ' + x.q_shape + ' | پاسخ: ' + ((x.answer && x.answer.kind) || '') + '/' + ((x.answer && x.answer.tool) || '-') + (x.comment_local ? ' | نظر محلی دارد (در خروجی نیست)' : ''));
      });
      return lines.join('\n');
    }
