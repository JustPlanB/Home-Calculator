    /* ===== ۱.۴.۵۳-آزمایشی: مسیریاب نیت (Intent Router) + هستهٔ اجرای امن (فقط با «آزمایش موتور جدید دستیار») =====
       یک درخواست = یک تصمیم Router (منجمد) = یک مسیر. لایه‌های پایین‌تر فقط می‌توانند «نمی‌توانم» بگویند (Decline)، نه مسیر را عوض کنند.
       مسیرهای غیرمالی با همان کد و متن Legacy پاسخ می‌گیرند (hkAsstAskLegacy پس از تأیید خشکِ تحلیلگر)؛ فقط مسیرهای مالی به موتور جدید می‌رسند.
       همهٔ ابزارها فقط‌خواندنی‌اند؛ پیش از اجرا اعتبارسنجی (validatePlan) و هر ابزار با آرگومان یکسان حداکثر یک بار اجرا می‌شود (نگهبان 18t). */
    var HK_ROUTES = ['finance_query', 'conversation', 'navigation', 'app_setting', 'write_operation', 'refusal', 'correction', 'clarification', 'date_time_meta', 'unknown'];
    var HK_ROUTE_BOOT = Math.random().toString(36).slice(2, 7), _hkRouteN = 0;
    function hkRouteNorm(q) { return hkAsstNorm(q).replace(/[،,؟?!.؛:"«»()\/]/g, ' ').replace(/\s+/g, ' ').trim(); }
    var HK_RT_NAVV = /(^| )(برو|ببر|بریم|ببرم|ببرمت|برگرد|برگردم|برگردیم|بازگرد|باز کن|بازکن|بازش کن|هدایت کن|هدایتم کن|منو ببر|بیا)( |$)/;
    var HK_RT_NAVW = { 'برگرد': 1, 'برگردم': 1, 'برگردیم': 1, 'بازگرد': 1, 'برو': 1, 'ببر': 1, 'بریم': 1, 'ببرم': 1, 'ببرمت': 1, 'بیا': 1, 'هدایت': 1, 'هدایتم': 1, 'منو': 1 };
    var HK_RT_DATE = /(^| )(تاریخ|تاریخی|ساعت|امروز چندمه|چندمه|چندم|چه روزی|چه روزیه|چه ماهی|چه ماهیه|چه سالی|روز هفته)( |$)/;
    var HK_RT_FINN = /(خرج|هزینه|مخارج|درآمد|درامد|دخل|تراکنش|ردیف|تنخواه|قرض|بدهی|طلب|مبلغ|جمع|مجموع|تعداد|میانگین|بیشترین|کمترین|موجودی|مانده|قسط|بودجه|پس ?انداز|کارت|حساب)/;
    var HK_RT_CHATIN = /(بتونیم|می ?تونیم|میتونیم|می ?توانیم|میتوانیم|بیا) .*(صحبت|حرف|گپ|چت)|(صحبت|حرف|گپ) (بزنیم|کنیم)/;
    var HK_RT_WEALTH = /(پولدار|ثروتمند|میلیونر|پول در|سرمایه گذاری|ثروت)/;
    var HK_RT_WRITE = /(^| )(حذف|پاک|پاکش|ویرایش|ثبتش|اضافه|ثبت کن|وارد کن|ایجاد کن|عوض کن|تغییر بده|اصلاح کن|تنظیم کن|کنسل کن|لغو کن|بنویس|ذخیره کن)( |$)/;
    var HK_RT_CORR = /^(نه|نخیر|اشتباه)\b.*(منظور|بود|نبود)|(^| )(منظورم|منظور من)( |$)|اشتباه (فهمیدی|گرفتی|شد)|درست نفهمیدی|اینطور نبود|این نبود/;
    /* «نقش» واژه‌ها: دستور و پرکننده؛ هرگز عبارت جست‌وجو نیستند */

    /* پاسخ به پرسش روشن‌کنندهٔ در انتظار فقط وقتی «شبیه پاسخ» باشد؛ پرسش تازه پرسش تازه است (پرسش در انتظار می‌ماند تا ۱۵ دقیقه) */
    /* پیام فقط تغییر ماه است («مهر چطور؟»، «آذر چی؟»): نه پاسخ به پرسش در انتظار و نه پرسش تازه */
    function hkCoreIsMonthTok(w) { try { return hkAsstMonthsIn(w).length > 0; } catch (e) { return false; } }
    var HK_CORE_TIME_FILL = /^(چطور|چطوره|چی|چیه|چقدر|چقدره|چقد|و|هم|برای|پس|اگه|اگر|بود|شد|رو|را)$/;
    function hkCoreTimeOnly(T) {
      var ws = String(T || '').split(' ').filter(Boolean); if (!ws.length || ws.length > 4) return false;
      var months = ws.filter(hkCoreIsMonthTok); if (!months.length) return false;
      return ws.every(function (w) { return hkCoreIsMonthTok(w) || HK_CORE_TIME_FILL.test(w) || HK_CORE_TIME_FILL.test(hkAsstKey(w)); });
    }
    function hkRouteLooksLikeAnswer(T, c) {
      var words = T ? T.split(' ') : []; if (!words.length || words.length > 4) return false;
      if (c.correction && c.correction.kind === 'project_pick') { try { return hkAsstSubjects().some(function (s) { return T.split(' ').some(function (w) { return hkAsstKey(w) === hkAsstKey(s.name); }) || hkAsstKey(T) === hkAsstKey(s.name); }); } catch (e) { return false; } }
      var A = c.ask;
      if (A && A.reason === 'unresolved_term' && hkCoreTimeOnly(T)) return false;
      if (A) {
        var hasFin = HK_RT_FINN.test(T) || /[0-9۰-۹]/.test(T), months = 0; try { months = hkAsstMonthsIn(T).length; } catch (eM) { months = 0; }
        if (A.reason === 'unresolved_term' || A.reason === 'typo_tie') return !hasFin && !months;
        if (A.reason === 'number_without_role') return /(تعداد|مبلغ|تومان|تومن|پول)/.test(T);
        if (A.reason === 'entity_unknown') { try { return hkAsstSubjects().some(function (s) { return T.split(' ').some(function (w) { return hkAsstKey(w) === hkAsstKey(s.name); }); }); } catch (eE) { return false; } }
      }
      var P = c.pending && c.pending.req && c.pending.req.ambiguity && c.pending.req.ambiguity[0]; if (!P) return false;
      if (P.reason === 'tab_ambiguous' || P.reason === 'txn_type_unspecified') return /(خرج|هزینه|مخارج|برداشت|درآمد|درامد|واریز|دریافتی)/.test(T);
      if (P.reason === 'tab_switch_subject') return /(همون|همین|همان|کل|همه|همش|تمام)/.test(T);
      return false;
    }
    function hkRouteProbeLegacy(q) {
      var spec = null; try { spec = hkAsstAnalyze(q, { prev: null }); } catch (e) { spec = null; }
      return spec;
    }
    function hkRouteOwnNav(T) {
      if (!HK_RT_NAVV.test(T)) return null;
      var words = T.split(' ').filter(function (w) { return w && !HK_ASST_NAV_FILL[w] && !HK_RT_NAVW[w]; }), P = words.join(' ');
      if (!P) return { nav: null, P: '' };
      var nav = null; try { nav = hkAsstFindNav(P); } catch (e) { nav = null; }
      return { nav: nav, P: P };
    }
    /* تصمیم Router؛ خروجی منجمد */
    function hkRoute(q, c) {
      var T = hkRouteNorm(q), ev = [];
      var R = function (route, conf, reason, extra) { return Object.freeze(Object.assign({ v: 1, route: route, confidence: conf, reason: reason, evidence: ev.slice(), alternatives: [] }, extra || {})); };
      var words = T ? T.split(' ') : [], hasFin = HK_RT_FINN.test(T);
      if (/^نظر\s*[:：]/.test(String(q).trim())) { ev.push({ rule: 'R-FB-COMMENT' }); return R('conversation', 1, 'feedback_comment'); }
      /* ۱) نوشتن: بدون استثنا رد می‌شود (جملهٔ پرسشیِ دارای سنجه مثل «اضافه خرج چقدر بود» نوشتن نیست) */
      var measureQ = /(چقدر|چند|جمع|مجموع|میانگین|تعداد)/.test(T);
      if (HK_RT_WRITE.test(T) && !(measureQ && !/(کن|بده|بکن)( |$)/.test(T))) { ev.push({ rule: 'R-WRITE' }); return R('write_operation', 0.95, 'write_verb'); }
      /* ۲) ناوبری با فعل ناوبری و مقصد شناخته‌شده، پیش از هر ابزار مالی */
      var on = hkRouteOwnNav(T);
      if (on && on.nav) { ev.push({ rule: 'R-NAV-OWN', target: on.nav.id }); return R('navigation', 0.95, 'nav_verb+known_target', { target: { kind: 'nav', id: on.nav.id } }); }
      var spec = hkRouteProbeLegacy(q), act = spec && spec.action, why = spec && spec.trace ? (spec.trace.filter(function (t) { return t.slot === 'action'; }).map(function (t) { return t.detail || ''; }).join(' ')) : '';
      if (act === 'app_action') { ev.push({ rule: 'R-LEGACY-APP' }); return R('app_setting', 0.9, 'legacy_app_action'); }
      /* «نشونم بده/بیار» با نشانهٔ مالی (خرج، دسته…) درخواست نمایش داده است، نه رفتن به بخش؛ فقط فعل صریح ناوبری یا جملهٔ بی نشانهٔ مالی ناوبری می‌شود */
      if (act === 'navigate' && (HK_RT_NAVV.test(T) || !hasFin)) { ev.push({ rule: 'R-LEGACY-NAV' }); return R('navigation', 0.9, 'legacy_navigate'); }
      if (on && !on.nav && on.P) { ev.push({ rule: 'R-NAV-UNKNOWN-TARGET' }); return R('navigation', 0.6, 'nav_verb_unknown_target'); }
      /* ۳) تاریخ و ساعت */
      if (HK_RT_DATE.test(T) && !HK_RT_FINN.test(T.replace(/(^| )(تاریخ|ساعت)( |$)/g, ' '))) { ev.push({ rule: 'R-DATE' }); return R('date_time_meta', 0.9, 'date_time_question'); }
      if (act === 'chat' && /(^|:)(DATE|TIME|DLEFT)/.test(why)) { ev.push({ rule: 'R-LEGACY-DATE' }); return R('date_time_meta', 0.9, 'legacy_date_chat'); }
      if (act === 'refuse' && /write_operation/.test(JSON.stringify(spec.clarification || '') + why)) return R('write_operation', 0.9, 'legacy_write');
      /* ۳.۴) درخواست مشاورهٔ پس‌انداز (چطور پس‌انداز کنم / چطوری پول کنار بذارم) = advice، نه گزارش عمومی و نه ابزار savings */
      if (hkNluAdvisoryKind(q)) { ev.push({ rule: 'R-ADVISORY' }); return R('finance_query', 0.85, 'savings_advice'); }
      if (hkNluSavingsStatus(q)) { ev.push({ rule: 'R-SAVINGS-STATUS' }); return R('finance_query', 0.85, 'savings_status'); }
      if (hkNluForecastAsk(q)) { ev.push({ rule: 'R-FORECAST' }); return R('finance_query', 0.85, 'forecast'); }
      /* ۳.۵) پرسش دربارهٔ علتِ پرسشِ خود دستیار («چرا این سؤال رو از من می‌پرسی؟»): گفتگوست، نه درخواست مالی و نه پاسخ به پرسش در انتظار */
      if (/(^| )(چرا|برای چی|واسه چی|به چه دلیل)( |$).*(س[وؤ]ال|پرسش).*(می ?پرسی|میپرسی|می ?پرسید|می ?کنی)|^(چرا|برای چی|واسه چی) (می ?پرسی|میپرسی|می ?پرسید)( |$)/.test(T) && !hasFin) { ev.push({ rule: 'R-WHY-ASKED' }); return R('conversation', 0.9, 'why_asked'); }
      /* ۳.۸) تغییر فقط ماه در میانهٔ پرسشِ «واژهٔ ناشناخته»: همان پرسش (و واژه) می‌ماند (۴.۳) */
      if (c && c.ask && c.ask.reason === 'unresolved_term' && hkCoreTimeOnly(T)) { ev.push({ rule: 'R-ASK-TIME' }); return R('clarification', 0.8, 'ask_time_change'); }
      /* ۴) اصلاح */
      if (HK_RT_CORR.test(T)) { ev.push({ rule: 'R-CORR' }); return R('correction', 0.85, 'user_correction'); }
      /* ۵) گفتگو و رد */
      if (HK_RT_CHATIN.test(T) || (HK_RT_WEALTH.test(T) && !/(خرج|هزینه|درآمد|تراکنش|تنخواه)/.test(T))) { ev.push({ rule: 'R-CHAT-OWN' }); return R('conversation', 0.85, 'chat_or_advice_out_of_scope'); }
      if (act === 'chat') { ev.push({ rule: 'R-LEGACY-CHAT' }); return R('conversation', 0.9, 'legacy_chat'); }
      if (act === 'refuse') { ev.push({ rule: 'R-LEGACY-REFUSE' }); return R('refusal', 0.9, 'legacy_refuse'); }
      /* ۶) پاسخ به پرسش روشن‌کنندهٔ در انتظار؛ تغییر فقط ماه در میانهٔ پرسشِ «واژهٔ ناشناخته» همان پرسش را نگه می‌دارد (۴.۳) */
      if (c && hkRouteLooksLikeAnswer(T, c)) { ev.push({ rule: 'R-PENDING' }); return R('clarification', 0.85, 'answers_pending'); }
      /* ۷) مالی */
      var codes = []; try { codes = hkAsstPreCodes(T) || []; } catch (e) { codes = []; }
      var finCodes = codes.filter(function (cd) { return HK_ASST_CHAT_CODES.indexOf(cd) < 0; });
      var dataHit = false; try { var dw = hkAsstDataWords(); dataHit = words.some(function (w) { var k = hkAsstKey(w); return dw.some(function (d) { return d.key === k; }); }); } catch (e2) { dataHit = false; }
      var follow = c && c.last && /(^| )(فقط|حالا|هم|همش|همه|تمام|کل|اونا|اینا|همون|همین)( |$)|(ش|شون|شو)( |$)/.test(T);
      if (hasFin || finCodes.length || dataHit || /[0-9۰-۹]/.test(T) || follow) { ev.push({ rule: 'R-FIN', codes: finCodes.length, data: dataHit }); return R('finance_query', hasFin || finCodes.length ? 0.9 : 0.7, 'finance_markers'); }
      ev.push({ rule: 'R-NONE' }); return R('unknown', 0.3, 'no_rule');
    }

    /* ---------- ساخت پاسخ‌ها ---------- */
    function hkCoreReply(dec, o, turnId) {
      var r = Object.assign({ role: 'bot', kind: 'text', text: '', suggestions: [], final: true, engine: 'core' }, o || {});
      r.reply_id = 'r-' + turnId; r.route = dec.route;
      r.nlu = Object.assign({ route: dec.route, reason: dec.reason, confidence: dec.confidence, decision_id: 'd-' + turnId }, r.nlu || {});
      return r;
    }
    function hkCoreAsk0(msg) { return { role: 'bot', kind: 'text', text: msg.text, suggestions: msg.sug || [], chipRaw: true, final: true, decision: 'ask' }; }

    /* ---------- اعتبارسنجی پیش از اجرا (Safety Layer) ---------- */
    function hkCoreValidate(plan, dec) {
      var v = [], t = plan && plan.cmd && HK_ASST_TOOLS[plan.cmd.tool], a = (plan && plan.cmd && plan.cmd.args) || {};
      if (!t || t.readOnly !== true) v.push('S1_tool_not_allowed');
      if (['finance_query', 'clarification', 'correction'].indexOf(dec.route) < 0) v.push('S2_route_mismatch');
      if (t) Object.keys(a).forEach(function (k) { if (t.args.indexOf(k) < 0) v.push('S3_arg_not_allowed:' + k); });
      var bad = false;
      [a.text].concat(a.textAny || []).forEach(function (s) { String(s || '').split(/\s+/).forEach(function (w) { if (w && (HKNLU2.ROLE.cmd.test(hkAsstKey(w)) || HKNLU2.ROLE.fill.test(hkAsstKey(w)))) bad = true; }); });
      if (bad) v.push('S4_role_word_in_search');
      if (a.month != null && (a.month < 1 || a.month > 12)) v.push('S5_bad_month');
      if (a.dateFrom && a.dateTo && hkAsstDateKey(a.dateFrom) > hkAsstDateKey(a.dateTo)) v.push('S5_bad_range');
      if (a.amountMin != null && a.amountMax != null && a.amountMin > a.amountMax) v.push('S5_bad_amount_range');
      if (a.project) { var ok = false; try { ok = hkAsstSubjects().some(function (s) { return s.name === a.project || s.id === a.project; }); } catch (e) { ok = false; } if (!ok) v.push('S6_unknown_project'); }
      return v;
    }

    /* ---------- پرسش در انتظار عمومی: بازنویسیِ پرسش اصلی با پاسخ و اجرای دوبارهٔ کامل (بی ابزار پیش از تکمیل) ---------- */
    function hkCoreReplaceToken(q, termKey, repl) {
      var done = false, out = String(q).split(/(\s+)/).map(function (w) { if (!done && w.trim() && hkAsstKey(w.replace(/[،,؟?!.؛:"«»()]/g, '')) === termKey) { done = true; return w.replace(/[^،,؟?!.؛:"«»()]+/, repl); } return w; }).join('');
      return done ? out : null;
    }
    function hkCoreAskRewrite(T, c) {
      var A = c.ask; if (!A) return null;
      if (A.reason === 'unresolved_term' || A.reason === 'typo_tie') return hkCoreReplaceToken(A.q, hkAsstKey(A.term), T);
      if (A.reason === 'number_without_role') {
        var tag = /تعداد/.test(T) ? ' تا' : /(مبلغ|تومان|تومن|پول)/.test(T) ? ' تومن' : ''; if (!tag || !A.num) return null;
        return hkCoreReplaceToken(A.q, hkAsstKey(A.num), A.num + tag);
      }
      if (A.reason === 'entity_unknown') {
        var pick = null; try { pick = hkAsstSubjects().filter(function (s) { return T.split(' ').some(function (w) { return hkAsstKey(w) === hkAsstKey(s.name); }); })[0]; } catch (e) { pick = null; }
        return pick ? String(A.q).replace(/(^|\s)(یه|یک|یکی)?\s*تنخواه(?=\s|$)/, '$1تنخواه ' + pick.name) : null;
      }
      return null;
    }
    /* ۱.۴.۵۴: اصلاح املایی مبهم: اگر دو واژهٔ دادهٔ کاربر هم‌فاصله‌اند حدس نمی‌زنیم */
    function hkCoreTypoTie(r) {
      var cs = r.corrections || [], dw = []; if (!cs.length) return null;
      try { dw = hkAsstDataWords(); } catch (e) { return null; }
      for (var i = 0; i < cs.length; i++) {
        var fk = hkAsstKey(cs[i].from), best = 9, list = [];
        dw.forEach(function (d) { var x = hkAsstDist(fk, d.key, 2); if (x <= 2) { if (x < best) { best = x; list = [d.word]; } else if (x === best && list.indexOf(d.word) < 0) list.push(d.word); } });
        if (list.length > 1) return { from: cs[i].from, options: list.slice(0, 4) };
      }
      return null;
    }

    /* ---------- مالی ---------- */
    function hkCoreApplyAlias(q, c) {
      var al = c && c.alias, out = q; if (!al) return out;
      Object.keys(al).forEach(function (k) { var x = hkCoreReplaceToken(out, k, al[k]); if (x) out = x; });
      return out;
    }
    function hkCoreAdvice(q, dec, c, turnId, cx) {
      var plan = hkNluAdvicePlan(hkNluAdvisoryKind(q) || 'advice', q);
      if (!plan) return hkCoreReply(dec, hkCoreAsk0({ text: 'ماه بازِ برنامه را نتوانستم بخوانم؛ یک ماه را باز کن و دوباره بپرس.' }), turnId);
      var viol = hkCoreValidate(plan, dec);
      if (viol.length) { cx.violations = viol; return hkCoreReply(dec, hkCoreAsk0({ text: 'نتونستم درخواستت رو با اطمینان بفهمم؛ یه بار دیگه دقیق‌تر بگو.' }), turnId); }
      var fr = hkNluExecute(plan);
      hkConvCommitAnswer(c, { cmd: plan.cmd, req: null, empty: !!(fr && fr.data && fr.data.empty), mentions: [], reply_id: 'r-' + turnId });
      hkConvSaveScratch(c);
      fr.reply_id = 'r-' + turnId; fr.route = dec.route; fr.engine = 'core';
      fr.nlu = { route: dec.route, reason: dec.reason, confidence: dec.confidence, decision_id: 'd-' + turnId, tool: plan.cmd.tool, args: plan.cmd.args, executed: true, op: 'advice' };
      return fr;
    }
    function hkCoreFinance(q, dec, c, turnId, cx) {
      var S, t, g, r;
      if (dec.reason === 'savings_advice') return hkCoreAdvice(q, dec, c, turnId, cx);
      /* وضعیت پس‌انداز و پیش‌بینی: همان ابزارهای savings/forecast (خواندنی) از مسیر Chain؛ بدون تفسیر مالی عمومی */
      if (dec.reason === 'savings_status' || dec.reason === 'forecast') return hkCoreFallbackChain(q, dec, c, turnId, cx, dec.reason);
      q = hkCoreApplyAlias(q, c);
      /* خطای موتور فهم پیش از هر اجرا: همان مسیر مالی با Chain (بی تکرار؛ ابزار هنوز اجرا نشده) */
      try { S = hkConvV2State(c); t = HKNLU2.turn(q, HKNLU.worldFromApp(), S); g = t.gate; r = t.request; } catch (eU) { return hkCoreFallbackChain(q, dec, c, turnId, cx, 'exception:' + String(eU && eU.message || eU).slice(0, 60)); }
      cx.interp = hkNluSnap(t);
      /* Router مالی گفته؛ اگر لایهٔ فهم چیز دیگری می‌گوید فقط «نمی‌توانم» است، نه تغییر مسیر */
      if (g.route === 'clarify') {
        if (g.reason === 'not_understood') return hkCoreFallbackChain(q, dec, c, turnId, cx, 'not_understood');
        var cr = hkNluClarify(t);
        if (!cr) return hkCoreFallbackChain(q, dec, c, turnId, cx, 'clarify_no_text:' + g.reason);
        HKNLU2.commit(S, t, null); c.pending = S.pending;   /* پرسش در انتظار برای پاسخ بعدی؛ رکورد «آخرین پاسخ» دست نمی‌خورد */
        c.ask = null;
        if (g.reason === 'number_without_role') { var nm = /[0-9۰-۹][0-9۰-۹٬,.٫]*/.exec(q); if (nm) c.ask = { reason: 'number_without_role', q: q, num: nm[0] }; }
        else if (g.reason === 'entity_unknown') c.ask = { reason: 'entity_unknown', q: q };
        return hkCoreReply(dec, Object.assign(cr, { kind: 'text' }), turnId);
      }
      if (g.route !== 'execute') return hkCoreReply(dec, hkCoreAsk0({ text: 'این را با اطمینان نفهمیدم؛ می‌شه دقیق‌تر بگی چی رو حساب کنم؟' }), turnId);
      /* واژهٔ نه در داده و نه در واژگان: هرگز بی‌صدا جست‌وجو یا حذف نمی‌شود؛ پیش از اجرا می‌پرسد */
      if ((r.unresolved_terms || []).length) {
        var ut = r.unresolved_terms[0].text, sg = []; try { sg = hkAsstSuggest(ut) || []; } catch (eS) { sg = []; }
        cx.declined = 'unresolved_term'; cx.unresolved = r.unresolved_terms.map(function (u) { return u.text; }); c.ask = { reason: 'unresolved_term', q: q, term: ut };
        return hkCoreReply(dec, hkCoreAsk0({ text: '«' + ut + '» رو توی ردیف‌ها، دسته‌ها، تنخواه‌ها و حساب‌هات پیدا نکردم. منظورت کدوم بود؟', sug: sg }), turnId);
      }
      var tie = hkCoreTypoTie(r);
      if (tie) { cx.declined = 'typo_tie'; c.ask = { reason: 'typo_tie', q: q, term: tie.from }; return hkCoreReply(dec, hkCoreAsk0({ text: '«' + tie.from + '» به چند واژهٔ ثبت‌شده شبیه است؛ منظورت کدوم بود؟', sug: tie.options }), turnId); }
      var plan = hkNluPlan(t);
      if (!plan) return hkCoreFallbackChain(q, dec, c, turnId, cx, 'no_plan:' + (r.measure.op || 'none'));
      var viol = hkCoreValidate(plan, dec);
      if (viol.length) { cx.violations = viol; return hkCoreReply(dec, hkCoreAsk0({ text: 'نتونستم درخواستت رو با اطمینان بفهمم؛ یه بار دیگه دقیق‌تر بگو (مثلاً «خرج اسنپ این ماه»).' }), turnId); }
      var fr = hkNluExecute(plan);
      var d = fr && fr.data, empty = !!(d && ((d.count === 0) || (d.groups && !d.groups.length) || (d.total === 0 && d.items)));
      HKNLU2.commit(S, t, fr && fr.kind === 'result' ? { empty: empty } : { error: true });
      var mentions = (S.last && S.last.mentions) || [];
      hkConvCommitAnswer(c, { cmd: plan.cmd, req: t.request, empty: empty, mentions: mentions, reply_id: 'r-' + turnId });
      try { hkAsstSetTarget(fr); hkAsstMissedLog(q, fr); } catch (e) {}
      hkConvSaveScratch(c);
      fr.reply_id = 'r-' + turnId; fr.route = dec.route; fr.engine = 'core';
      fr.nlu = Object.assign({ route: dec.route, reason: dec.reason, confidence: dec.confidence, decision_id: 'd-' + turnId }, hkNluSnap(t, { tool: plan.cmd.tool, args: plan.cmd.args, executed: true }));
      return fr;
    }
    /* موتور فهم نتوانست؛ همان مسیر مالی با موتور Chain (از همان حافظهٔ مرجع) تا جایی که فقط داده می‌خواند */
    function hkCoreFallbackChain(q, dec, c, turnId, cx, why) {
      cx.fallback = why;
      var spec = hkRouteProbeLegacy(q), act = spec && spec.action, side = spec && (spec.app_actions || []);
      if (act === 'chat' || act === 'refuse' || act === 'navigate' || act === 'app_action' || (side && side.some(function (x) { return x && x.kind !== 'open_target'; }))) {
        cx.declined = 'legacy_wants_non_finance:' + act;
        return hkCoreReply(dec, hkCoreAsk0({ text: 'منظورت را کامل نفهمیدم. می‌خوای دربارهٔ خرج، درآمد، تنخواه یا قرض‌هات چیزی بپرسی؟ مثلاً «خرج این ماه چقدر شد؟»', sug: HK_ASST_EXAMPLES_TEXT() }), turnId);
      }
      var rep = null;
      try { rep = hkAsstAskChain(q); } catch (e) { rep = null; }
      if (!rep && side && side.some(function (x) { return x && x.kind === 'open_target'; })) { try { rep = hkAsstAskLegacy(q); } catch (e2) { rep = null; } }
      if (!rep) return hkCoreReply(dec, hkCoreAsk0({ text: 'منظورت را کامل نفهمیدم؛ می‌شه جور دیگری بپرسی؟ مثلاً «خرج اسنپ این ماه».', sug: HK_ASST_EXAMPLES_TEXT() }), turnId);
      rep.reply_id = 'r-' + turnId; rep.route = dec.route; rep.engine = rep.engine || 'chain';
      rep.nlu = Object.assign({ route: dec.route, reason: dec.reason, confidence: dec.confidence, decision_id: 'd-' + turnId, via: 'chain_fallback', fallback: why }, rep.nlu || {});
      return rep;
    }

    /* ---------- اصلاح و پاسخ روشن‌کننده ---------- */
    function hkCoreCorrection(q, dec, c, turnId, cx) {
      var T = hkRouteNorm(q), last = hkConvLastReq(c);
      if (!last) return hkCoreReply(dec, hkCoreAsk0({ text: 'دربارهٔ کدوم پرسش؟ اول سؤالت رو بپرس، بعد هر وقت خواستی بگو «منظورم … بود».' }), turnId);
      var names = []; try { names = hkAsstSubjects().map(function (s) { return s.name; }); } catch (e) { names = []; }
      if (/تنخواه/.test(T) && /(دیگه|دیگر|دیگری|نبود|اشتباه|غلط)/.test(T)) {
        c.correction = { kind: 'project_pick', frame: JSON.parse(JSON.stringify(last)), options: names, at: Date.now() };
        return hkCoreReply(dec, hkCoreAsk0({ text: names.length ? 'کدوم تنخواه رو می‌خواستی؟' : 'هنوز تنخواه‌ای ثبت نکرده‌ای.', sug: names.slice(0, 6) }), turnId);
      }
      var fr = JSON.parse(JSON.stringify(last)), changed = false;
      if (/ماه (قبل|پیش|گذشته)/.test(T)) { var o = HKNLU.worldFromApp().open, pm = o.m === 1 ? 12 : o.m - 1, py = o.m === 1 ? o.y - 1 : o.y; fr.time = { kind: 'month', y: py, m: pm, origin: 'explicit' }; changed = true; }
      else if (/(^| )(درآمد|درامد)( |$)/.test(T)) { fr.txn_type = { value: 'income', origin: 'word' }; changed = true; }
      else if (/(^| )(خرج|هزینه)( |$)/.test(T)) { fr.txn_type = { value: 'expense', origin: 'word' }; changed = true; }
      if (!changed) return hkCoreReply(dec, hkCoreAsk0({ text: 'چی رو اشتباه فهمیدم؟ بگو منظورت کدوم ماه، نوع (خرج یا درآمد) یا تنخواه بود.' }), turnId);
      return hkCoreRunFrame(q, fr, dec, c, turnId, cx, 'correction');
    }
    function hkCoreRunFrame(q, req, dec, c, turnId, cx, via) {
      req.ambiguity = []; req.resolution = via;
      var tm = HKNLU2.time(req, HKNLU.worldFromApp()), t = { request: req, gate: { route: 'execute', via: via }, time: tm, state_turn: c.turn };
      cx.interp = hkNluSnap(t);
      var plan = hkNluPlan(t);
      if (!plan) return hkCoreReply(dec, hkCoreAsk0({ text: 'این را نتونستم با همان شرط‌ها دوباره حساب کنم؛ سؤالت رو کامل بپرس.' }), turnId);
      var viol = hkCoreValidate(plan, dec);
      if (viol.length) { cx.violations = viol; return hkCoreReply(dec, hkCoreAsk0({ text: 'نتونستم درخواستت رو با اطمینان بفهمم؛ یه بار دیگه دقیق‌تر بگو.' }), turnId); }
      var fr = hkNluExecute(plan), d = fr && fr.data, empty = !!(d && ((d.count === 0) || (d.groups && !d.groups.length) || (d.total === 0 && d.items)));
      hkConvCommitAnswer(c, { cmd: plan.cmd, req: req, empty: empty, mentions: [], reply_id: 'r-' + turnId });
      try { hkAsstSetTarget(fr); } catch (e) {}
      hkConvSaveScratch(c);
      fr.reply_id = 'r-' + turnId; fr.route = dec.route; fr.engine = 'core';
      fr.nlu = Object.assign({ route: dec.route, reason: dec.reason, confidence: dec.confidence, decision_id: 'd-' + turnId }, hkNluSnap(t, { tool: plan.cmd.tool, args: plan.cmd.args, executed: true }));
      return fr;
    }
    function hkCoreClarification(q, dec, c, turnId, cx) {
      if (dec.reason === 'ask_time_change' && c.ask) {
        /* واژهٔ ناشناخته و پرسش اصلی می‌مانند؛ فقط ماه عوض می‌شود. تا معنای واژه روشن نشود چیزی اجرا نمی‌شود. */
        var Tm = hkRouteNorm(q).split(' ').filter(hkCoreIsMonthTok), kept = String(c.ask.q).split(/\s+/).filter(function (w) { return w && !hkCoreIsMonthTok(w); });
        c.ask.q = kept.concat(Tm).join(' ');
        return hkCoreReply(dec, hkCoreAsk0({ text: 'هنوز نگفتی «' + c.ask.term + '» یعنی چی؛ بگو تا برای ' + Tm.join(' ') + ' حساب کنم.' }), turnId);
      }
      var rq = hkCoreAskRewrite(hkRouteNorm(q), c);
      if (rq) {
        var A = c.ask; c.ask = null; cx.rewrote = A.reason;
        var rr = hkCoreFinance(rq, dec, c, turnId, cx);
        /* معنای تأییدشدهٔ واژهٔ ناشناخته (فقط وقتی پاسخ واقعاً اجرا شد) تا پایان همین گفتگو و همین فضای داده می‌ماند؛ بی ماندگاری و بی انتقال بین فضاها */
        if (A.reason === 'unresolved_term' && rr && rr.tool && A.term) { var ak = hkAsstKey(A.term), av = hkRouteNorm(q); if (ak && av && av.split(' ').length <= 4 && !HK_RT_WRITE.test(av)) { c.alias = c.alias || {}; c.alias[ak] = av; } }
        return rr;
      }
      var cor = c.correction;
      if (cor && cor.kind === 'project_pick') {
        var T = hkRouteNorm(q), pick = null; try { pick = hkAsstSubjects().filter(function (s) { return hkAsstKey(s.name) === hkAsstKey(T) || T.split(' ').some(function (w) { return hkAsstKey(w) === hkAsstKey(s.name); }); })[0]; } catch (e) { pick = null; }
        if (pick) {
          var fr = cor.frame; c.correction = null;
          fr.subject = (fr.subject || []).filter(function (s) { return s.type !== 'project'; }).concat([{ type: 'project', scope: 'one', values: [pick.name], origin: 'message' }]);
          if (fr.time && fr.time.origin === 'policy') fr.time = { kind: 'unspecified', origin: null };
          return hkCoreRunFrame(q, fr, dec, c, turnId, cx, 'clarified');
        }
        c.correction = null;
      }
      return hkCoreFinance(q, dec, c, turnId, cx);
    }

    /* ---------- هستهٔ یک نوبت ---------- */
    function hkCoreBegin() { var c = hkConvGet(); hkConvHydrate(c); return c; }
    function hkCoreAsk(q) {
      try { q = hkAsstColloq(q) || q; } catch (eCq) {}
      var c = hkConvGet(), turnId = HK_ROUTE_BOOT + '-' + (++_hkRouteN), cx = {}, rep = null, dec;
      c.turn++; hkConvHydrate(c);
      var g = hkExecGuardBegin(turnId);
      try {
        dec = hkRoute(q, c);
        hkAsstTraceStep('router', { route: dec.route, reason: dec.reason, confidence: dec.confidence, evidence: dec.evidence });
        var T = hkRouteNorm(q), r2;
        switch (dec.route) {
          case 'write_operation': rep = hkCoreReply(dec, { text: hkAsstChatReply('CHG'), decision: 'refuse', why: 'chat:CHG' }, turnId); break;
          case 'date_time_meta':
            /* «تاریخ و ساعت چنده؟»: هر دو را می‌گوید (قبلاً فقط تاریخ) */
            rep = hkCoreReply(dec, { text: /تاریخ/.test(T) && /(ساعت|زمان)/.test(T) ? hkAsstChatReply('DATE', [], T) + ' ' + hkAsstChatReply('TIME', [], T) : hkAsstChatReply(/ساعت/.test(T) && !/تاریخ/.test(T) ? 'TIME' : 'DATE', [], T) }, turnId); break;
          case 'refusal':
            r2 = null; try { r2 = hkAsstAskChain(q); } catch (eR) { r2 = null; }
            if (!r2 || r2.kind !== 'text') r2 = { text: 'این را نمی‌دانم؛ من فقط دربارهٔ خرج‌ها، درآمدها و حساب‌های خودت جواب می‌دهم.', decision: 'refuse', why: 'out_of_domain' };
            rep = hkCoreReply(dec, Object.assign({}, r2, { decision: 'refuse', kind: 'text' }), turnId); break;
          case 'navigation': case 'app_setting':
            if (dec.route === 'navigation' && dec.target) {
              var on = hkRouteOwnNav(T), nav = on && on.nav;
              if (nav) { hkAsstNavGo(nav); rep = hkCoreReply(dec, { text: hkAsstPick(['باشه، «' + nav.name + '» رو باز می‌کنم.', 'حله، می‌برمت به «' + nav.name + '».']), why: 'navigate' }, turnId); break; }
            }
            r2 = hkAsstAskLegacy(q); rep = hkCoreReply(dec, r2, turnId); break;
          case 'conversation':
            if (dec.reason === 'why_asked') { var wq = c && c.ask && c.ask.q ? ' سؤالم این بود: «' + c.ask.q + '»' : ''; rep = hkCoreReply(dec, { text: 'چون مطمئن نشدم منظورت دقیقاً چیه و نمی‌خوام حدس بزنم و عددی بگم که غلط باشه. با یه جواب کوتاه، همون پرسشت رو ادامه می‌دم.' + wq }, turnId); break; }
            if (dec.reason === 'feedback_comment') { var okc = hkFbComment(String(q).replace(/^\s*نظر\s*[:：]\s*/, '')); rep = hkCoreReply(dec, { text: okc ? 'نظرت کنار آخرین بازخورد، فقط روی همین گوشی ثبت شد (در خروجی نمی‌آید). ممنون.' : 'اول زیر یکی از پاسخ‌ها درست یا نادرست بودنش رو بزن، بعد نظرت رو بنویس.' }, turnId); break; }
            if (/(بتونیم|می ?تونیم|میتونیم|می ?توانیم|میتوانیم|بیا) .*(صحبت|حرف|گپ|چت)|(صحبت|حرف|گپ) (بزنیم|کنیم)/.test(T)) rep = hkCoreReply(dec, { text: 'حتماً؛ گپ کوتاه اشکالی نداره. ولی کار اصلی من حساب‌وکتاب خودته: خرج، درآمد، تنخواه و قرض‌هات. چی تو ذهنته؟' }, turnId);
            else if (HK_RT_WEALTH.test(T)) rep = hkCoreReply(dec, { text: 'مشاورهٔ ثروتمند شدن یا سرمایه‌گذاری از من برنمیاد. ولی می‌تونم نشونت بدم پولت کجا خرج می‌شه و چطور می‌شه کمتر خرج کرد؛ مثلاً بپرس «چطور کمتر خرج کنم؟».', sug: ['چطور کمتر خرج کنم؟'] }, turnId);
            else { r2 = hkAsstAskLegacy(q); rep = hkCoreReply(dec, r2, turnId); }
            break;
          case 'correction': rep = hkCoreCorrection(q, dec, c, turnId, cx); break;
          case 'clarification': rep = hkCoreClarification(q, dec, c, turnId, cx); break;
          case 'finance_query': c.ask = null; rep = hkCoreFinance(q, dec, c, turnId, cx); break;
          default: rep = hkCoreReply(dec, hkCoreAsk0({ text: 'منظورت را کامل نفهمیدم. می‌خوای دربارهٔ خرج، درآمد، تنخواه یا قرض‌هات چیزی بپرسی؟ مثلاً «خرج این ماه چقدر شد؟»', sug: HK_ASST_EXAMPLES_TEXT() }), turnId);
        }
      } catch (e) {
        rep = { role: 'bot', kind: 'text', text: 'یه مشکلی پیش اومد؛ دوباره امتحان کن.', final: true, engine: 'core', reply_id: 'r-' + turnId, nlu: { route: dec ? dec.route : 'unknown', reason: 'exception' } };
        cx.error = String(e && e.message || e);
      } finally {
        var sm = hkExecGuardEnd();
        if (dec && sm && sm.real > 0 && ['finance_query', 'clarification', 'correction'].indexOf(dec.route) < 0) cx.violations = (cx.violations || []).concat(['S2_route_executed_tool']);
        if (rep) { rep.nlu = rep.nlu || {}; rep.nlu.exec = sm; Object.keys(cx).forEach(function (k) { rep.nlu[k] = cx[k]; }); }
        try { if (rep && !(rep.kind === 'result' && rep.engine === 'core')) hkConvCommitLegacy(c, rep); else hkConvSaveScratch(c); } catch (e3) {}
        hkAsstTraceStep('core', { route: dec && dec.route, exec: sm });
      }
      return rep;
    }
