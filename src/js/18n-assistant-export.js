    /* ===== ۱.۴.۵۱: ردگیری اجرای دستیار و «کپی کل گفتگو + گزارش فنی» =====
       هدف: آزمایش‌کننده‌ها بتوانند یک گفتگوی واقعی را کامل (متن، تراکنش‌ها با شناسهٔ پایدار، دادهٔ نمودار، کلیک‌ها) همراه
       با گزارش فنی همان اجرا (تحلیل، تطبیق، ابزار و فیلترها، خطا و علت پرسش) برای بررسی بفرستند.
       گزارش فنی فقط از مسیر واقعی اجرا جمع می‌شود (hkAsstAsk → chain/legacy)، نه از روی متن گفتگو؛ جایی که ثبت نشده، صریحاً
       «اطلاعات ثبت نشده» نوشته می‌شود. رمز، توکن یا کلیدی در این خروجی نیست (فقط دادهٔ دستیار). */
    var HK_ASST_EXPORT_VERSION = 1;
    var _hkAsstTrace = null;
    function hkAsstTraceBegin(raw) {
      _hkAsstTrace = { raw: String(raw == null ? '' : raw), t0: Date.now(), start: new Date().toISOString(), steps: [], chain: null, legacy: null };
    }
    function hkAsstTraceStep(name, info) {
      if (_hkAsstTrace) _hkAsstTrace.steps.push(Object.assign({ step: name, ms: Date.now() - _hkAsstTrace.t0 }, info || {}));
    }
    function hkAsstTraceCut(v, n) { var s = String(v == null ? '' : v); return s.length > n ? s.slice(0, n) + '…' : s; }
    /* خلاصهٔ فشردهٔ زنجیرهٔ تحلیل ← تطبیق ← محاسبه ← پاسخ */
    function hkAsstTraceChain(c) {
      if (!_hkAsstTrace || !c) return;
      try {
        var sp = c.spec || {}, m = c.match || {}, ca = c.calc || {}, an = c.answer || {}, sel = m.selection || {};
        _hkAsstTrace.chain = {
          spec: { v: sp.v, action: sp.action, intent: sp.intent, operations: sp.operations, result_kind: sp.result_kind, tab: sp.tab, time: sp.time, slots: sp.slots, order: sp.order, group_by: sp.group_by,
            follow_up: sp.follow_up, clarification: sp.clarification, gaps: sp.gaps, warnings: sp.warnings, data_dependent: sp.data_dependent, flags: sp.flags, rewritten_from: sp.rewritten_from || null,
            binding_tool: sp.binding ? sp.binding.tool : null, trace: (sp.trace || []).slice(0, 14) },
          match: { v: m.v, status: m.status, exec: m.exec ? { tool: m.exec.tool, args: m.exec.args, intent: m.exec.intent, result_kind: m.exec.result_kind, order: m.exec.order, group_by: m.exec.group_by } : null,
            selection: { basis: sel.basis, matched: (sel.refs || []).length, incomplete: (sel.incomplete_refs || []).length, empty: sel.empty, ids: (sel.refs || []).slice(0, 120).map(function (r) { return r.id; }), ids_truncated: (sel.refs || []).length > 120 },
            conditions: (m.conditions || []).map(function (x) { return { slot: x.slot, value: x.value, outcome: x.outcome, hits: x.hits }; }), readings: { primary: m.readings && m.readings.primary, alternatives: ((m.readings && m.readings.alternatives) || []).map(function (a) { return { reading: a.reading, word: a.word, category: a.category, matched: (a.refs || []).length }; }) },
            clarification: m.clarification, warnings: m.warnings, gaps: m.gaps, data_coverage: m.data_coverage, closed_data_decisions: m.closed_data_decisions, open_data_decisions: m.open_data_decisions, trace: m.trace },
          calc: { ok: ca.ok, kind: ca.kind, op: ca.op, reason: ca.reason || null, rows_selected: ca.rows_all, incomplete: ca.incomplete, stats: ca.stats ? { count: ca.stats.count, sum: ca.stats.sum, incomeSum: ca.stats.incomeSum, expenseSum: ca.stats.expenseSum } : null,
            alternatives: (ca.alternatives || []).map(function (a) { return { reading: a.reading, word: a.word, sum: a.sum, count: a.count }; }), groups: ca.groups ? ca.groups.length : null },
          answer: { status: an.status, kind: an.kind, error: an.error || null, figures: an.figures, disclosed: an.disclosed, notes_count: (an.notes || []).length, gaps: an.gaps }
        };
      } catch (e) { _hkAsstTrace.chain = { error: String(e && e.message || e) }; }
    }
    function hkAsstTraceLegacy(cmd, fr) {
      if (!_hkAsstTrace) return;
      try {
        _hkAsstTrace.legacy = { tool: cmd && cmd.tool || null, args: cmd && cmd.args || null, explain: cmd && cmd.explain || '', intent: cmd && cmd.intent || '', understood: cmd && cmd.understood || '', corrections: cmd && cmd.corrections || [],
          why: cmd && cmd.why || (fr && fr.why) || '', ask: !!(cmd && cmd.ask), follow: !!(cmd && cmd.follow), anaphora: !!(cmd && cmd.anaphora) };
      } catch (e) { _hkAsstTrace.legacy = { error: String(e && e.message || e) }; }
    }
    /* پایان اجرا: برچسب به پاسخ چسبانده می‌شود */
    function hkAsstTraceEnd(reply) {
      var T = _hkAsstTrace; _hkAsstTrace = null;
      if (!reply || typeof reply !== 'object') return reply;
      try {
        if (T) { T.ms = Date.now() - T.t0; T.engine = reply.engine || (T.chain && !T.legacy ? 'chain' : 'legacy'); T.final = { kind: reply.kind, tool: reply.tool || null, decision: reply.decision || null, why: reply.why || null, final: !!reply.final, unknown: reply.unknown || null }; reply.trace = T; }
      } catch (e) {}
      return reply;
    }
    /* ---------- خروجی متنی ---------- */
    function hkAsstExpJson(v, max) {
      var s; try { s = JSON.stringify(v, function (k, x) { return (typeof x === 'number' && !isFinite(x)) ? null : x; }, 1); } catch (e) { s = '"(غیرقابل نمایش)"'; }
      if (max && s.length > max) return s.slice(0, max) + '\n… (بریده شد: ' + (s.length - max) + ' نویسه)';
      return s;
    }
    function hkAsstExpDate(ms) {
      if (!ms) return '';
      try { return new Date(ms).toISOString().replace('T', ' ').slice(0, 19) + 'Z' + ' (' + new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran' }).format(new Date(ms)) + ' تهران)'; } catch (e) { return String(new Date(ms).toISOString()); }
    }
    function hkAsstExpItem(it) {
      return '- id=' + (it.id || '؟') + ' | ' + toEnglishDigitsSafe(it.month || (it.y + '-' + it.m)) + (it.day ? '-' + it.day : '') + ' | ' + (it.tab === 'income' ? 'درآمد' : 'هزینه') + ' | «' + (it.desc || '') + '» | ' + (it.amount || 0) + ' تومان | ' + (it.status || '') + ' | حساب: ' + (it.account || '—') + ' | بخش: ' + (it.section || '—') + (it.secId ? ' (secId=' + it.secId + ')' : '') + (it.context === 'project' ? ' | تنخواه: ' + (it.subject || '') : '') + (it.transfer ? ' | جیب‌به‌جیب' : '');
    }
    function toEnglishDigitsSafe(s) { try { return typeof toEnglishDigits === 'function' ? toEnglishDigits(String(s)) : String(s); } catch (e) { return String(s); } }
    function hkAsstExpData(msg, out) {
      var d = msg.data; if (!d) return;
      var tool = msg.tool || '';
      /* نمودار: «items» برش‌های نمودارند نه تراکنش؛ دادهٔ کامل نمودار برای بازسازی */
      if (tool === 'insights.chart') { out.push('نمودار (دادهٔ اصلی، قابل بازسازی):\n' + hkAsstExpJson(d, 6000)); return; }
      if (d.items && d.items.length) {
        out.push('تراکنش‌های نمایش‌داده‌شده (' + d.items.length + ' از ' + (d.count != null ? d.count : '؟') + (d.total != null ? '، جمع ' + d.total : '') + (d.incomplete ? '، ناقص ' + d.incomplete : '') + '):');
        d.items.forEach(function (it) { out.push(hkAsstExpItem(it)); });
        if (d.count != null && d.count > d.items.length) out.push('(توجه: ' + (d.count - d.items.length) + ' مورد دیگر در رابط نمایش داده نشد و در این کپی نیست.)');
      } else if (d.item) out.push('تراکنش:\n' + hkAsstExpItem(d.item));
      else if (d.row) out.push('تراکنش:\n' + hkAsstExpItem(d.row));
      if (d.groups) { out.push('گروه‌بندی (by=' + d.by + '):'); d.groups.forEach(function (g) { out.push('- ' + g.key + ' | ' + g.count + ' تراکنش | ' + g.sum); }); }
      if (!d.items && !d.groups && !d.item && !d.row) out.push('دادهٔ ابزار ' + tool + ': ' + hkAsstExpJson(d, 4000).replace(/\s*\n\s*/g, ' '));
      else if (d.series || d.labels || d.axes) out.push('دادهٔ نمودار/سری:\n' + hkAsstExpJson({ series: d.series, labels: d.labels, axes: d.axes }, 4000));
    }
    function hkAsstExpTrace(msg, out) {
      var T = msg.trace;
      if (!T) { out.push('گزارش فنی: اطلاعات ثبت نشده'); return; }
      out.push('گزارش فنی:');
      out.push('- موتور: ' + T.engine + ' | مدت اجرا: ' + T.ms + 'ms | آغاز: ' + T.start);
      out.push('- متن اصلی کاربر: «' + T.raw + '»');
      if (T.steps && T.steps.length) T.steps.forEach(function (s) { out.push('- مرحله ' + s.step + ' (' + s.ms + 'ms): ' + hkAsstExpJson(Object.assign({}, s, { step: undefined, ms: undefined }), 800).replace(/\s*\n\s*/g, ' ')); });
      if (T.final) out.push('- خروجی نهایی: ' + hkAsstExpJson(T.final, 600).replace(/\s*\n\s*/g, ' '));
      if (T.chain) {
        var c = T.chain;
        if (c.error) out.push('- خطا در ثبت زنجیره: ' + c.error);
        else {
          var sp = c.spec || {}, m = c.match || {}, ca = c.calc || {}, an = c.answer || {};
          out.push('- تحلیل (spec v' + sp.v + '): action=' + sp.action + ' intent=' + sp.intent + ' operations=' + hkAsstExpJson(sp.operations).replace(/\s+/g, '') + ' tab=' + sp.tab + (sp.rewritten_from ? ' بازنویسی‌شده از «' + sp.rewritten_from + '»' : ''));
          out.push('  زمان: ' + hkAsstExpJson(sp.time).replace(/\s+/g, ' ') + '؛ ادامهٔ گفتگو: ' + hkAsstExpJson(sp.follow_up).replace(/\s+/g, ' '));
          out.push('  شرط‌ها (slots): ' + hkAsstExpJson(sp.slots).replace(/\s+/g, ' '));
          if (sp.clarification) out.push('  پرسش روشن‌کننده/دلیل: ' + hkAsstExpJson(sp.clarification).replace(/\s+/g, ' '));
          if ((sp.gaps || []).length) out.push('  شکاف قابلیت‌ها: ' + hkAsstExpJson(sp.gaps).replace(/\s+/g, ' '));
          if ((sp.warnings || []).length) out.push('  هشدارها: ' + hkAsstExpJson(sp.warnings).replace(/\s+/g, ' '));
          out.push('- تطبیق (match v' + m.v + '): status=' + m.status + (m.exec ? ' ابزار=' + m.exec.tool + ' آرگومان‌ها=' + hkAsstExpJson(m.exec.args).replace(/\s+/g, ' ') : ' (ابزاری انتخاب نشد)'));
          if (m.selection) out.push('  انتخاب: ' + m.selection.matched + ' ردیف' + (m.selection.incomplete ? ' + ' + m.selection.incomplete + ' ناقص' : '') + (m.selection.ids && m.selection.ids.length ? ' | شناسه‌ها: ' + m.selection.ids.join(',') + (m.selection.ids_truncated ? ' …(بریده)' : '') : ''));
          if ((m.conditions || []).length) out.push('  شرط‌ها روی داده: ' + m.conditions.map(function (x) { return x.slot + '=' + hkAsstExpJson(x.value).replace(/\s+/g, '') + ':' + x.outcome + (x.hits != null ? '(' + x.hits + ')' : ''); }).join(' ؛ '));
          if (m.readings && (m.readings.primary || (m.readings.alternatives || []).length)) out.push('  خوانش: ' + hkAsstExpJson(m.readings).replace(/\s+/g, ' '));
          if (m.clarification && m.status === 'clarify') out.push('  علت پرسش: ' + hkAsstExpJson(m.clarification).replace(/\s+/g, ' '));
          if ((m.warnings || []).length) out.push('  هشدار تطبیق: ' + hkAsstExpJson(m.warnings).replace(/\s+/g, ' '));
          out.push('- محاسبه: ok=' + ca.ok + ' kind=' + ca.kind + ' op=' + ca.op + (ca.reason ? ' علت=' + ca.reason : '') + (ca.stats ? ' تعداد=' + ca.stats.count + ' جمع=' + ca.stats.sum + ' درآمد=' + ca.stats.incomeSum + ' هزینه=' + ca.stats.expenseSum : '') + (ca.incomplete ? ' ناقص=' + ca.incomplete : ''));
          if ((ca.alternatives || []).length) out.push('  خوانش‌های جایگزین: ' + hkAsstExpJson(ca.alternatives).replace(/\s+/g, ' '));
          out.push('- پاسخ: status=' + an.status + ' kind=' + an.kind + (an.error ? ' خطا=' + an.error : '') + ' یادداشت=' + an.notes_count);
        }
      } else out.push('- زنجیرهٔ چندمرحله‌ای اجرا نشد یا ثبت نشده است (اطلاعات ثبت نشده).');
      if (T.legacy) out.push('- موتور قبلی (legacy): ' + hkAsstExpJson(T.legacy, 1200).replace(/\s*\n\s*/g, ' '));
    }
    function hkAsstExportText() {
      var out = [], log = (typeof _hkAsstLog !== 'undefined' ? _hkAsstLog : []).filter(function (m) { return m && m.kind !== 'wait'; });
      /* نسخهٔ نصب‌شده از خود اندروید (همان منبع «گزارش اشکال»)؛ در مرورگر/آزمون ثبت نشده است */
      var appVer = ''; try { appVer = (typeof _appInfo !== 'undefined' && _appInfo && _appInfo.name) ? (_appInfo.name + (_appInfo.code ? ' (ساخت ' + _appInfo.code + ')' : '')) : 'ثبت نشده (خارج از نرم‌افزار اندروید)'; } catch (e) { appVer = 'ثبت نشده'; }
      var mode = ''; try { mode = hkAsstEngine(); } catch (e2) { mode = '؟'; }
      var model = ''; try { model = (HK_ASST_ENGINE && HK_ASST_ENGINE.ok) ? 'مدل محلی بارگذاری‌شده' : 'فقط قاعده‌ای (بدون مدل محلی)'; } catch (e3) { model = '؟'; }
      out.push('# گزارش گفتگوی دستیار حساب‌کتاب');
      out.push('نسخهٔ نرم‌افزار: ' + appVer + ' | موتور دستیار: ' + mode + ' (spec v' + (typeof HK_ASST_SPEC_VERSION !== 'undefined' ? HK_ASST_SPEC_VERSION : '؟') + '، match v' + (typeof HK_ASST_MATCH_VERSION !== 'undefined' ? HK_ASST_MATCH_VERSION : '؟') + '، answer v' + (typeof HK_ASST_ANSWER_VERSION !== 'undefined' ? HK_ASST_ANSWER_VERSION : '؟') + '، export v' + HK_ASST_EXPORT_VERSION + ') | ' + model);
      out.push('زمان تهیهٔ گزارش: ' + hkAsstExpDate(Date.now()));
      var ymNow = ''; try { ymNow = currentYear + '/' + currentMonth; } catch (e4) {}
      out.push('ماه باز در نرم‌افزار: ' + ymNow + ' | تعداد پیام‌ها: ' + log.length);
      out.push('توضیح: «id» شناسهٔ پایدار ردیف در نرم‌افزار است. بخش «گزارش فنی» هر پاسخ از مسیر واقعی اجرا ثبت شده؛ «اطلاعات ثبت نشده» یعنی ثبت نشده، نه حدس.');
      out.push('');
      if (!log.length) { out.push('(هنوز پیامی در این گفتگو نیست.)'); return out.join('\n'); }
      log.forEach(function (msg, i) {
        var me = msg.role === 'user';
        out.push('---');
        out.push('## ' + (i + 1) + ') ' + (me ? 'کاربر' : 'دستیار') + (msg.at ? ' — ' + hkAsstExpDate(msg.at) : ''));
        out.push(String(msg.text == null ? '' : msg.text));
        if (!me) {
          if (msg.suggestions && msg.suggestions.length) out.push('گزینه‌های پیشنهادی (دکمه‌ها): ' + msg.suggestions.map(function (s) { return '«' + s + '»'; }).join('، '));
          if (msg.kind === 'result' || msg.data) { out.push(''); hkAsstExpData(msg, out); }
          if (msg.cmd && msg.cmd.understood) out.push('«فهمیدم» نمایش‌داده‌شده: ' + msg.cmd.understood);
          if (msg._clicks && msg._clicks.length) { out.push('کلیک‌های کاربر روی این پاسخ:'); msg._clicks.forEach(function (c) { out.push('- ' + (c.at ? hkAsstExpDate(c.at) : '') + ' | ' + c.kind + ' | id=' + (c.id || '—') + ' | «' + (c.desc || '') + '»' + (c.found === true ? ' | ردیف در جدول پیدا و روشن شد' : c.found === false ? ' | ردیف در جدول پیدا نشد' : ' | نتیجهٔ باز شدن: ثبت نشده')); }); }
          if (msg._feedback) out.push('بازخورد کاربر: ' + (msg._feedback === 'good' ? 'درست بود ✓' : 'اشتباه بود ×'));
          out.push('');
          hkAsstExpTrace(msg, out);
        }
      });
      out.push('---');
      out.push('پایان گزارش: ' + log.length + ' پیام، همهٔ پیام‌های این گفتگو کپی شد' + (log.some(function (m) { return m.data && m.data.count != null && m.data.items && m.data.count > m.data.items.length; }) ? '؛ جز ردیف‌هایی که خودِ پاسخ در رابط نشان نداده (در بالا مشخص است)' : '') + '.');
      return out.join('\n');
    }
    function hkAsstCopyAll() {
      var txt = ''; try { txt = hkAsstExportText(); } catch (e) { txt = 'خطا در ساخت گزارش: ' + String(e && e.message || e); }
      var done = function (ok) { try { showToast(ok ? 'گفتگو و گزارش فنی کپی شد.' : 'کپی نشد.'); } catch (e2) {} };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(hkAsstCopyFallback(txt)); });
        else done(hkAsstCopyFallback(txt));
      } catch (e3) { done(hkAsstCopyFallback(txt)); }
      return txt;
    }
    function hkAsstCopyFallback(txt) {
      try { var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0;'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return !!ok; } catch (e) { return false; }
    }
