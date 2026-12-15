    /* ===== ۱.۴.۵۳-آزمایشی: پل «موتور جدید دستیار» (Request v2؛ 18p/18q/18r) به ابزارهای فعلی =====
       طرح: docs/assistant-nlu/mission2-design-fa.md و runtime-integration-design-fa.md
       - فقط وقتی کاربر در «ابزارهای دستیار» گزینهٔ «آزمایش موتور جدید دستیار» را روشن کند (کلید _asstNluExp = '1'؛ پیش‌فرض خاموش).
         با کلید خاموش هیچ تابعی از موتور جدید (18t تا 18w) صدا زده نمی‌شود و ابزار «projects.range» حتی ثبت نیست.
       - این فایل: نگاشت Request v2 ← فرمان ابزار، ابزار خواندنیِ projects.range، پرسش‌های روشن‌کننده. مسیریابی، حافظه و نگهبان در 18t/18u. */
    var HK_NLU_EXP_KEY = STORAGE_KEY + '_asstNluExp';
    function hkNluExpOn() { try { return localStorage.getItem(HK_NLU_EXP_KEY) === '1'; } catch (e) { return false; } }
    function hkNluReady() { return typeof HKNLU !== 'undefined' && typeof HKNLU2 !== 'undefined' && !!HKNLU.Context; }
    function hkNluExpSet(on) {
      try { if (on) localStorage.setItem(HK_NLU_EXP_KEY, '1'); else localStorage.removeItem(HK_NLU_EXP_KEY); } catch (e) {}
      /* هر دو حالت از صفر شروع می‌کنند: حافظهٔ مرجع و متغیرهای قدیمی پاک می‌شوند */
      try { hkConvReset('flag_toggle'); } catch (e1) {}
      try { _hkAsstCtx = null; _hkAsstPending = null; hkAsstChainReset(); } catch (e2) {}
      try { hkCoreTools(on); } catch (e3) {}
      return hkNluExpOn();
    }

    /* ---------- ابزار خواندنیِ «تنخواه تا امروز» (فقط وقتی کلید روشن است در HK_ASST_TOOLS ثبت می‌شود) ----------
       بازه: از اولین تراکنش «تاریخ‌دار» ثبت‌شده برای همان تنخواه تا امروز (getTodayPersian). تاریخ شروع واقعی تنخواه ذخیره نمی‌شود.
       تراکنش‌های بعد از امروز در جمع نمی‌آیند و جدا گزارش می‌شوند. روز=۰: ماه گذشته ← در جمع؛ ماه جاری ← «تاریخ نامشخص» جدا؛ ماه آینده ← آینده. */
    function hkCoreProjectRangeRun(a) {
      var p = String(a.project || '').trim(), sub = hkAsstSubjects().filter(function (s) { return s.id === p || s.name === p || s.key === hkAsstKey(p); })[0];
      if (!sub) throw new Error('تنخواه‌ای با این نام پیدا نشد');
      var td; try { td = getTodayPersian(); } catch (e) { td = { y: currentYear, m: currentMonth, d: 1 }; }
      var todayKey = td.y * 10000 + td.m * 100 + td.d, curYM = td.y * 100 + td.m;
      var projRows = hkAsstFilter(hkAsstRows(), { project: sub.name }), first = null;
      projRows.forEach(function (r) { if (r.d > 0 && (first === null || r.dateKey < first.dateKey)) first = r; });
      var f = { project: sub.name };
      ['tab', 'text', 'textAny', 'unionCats', 'cats', 'amountEq', 'amountMin', 'amountMax', 'amountGt', 'amountLt', 'status'].forEach(function (k) { if (a[k] != null) f[k] = a[k]; });
      var rows = hkAsstFilter(hkAsstRows(), f), inR = [], later = [], und = [], before = [], firstYM = first ? first.y * 100 + first.m : null;
      rows.forEach(function (r) {
        var ym = r.y * 100 + r.m;
        if (!first) { (ym > curYM ? later : und).push(r); return; }        /* بی هیچ تراکنش تاریخ‌دار: بازه تعریف‌پذیر نیست؛ هیچ عددی قطعی نمی‌شود */
        if (r.d > 0) { (r.dateKey <= todayKey ? inR : later).push(r); }
        else if (ym < firstYM) before.push(r);                              /* روز=۰ پیش از ماهِ اولین تراکنش تاریخ‌دار: بیرون از بازه */
        else if (ym < curYM) inR.push(r);                                   /* روز=۰ در بازه (ماه‌های گذشته، از ماه اولین تراکنش) */
        else if (ym === curYM) und.push(r);                                 /* روز=۰ ماه جاری: تاریخ نامشخص، جدا */
        else later.push(r);                                                 /* روز=۰ ماه آینده: آینده */
      });
      var brief = function (rs) { var s = hkAsstStats(rs); return { count: s.count, sum: s.sum, incomeSum: s.incomeSum, expenseSum: s.expenseSum }; };
      var op = a.op || 'sum', st = hkAsstStats(inR);
      var out = { id: sub.id, name: sub.name, op: op, tab: a.tab || null, from: first ? { y: first.y, m: first.m, d: first.d } : null, to: td, count: st.count, sum: st.sum, avg: st.avg, incomeSum: st.incomeSum, expenseSum: st.expenseSum, balance: st.balance,
        incomplete: st.incomplete, later: brief(later), undated: brief(und), before: brief(before), no_dated: !first, total: st.sum };
      if (/^(rows|max|min)$/.test(op)) {
        var srt = a.sort || (op === 'max' ? 'amountDesc' : op === 'min' ? 'amountAsc' : 'dateDesc'), L = inR.slice();
        if (srt === 'amountDesc') L.sort(function (x, y) { return y.amount - x.amount; }); else if (srt === 'amountAsc') L.sort(function (x, y) { return x.amount - y.amount; }); else if (srt === 'dateAsc') L.sort(function (x, y) { return x.dateKey - y.dateKey; }); else L.sort(function (x, y) { return y.dateKey - x.dateKey; });
        out.items = L.slice(0, Math.min(Math.max(parseInt(a.limit, 10) || (op === 'rows' ? 50 : 1), 1), 200)).map(hkAsstPublic);
      }
      if (op === 'breakdown') {
        var gm = {}; inR.forEach(function (r) { var k = r.tab === 'income' ? 'income' : hkAsstCatOf(r), g = gm[k] || (gm[k] = { key: k, count: 0, sum: 0 }); g.count++; g.sum += r.amount; });
        out.groups = Object.keys(gm).map(function (k) { return gm[k]; }).sort(function (x, y) { return y.sum - x.sum; }).slice(0, 50); out.by = 'category';
      }
      return out;
    }
    function hkCoreTools(on) {
      if (on) { if (!HK_ASST_TOOLS['projects.range']) HK_ASST_TOOLS['projects.range'] = { readOnly: true, args: ['project', 'tab', 'text', 'textAny', 'unionCats', 'cats', 'amountEq', 'amountMin', 'amountMax', 'amountGt', 'amountLt', 'status', 'op', 'sort', 'limit'], run: hkCoreProjectRangeRun }; }
      else delete HK_ASST_TOOLS['projects.range'];
    }
    try { if (hkNluExpOn()) hkCoreTools(true); } catch (eT) {}

    /* ---------- نگاشت Request v2 ← فرمان ابزار فعلی ---------- */
    function hkNluYmd(k) { k = +k; return Math.floor(k / 10000) + '-' + Math.floor((k % 10000) / 100) + '-' + (k % 100); }
    function hkNluTimeArgs(tm, a) {
      if (!tm || tm.kind === 'all') return true;
      if (tm.kind === 'month') { a.year = tm.y; a.month = tm.m; return true; }
      if (tm.kind === 'year') { a.year = tm.y; return true; }
      if (tm.range && tm.range.from && tm.range.to) { a.dateFrom = hkNluYmd(tm.range.from); a.dateTo = hkNluYmd(tm.range.to); return true; }
      return false;
    }
    function hkNluTimeLabel(tm) {
      if (!tm || tm.kind === 'all') return 'همهٔ زمان‌ها';
      if (tm.kind === 'project_to_date') return 'از اولین تراکنش ثبت‌شده برای این تنخواه تا امروز';
      if (tm.kind === 'month') return HK_ASST_MONTH_NAMES[tm.m - 1] + ' ' + toPersianDigits(String(tm.y));
      if (tm.kind === 'year') return 'سال ' + toPersianDigits(String(tm.y));
      if (tm.range) { var f = hkNluYmd(tm.range.from).split('-'), t = hkNluYmd(tm.range.to).split('-'); return 'از ' + toPersianDigits(f[2] + ' ' + HK_ASST_MONTH_NAMES[f[1] - 1]) + ' تا ' + toPersianDigits(t[2] + ' ' + HK_ASST_MONTH_NAMES[t[1] - 1]); }
      return '';
    }
    /* فیلترهای مشترک؛ null یعنی پل این ترکیب را ندارد */
    function hkNluFilters(r, tab) {
      var a = {};
      if (tab === 'expense' || tab === 'income') a.tab = tab;
      if (r.exclude && r.exclude.length) return null;
      var ok = true;
      (r.subject || []).forEach(function (s) {
        var v = s.values || [];
        if (s.type === 'row_term') { if (s.scope === 'many' && v.length > 1) a.textAny = v.slice(); else if (v.length) a.text = v.join(' '); }
        else if (s.type === 'category') { if (v.length) a.cats = v.slice(); }
        else if (s.type === 'project') { if (s.scope === 'one' && v.length === 1) a.project = v[0]; else ok = false; }
        else if (s.type === 'account') { if (v.length === 1) a.account = v[0]; else ok = false; }
        else ok = false;
      });
      if (!ok) return null;
      var am = r.amount || {};
      if (am.eq != null) a.amountEq = am.eq; if (am.min != null) a.amountMin = am.min; if (am.max != null) a.amountMax = am.max;
      if (am.gt != null) a.amountGt = am.gt; if (am.lt != null) a.amountLt = am.lt;
      if (a.textAny && a.cats) return null;
      return a;
    }
    function hkNluUnderstood(intent, a, tm) {
      var b = Object.assign({}, a); delete b.dateFrom; delete b.dateTo;
      if (b.cats) b.cats = b.cats.map(function (c) { try { return hkAsstCatLabel(c) || c; } catch (e) { return c; } });
      var u = ''; try { u = hkAsstUnderstood(intent, b); } catch (e) { u = ''; }
      if (tm && tm.kind !== 'month' && tm.kind !== 'year') { var tl = hkNluTimeLabel(tm); if (tl) u += (u ? '، ' : '') + tl; }
      return u;
    }
    /* ۱.۴.۵۳-آزمایشی (۴.۳): مشاوره (advice) و بودجه بر پایهٔ «ماه باز» برنامه‌اند (سه ماهِ منتهی به آن)، نه «امروز»؛ پیش‌بینی (insights.forecast) جداست و از امروز می‌آید.
       ماه باز از خود برنامه (currentYear/currentMonth) می‌آید؛ هیچ تاریخ جایگزین یا ساختگی ساخته نمی‌شود. */
    function hkNluOpenYM() { var y = 0, m = 0; try { y = +currentYear; m = +currentMonth; } catch (e) { y = 0; m = 0; } return (y > 1300 && m >= 1 && m <= 12) ? { y: y, m: m } : null; }
    function hkNluAdvicePlan(kind, rawQ) {
      var o = hkNluOpenYM(); if (!o) return null;
      var args = kind === 'budget' ? { anchorY: o.y, anchorM: o.m } : { year: o.y, month: o.m };
      return { adv: kind, openYM: o, cmd: { tool: kind === 'budget' ? 'insights.budget' : 'insights.advice', args: args, explain: kind === 'budget' ? 'bud' : 'adv', understood: '', corrections: [], followUps: (typeof HK_ASST_FOLLOW !== 'undefined' && HK_ASST_FOLLOW[kind === 'budget' ? 'BUD' : 'ADV']) || [], chipRaw: true, rawQ: rawQ || '', nlu: true, intent: kind } };
    }
    /* درخواست «مشاوره» دربارهٔ پس‌انداز (چطور پس‌انداز کنم، چطوری پول کنار بذارم، چطور سیو کنم…) = advice. پرسش دربارهٔ مبلغ/وضعیت پس‌انداز ثبت‌شده (پس‌اندازم چقدره؟) و هدف با مبلغ همچنان مسیر savings/goal قدیمی است. */
    function hkNluAdvisoryKind(q) {
      var T = ' ' + String(q || '').replace(/\u200c/g, ' ').replace(/[،,؟?!.؛:"«»()]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
      if (/[0-9۰-۹]|میلیون|میلیارد|ملیارد|هزار/.test(T)) return null;
      var HOW = /(چطور(?!ه( |$)|م( |$)| بود| گذشت)|چطوری|چجوری|چگونه|چه جوری|چیکار کنم|چی کار کنم|(^| )(راه|راهی)( |$)|راهکار|ایده|نکته|توصیه|پیشنهاد|کمکم کن|بتونم|می ?تونم|میتونم|بهتره|باید)/;
      var SAVE = /(پس ?انداز|کنار (بذارم|بزارم|بگذارم|بذاریم|بزاریم)|(^| )سیو|ذخیره|جمع کنم|پول جمع)/;
      if (/پس ?انداز(م| ام| من| هام| های من| هامو)?( چقدر| چقد| چنده| چیه| چیا| چی| چطوره)|(چقدر|چقد) پس ?انداز (دارم|داریم)|ارز و طلا|طلا و ارز|(دلار|سکه|طلا|یورو)/.test(T)) return null;
      return HOW.test(T) && SAVE.test(T) ? 'advice' : null;
    }
    /* پرسش دربارهٔ مبلغ/وضعیتِ پس‌اندازِ ثبت‌شده (پس‌اندازم چقدره؟) ← مسیر و ابزار savings؛ «پول/پس‌انداز» به‌تنهایی گزارش عمومی ماه نیست */
    function hkNluSavingsStatus(q) {
      var T = ' ' + String(q || '').replace(/\u200c/g, ' ').replace(/[،,؟?!.؛:"«»()]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
      if (hkNluAdvisoryKind(q)) return false;
      return /پس ?انداز(م| ام| من| هام| های من| هامو)?( چقدره| چقدر| چقده| چقد| چنده| چیه| چیا| چی)( |$)|(چقدر|چقد) پس ?انداز (دارم|داریم|کردم|کردیم)|پس ?اندازهام|پس ?اندازهای من|پس ?انداز دارم|ارز و طلا( م| ام| من)? (چقدره|چقدر|چقده|چقد|چنده|چیه)( |$)/.test(T) && !/[0-9۰-۹]|میلیون|میلیارد|هزار/.test(T);
    }
    /* پیش‌بینی آینده (آخر ماه چقدر خرج می‌کنم؟) از وضعیت جاری جداست: ابزار پیش‌بینی، بر پایهٔ «امروز» */
    function hkNluForecastAsk(q) {
      var T = ' ' + String(q || '').replace(/\u200c/g, ' ').replace(/[،,؟?!.؛:"«»()]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
      if (/(بودجه|پیشنهاد|چطور|چگونه|چجوری)/.test(T)) return false;
      return /(آخر ماه|پایان ماه|ته ماه|تا آخر ماه|تا پایان ماه|پیش ?بینی)/.test(T) || (/ماه (آینده|بعد)( |$)/.test(T) && /(چقدر|چقد)/.test(T) && /(خرج|هزینه)/.test(T) && /(می ?کنم|میکنم|می ?شه|میشه|می ?رسه)/.test(T));
    }
    /* برنامهٔ اجرا: { cmd, chart?, label?, project? } یا null */
    function hkNluPlan(t) {
      var r = t.request, m = r.measure || {}, op = m.op, pres = (r.presentation && r.presentation.kind) || 'default';
      if (m.idx || r.of) return null;
      var tx = (r.txn_resolved && r.txn_resolved.origin !== 'data' && r.txn_resolved.value) || (r.txn_type && r.txn_type.value) || 'unspecified', tab = /^(income|expense)$/.test(tx) ? tx : null;
      var subj = r.subject || [], first = function (ty) { return subj.filter(function (s) { return s.type === ty; })[0]; };
      var base = { explain: '', corrections: (r.corrections || []).slice(0, 3), followUps: [], rawQ: r.text, nlu: true };
      if (op === 'advice' || op === 'budget') return hkNluAdvicePlan(op, r.text);
      if (op === 'debt') { var pr = first('person'); return { cmd: Object.assign(base, { tool: 'insights.ledger', args: pr && pr.scope === 'one' && pr.values[0] ? { person: pr.values[0] } : {}, intent: 'ledger' }) }; }
      if (op === 'balance' || op === 'entity_list') {
        var pj = first('project'); if (!pj) return null;
        if (op === 'balance' && pj.scope === 'one' && pj.values.length === 1) return { cmd: Object.assign(base, { tool: 'projects.summary', args: { project: pj.values[0] }, intent: 'projsum' }) };
        return { projbal: op === 'balance', cmd: Object.assign(base, { tool: 'projects.list', args: {}, intent: 'projlist' }) };
      }
      /* «میانگین خرج ماهانه‌ام» میانگین ماهانه است (ابزار مخصوص Chain)، نه جمع این ماه: پل ندارد */
      if (/(^| )(میانگین|متوسط)( |$)/.test(String(r.text || '')) && /ماهانه|ماهیانه|هر ماه|در ماه|ماهی/.test(String(r.text || ''))) return null;
      var a = hkNluFilters(r, tab); if (!a) return null;
      if (m.compare && m.compare.items && m.compare.items.length) {
        var it = (t.time && t.time.items) || [];
        if (m.compare.axis !== 'time' || it.length !== 2 || it.some(function (x) { return x.kind !== 'month'; }) || a.textAny || a.project || a.account || Object.keys(a).some(function (k) { return /^amount/.test(k); })) return null;
        var ca = { a: { year: it[0].y, month: it[0].m }, b: { year: it[1].y, month: it[1].m } }; if (a.tab) ca.tab = a.tab; if (a.text) ca.text = a.text; if (a.cats) ca.cats = a.cats;
        return { chartAsked: pres === 'chart', cmd: Object.assign(base, { tool: 'reports.compare', args: ca, intent: 'compare', understood: '' }) };
      }
      /* تنخواه بی بازهٔ صریح: از اولین تراکنش تاریخ‌دارِ همان تنخواه تا امروز (سیاست قطعی) */
      if (t.time && t.time.kind === 'project_to_date') {
        if (!a.project || a.account || !/^(sum|count|avg|max|min|rows|breakdown)$/.test(op || '')) return null;
        var pa = Object.assign({}, a, { op: op }); if (m.limit) pa.limit = m.limit; if (m.sort) pa.sort = m.sort;
        return { project: true, chart: pres === 'chart' && /^(sum|count|avg|rows|breakdown|max|min)$/.test(op) ? 'category' : null, label: hkNluTimeLabel(t.time), cmd: Object.assign(base, { tool: 'projects.range', args: pa, intent: op === 'rows' || op === 'max' || op === 'min' ? 'search' : op, understood: '' }) };
      }
      if (!hkNluTimeArgs(t.time, a)) return null;
      var tl = hkNluTimeLabel(t.time);
      if (pres === 'chart' && /^(sum|count|avg|rows|breakdown|max|min)$/.test(op || '')) {
        var by = a.tab === 'income' ? 'section' : a.tab === 'expense' ? 'category' : 'tab';
        return { chart: by, label: tl, cmd: Object.assign(base, { tool: 'transactions.group', args: Object.assign({ by: by }, a), intent: 'group', understood: '' }) };
      }
      if (op === 'breakdown') {
        var gb = (m.group_by || [])[0] || 'category';
        if (gb !== 'category') return null;
        var by2 = a.tab === 'income' ? 'section' : a.tab === 'expense' ? 'category' : 'tab';
        return { cmd: Object.assign(base, { tool: 'transactions.group', args: Object.assign({ by: by2 }, a), intent: 'group', understood: hkNluUnderstood('group', a, t.time) }) };
      }
      if (/^(sum|count|avg)$/.test(op || '')) {
        if (pres === 'table' || pres === 'list') return { cmd: Object.assign(base, { tool: 'transactions.search', args: Object.assign({ sort: 'dateDesc', limit: 50 }, a), intent: 'search', understood: hkNluUnderstood('search', a, t.time) }) };
        if (m.limit) return null;
        return { cmd: Object.assign(base, { tool: 'transactions.aggregate', args: a, explain: op === 'sum' ? '' : op, intent: op, understood: hkNluUnderstood(op, a, t.time) }) };
      }
      if (op === 'max' || op === 'min') return { label: tl, topN: m.limit > 1 ? m.limit : 0, cmd: Object.assign(base, { tool: 'transactions.search', args: Object.assign({ sort: op === 'max' ? 'amountDesc' : 'amountAsc', limit: m.limit || 1 }, a), explain: op === 'max' ? 'بیشترین' : 'کمترین', intent: op, understood: hkNluUnderstood('search', a, t.time) }) };
      if (op === 'rows') {
        var srt = m.sort === 'amountDesc' || m.sort === 'amountAsc' || m.sort === 'dateAsc' ? m.sort : 'dateDesc';
        return { label: tl, topN: m.limit > 1 ? m.limit : 0, cmd: Object.assign(base, { tool: 'transactions.search', args: Object.assign({ sort: srt, limit: m.limit || 50 }, a), intent: 'search', understood: hkNluUnderstood('search', a, t.time) }) };
      }
      return null;
    }
    function hkNluChartFrom(res, by, label, tab) {
      var pal = ['#CCFF00', '#32d74b', '#30d5c8', '#4f9dff', '#bf5af2', '#ffd60a', '#ff9f0a', '#8e8e93'], total = 0;
      var items = (res.groups || []).filter(function (g) { return g.sum > 0; }).map(function (g, i) {
        total += g.sum;
        if (by === 'category') return { label: g.key === 'income' ? 'درآمد' : hkAsstCatLabel(g.key), id: g.key, sum: g.sum, color: hkCatColor(g.key) };
        if (by === 'tab') return { label: g.key === 'income' ? 'درآمد' : 'هزینه', sum: g.sum, color: g.key === 'income' ? 'var(--hk-income)' : 'var(--hk-expense)' };
        return { label: g.key, sum: g.sum, color: pal[i % pal.length] };
      });
      items.forEach(function (o) { o.share = total ? o.sum / total : 0; });
      if (items.length > 8) { var rest = items.slice(7), rs = rest.reduce(function (s, o) { return s + o.sum; }, 0); items = items.slice(0, 7).concat([{ label: 'سایر', sum: rs, share: total ? rs / total : 0, color: '#8e8e93' }]); }
      return { tab: tab || 'expense', by: 'cat', label: label, total: total, items: items };
    }
    function hkNluProjectText(res, plan) {
      var nm = '«' + res.name + '»', basis = 'از اولین تراکنش ثبت‌شده برای این تنخواه تا امروز', tab = res.tab, M = hkAsstMoney, N = hkAsstNum;
      if (!res.from) return 'برای تنخواهٔ ' + nm + ' هنوز هیچ تراکنش تاریخ‌دار ثبت نشده؛ پس بازهٔ «از اولین تراکنش ثبت‌شده تا امروز» ساخته نمی‌شود و عدد قطعی نمی‌دهم.' + (res.undated && res.undated.count ? '\n' + N(res.undated.count) + ' تراکنش بدون روز دارد؛ تا روزشان مشخص نشود در هیچ گزارشی از اولین تراکنش نمی‌آید.' : '');
      var kind = tab === 'income' ? 'درآمد' : tab === 'expense' ? 'خرج' : 'تراکنش‌ها', op = res.op, t;
      if (!res.count) t = 'برای تنخواهٔ ' + nm + ' (' + basis + ') تراکنشی با این شرط ثبت نشده است.';
      else if (op === 'count') t = 'تنخواهٔ ' + nm + ' ' + basis + ': ' + N(res.count) + ' تراکنش' + (tab ? ' ' + kind : '') + '.';
      else if (op === 'avg') t = 'تنخواهٔ ' + nm + ' ' + basis + ': میانگین هر تراکنش ' + M(res.avg) + ' (از ' + N(res.count) + ' تراکنش).';
      else if (op === 'max' || op === 'min') { var it = (res.items || [])[0]; t = (op === 'max' ? 'بیشترین ' : 'کمترین ') + kind + ' تنخواهٔ ' + nm + ' ' + basis + (it ? ': «' + it.desc + '» با ' + M(it.amount) + '.' : '.'); }
      else if (op === 'rows') t = N(res.count) + ' تراکنش برای تنخواهٔ ' + nm + ' ' + basis + '؛ جمع مبلغ‌ها ' + M(res.sum) + '.';
      else if (op === 'breakdown') t = 'تنخواهٔ ' + nm + ' ' + basis + ' به تفکیک دسته:';
      else if (tab) t = (tab === 'income' ? 'درآمد' : 'خرج') + ' تنخواهٔ ' + nm + ' ' + basis + ': ' + M(res.sum) + ' (' + N(res.count) + ' تراکنش).';
      else t = 'تنخواهٔ ' + nm + ' ' + basis + ' (' + N(res.count) + ' تراکنش)؛ نوع را نگفتی، پس جدا می‌گویم:\nهزینه: ' + M(res.expenseSum) + '\nدرآمد: ' + M(res.incomeSum) + '\nمانده: ' + M(res.balance);
      var notes = [];
      if (res.later && res.later.count) notes.push(N(res.later.count) + ' تراکنش بعد از امروز هم برای این تنخواه ثبت شده (جمع ' + M(res.later.sum) + ') که در این عدد نیامده.');
      if (res.before && res.before.count) notes.push(N(res.before.count) + ' تراکنش بدون روز در ماه‌های پیش از اولین تراکنش تاریخ‌دار تنخواه هست (جمع ' + M(res.before.sum) + ') که بیرون از بازه ماند و در این عدد نیست.');
      if (res.undated && res.undated.count) notes.push(N(res.undated.count) + ' تراکنش ماه جاری تاریخ نامشخص دارد (جمع ' + M(res.undated.sum) + ') و جدا شمرده شد؛ در این عدد نیست.');
      if (res.incomplete) notes.push(N(res.incomplete) + ' ردیف ناقص (بدون مبلغ) شمرده نشد.');
      return t + (notes.length ? '\n' + notes.join(' ') : '');
    }
    /* اجرای یک برنامهٔ اعتبارسنجی‌شده؛ تنها نقطهٔ اجرای ابزار در مسیر موتور جدید (hkAsstFinish) */
    function hkNluExecute(plan) {
      var cmd = plan.cmd, fr = hkAsstFinish(cmd), tb = cmd.args && cmd.args.tab;
      if (!fr || fr.kind !== 'result' || !fr.data) return fr;
      if (plan.project && fr.tool === 'projects.range') {
        var res = fr.data;
        if (res.groups) {
          if (plan.chart) { var cd0 = hkNluChartFrom(res, 'category', plan.label, tb); fr.tool = 'insights.chart'; fr.data = cd0; fr.text = hkNluProjectText(res, plan).replace(/\s*به تفکیک دسته:$/, '') + (cd0.total ? ' (نمودار)' : ''); return fr; }
        } else if (plan.chart) { return fr; }
        if (res.items) { fr.tool = 'transactions.search'; fr.data = { count: res.count, total: res.sum, incomplete: res.incomplete, items: res.items }; }
        else if (res.groups) { fr.tool = 'transactions.group'; fr.data = { by: 'category', groups: res.groups }; }
        fr.text = hkNluProjectText(res, plan); fr.project_range = { later: res.later, undated: res.undated, before: res.before, no_dated: res.no_dated, from: res.from, to: res.to, count: res.count, sum: res.sum, incomeSum: res.incomeSum, expenseSum: res.expenseSum, balance: res.balance, avg: res.avg };
        return fr;
      }
      var mm = cmd.intent;
      if (plan.adv && /^insights\.(advice|budget)$/.test(fr.tool) && fr.data && !fr.data.empty && plan.openYM) {
        fr.text = 'بر پایهٔ سه ماهِ منتهی به ' + hkAsstMonthLabel(plan.openYM.y, plan.openYM.m) + ' (ماه بازِ برنامه):\n' + fr.text;
      }
      /* نوعِ استنتاج‌شده از داده به ابزار نمی‌رود (tab خالی)؛ ولی اگر همهٔ ردیف‌های مطابق از یک نوع‌اند، پاسخ همان یک‌خطیِ آن نوع است، نه سه‌خطی درآمد/هزینه/مانده */
      if (fr.tool === 'transactions.aggregate' && !tb && fr.data.count > 0 && (fr.data.incomeSum === 0 || fr.data.expenseSum === 0)) {
        var tab2 = fr.data.incomeSum === 0 ? 'expense' : 'income', c2 = Object.assign({}, cmd, { args: Object.assign({}, cmd.args, { tab: tab2 }), understood: String(cmd.understood || '').replace('همهٔ تراکنش‌ها', tab2 === 'income' ? 'درآمدها' : 'هزینه‌ها') });
        var hd2 = hkAsstHeader(c2, true); fr.text = (hd2 ? hd2 + '\n' : '') + hkAsstSummary(cmd.tool, fr.data, c2);
      }
      /* ۱.۴.۵۳-آزمایشی (۴.۱): «N تای اول/بزرگ‌ترین»؛ عدد و متن مربوط به همان N ردیف نمایش‌داده‌شده است، نه همهٔ ردیف‌های مطابق */
      if (plan.topN && fr.tool === 'transactions.search' && fr.data.items && fr.data.items.length > 1 && fr.data.items.length < fr.data.count) {
        var tn = fr.data.items.length, shownSum = fr.data.items.reduce(function (t, x) { return t + (x.amount || 0); }, 0), srt0 = cmd.args.sort;
        var wd = srt0 === 'amountDesc' ? 'بزرگ‌ترین' : srt0 === 'amountAsc' ? 'کوچک‌ترین' : srt0 === 'dateAsc' ? 'اولین' : 'آخرین', kd = tb === 'income' ? 'درآمدها' : tb === 'expense' ? 'خرج‌ها' : 'تراکنش‌ها';
        fr.text = hkAsstNum(tn) + ' تا از ' + wd + ' ' + kd + (plan.label ? ' در ' + plan.label : '') + '؛ جمع این ' + hkAsstNum(tn) + ' تا: ' + hkAsstMoney(shownSum) + ' (از ' + hkAsstNum(fr.data.count) + ' تراکنش مطابق).' + (fr.data.incomplete > 0 ? '\n' + hkAsstNum(fr.data.incomplete) + ' ردیف ناقص (بدون مبلغ) شمرده نشد.' : '');
        fr.data = Object.assign({}, fr.data, { total: shownSum, matched_total: fr.data.total });
      }
      /* «ماندهٔ تنخواه‌ها»: مانده = درآمد − هزینهٔ هر تنخواه با همهٔ تراکنش‌های ثبت‌شده (انباشته) و جمع همهٔ تنخواه‌ها */
      if (plan.projbal && fr.tool === 'projects.list' && fr.data.projects && fr.data.projects.length) {
        var ps = fr.data.projects, totB = 0, ln = ['مانده (درآمد منهای هزینه) تنخواه‌ها، با همهٔ تراکنش‌های ثبت‌شده:'];
        ps.forEach(function (pp) { var bl = (pp.incomeSum || 0) - (pp.expenseSum || 0); totB += bl; ln.push('• ' + pp.name + ': ' + hkAsstMoney(bl) + ' (درآمد ' + hkAsstMoney(pp.incomeSum || 0) + '، هزینه ' + hkAsstMoney(pp.expenseSum || 0) + ')'); });
        ln.push('جمع مانده همهٔ تنخواه‌ها: ' + hkAsstMoney(totB));
        fr.text = ln.join('\n'); fr.balance_all = { projects: ps.map(function (pp) { return { name: pp.name, income: pp.incomeSum || 0, expense: pp.expenseSum || 0, balance: (pp.incomeSum || 0) - (pp.expenseSum || 0) }; }), total: totB };
      }
      /* درخواست نمودارِ یک مقایسه: ابزار نمودار مقایسه‌ای نداریم؛ همان مقایسه می‌ماند و صادقانه گفته می‌شود */
      if (plan.chartAsked && fr.tool === 'reports.compare') fr.text = 'نمودار مقایسهٔ دو ماه هنوز ندارم؛ همین مقایسه را به‌صورت عدد می‌گذارم:\n' + fr.text;
      if ((mm === 'max' || mm === 'min') && fr.data.items && fr.data.items.length === 1) {
        var it = fr.data.items[0];
        fr.text = (mm === 'max' ? 'بیشترین ' : 'کمترین ') + (tb === 'income' ? 'درآمد' : tb === 'expense' ? 'خرج' : 'تراکنش') + (plan.label ? ' در ' + plan.label : '') + (cmd.args.text ? ' (فقط «' + cmd.args.text + '»)' : '') + ': «' + it.desc + '» با ' + hkAsstMoney(it.amount) + (it.day ? ' (' + toPersianDigits(String(it.day)) + ' ' + HK_ASST_MONTH_NAMES[it.m - 1] + ' ' + toPersianDigits(String(it.y)) + ')' : '') + '.' + ((cmd.corrections || []).length ? '\n' + cmd.corrections.map(function (c) { return '«' + c.from + '» را «' + c.to + '» در نظر گرفتم.'; }).join(' ') : '');
      }
      if (plan.chart && fr.data.groups) {
        var cd = hkNluChartFrom(fr.data, plan.chart, plan.label, tb);
        fr.tool = 'insights.chart'; fr.data = cd;
        fr.text = cd.total ? 'اینم نمودار ' + (plan.chart === 'tab' ? 'درآمد و هزینهٔ ' : tb === 'income' ? 'درآمدِ ' : 'خرجِ ') + (cmd.args.text ? '«' + cmd.args.text + '» در ' : '') + plan.label + '؛ جمعش ' + hkAsstMoney(cd.total) + '.' : 'برای این شرط‌ها در ' + plan.label + ' چیزی ثبت نشده که نمودارش رو بکشم.';
      }
      return fr;
    }

    /* ---------- پرسش روشن‌کننده (فارسی طبیعی، بی اصطلاح فنی) ---------- */
    function hkNluClarify(t) {
      var r = t.request, A = (r.ambiguity || [])[0] || {}, X = HKNLU.Context.MSG, rs = t.gate.reason;
      var out = function (text, sg) { return { role: 'bot', kind: 'text', text: text, suggestions: sg || [], chipRaw: true, final: true, decision: 'ask' }; };
      if (rs === 'tab_ambiguous') return out('«' + A.term + '» هم توی خرج‌ها ثبت شده، هم توی درآمدها. کدومش رو بگم؟', ['خرج', 'درآمد']);
      if (rs === 'txn_type_unspecified') return out('تفکیک خرج‌ها رو بگم یا درآمدها؟', ['خرج', 'درآمد']);
      if (rs === 'tab_switch_subject') { var nm = A.tab === 'income' ? 'درآمد' : 'خرج'; return out('منظورت ' + nm + 'ِ همان «' + A.term + '» است، یا کل ' + (A.tab === 'income' ? 'درآمدها' : 'خرج‌ها') + 'ی همان بازه؟', ['همون ' + A.term, 'همه‌ش']); }
      if (rs === 'entity_unknown') { var ps = []; try { ps = (loadFinancialSubjects() || []).map(function (s) { return s.name; }).filter(Boolean).slice(0, 4); } catch (e) {} return out(ps.length ? 'کدوم تنخواه؟' : 'هنوز تنخواه‌ای ثبت نکرده‌ای.', ps); }
      if (rs === 'unresolved_term') { var sg = []; try { sg = hkAsstSuggest(A.term) || []; } catch (e5) { sg = []; } return out('«' + A.term + '» رو توی ردیف‌ها، دسته‌ها، تنخواه‌ها و حساب‌هات پیدا نکردم. منظورت کدوم بود؟', sg); }
      if (rs === 'statement_without_request') return out('گفتی «' + r.text + '». من فقط حساب‌ها رو می‌خونم و چیزی ثبت نمی‌کنم؛ چی رو برات حساب کنم؟ مثلاً «درآمد این ماه چقدر شد؟»');
      if (rs === 'number_without_role') return out(X.number_without_role(r));
      if (X[rs]) return out(X[rs](r));
      return null;
    }
    function hkNluSnap(t, extra) {
      var r = (t && t.request) || {}, m = r.measure || {};
      return Object.assign({ route: t && t.gate ? t.gate.route : '', reason: t && t.gate ? (t.gate.reason || '') : '', op: m.op || null, group_by: m.group_by || [], presentation: r.presentation ? r.presentation.kind : '',
        txn_type: r.txn_type ? r.txn_type.value : '', txn_resolved: r.txn_resolved ? r.txn_resolved.value : null, subject: (r.subject || []).map(function (s) { return s.type + ':' + s.scope + (s.values && s.values.length ? ':' + s.values.join('+') : ''); }),
        time: t && t.time ? hkNluTimeLabel(t.time) : '', time_kind: t && t.time ? t.time.kind : '', limit: m.limit || null, resolution: r.resolution || '', speech_act: r.speech_act ? r.speech_act.kind : '', unresolved: (r.unresolved_terms || []).map(function (u) { return u.text || ''; }) }, extra || {});
    }
