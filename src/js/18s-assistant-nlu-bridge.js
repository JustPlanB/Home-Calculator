    /* ===== ۱.۴.۵۲-آزمایشی: پل «موتور جدید دستیار» (Request v2؛ 18p/18q/18r) به ابزارهای فعلی =====
       طرح: docs/assistant-nlu/runtime-integration-design-fa.md
       - فقط وقتی کاربر در «ابزارهای دستیار» گزینهٔ «آزمایش موتور جدید دستیار» را روشن کند (کلید _asstNluExp = '1'؛ پیش‌فرض خاموش).
         با کلید خاموش هیچ تابعی از موتور جدید صدا زده نمی‌شود و دستیار دقیقاً مثل قبل کار می‌کند.
       - موتور جدید فقط می‌فهمد؛ اجرا با همان ابزارها و همان hkAsstFinish (یک نقطهٔ اجرا، همان متن، کارت، جدول و نمودار).
       - بازگشت به موتور فعلی فقط «پیش از» اجرای ابزار (خطا، گپ/راهنما، «نفهمیدم»، سنجه یا فیلتری که پل ندارد)؛ پس از اجرا هرگز
         (پرچم executed)، پس هیچ درخواستی دو بار اجرا نمی‌شود.
       - زمینه‌ها جدا: موتور جدید وضعیت خودش را دارد؛ هر بار یک موتور پاسخ داده‌ای بدهد، زمینهٔ دیگری باطل می‌شود.
       - بازخورد آزمایش فقط روی همین گوشی (_asstNluFb)؛ هیچ ارسالی به سرور نیست. */
    var HK_NLU_EXP_KEY = STORAGE_KEY + '_asstNluExp';
    var HK_NLU_FB_KEY = STORAGE_KEY + '_asstNluFb';
    var _hkNlu = { S: null, at: 0 };
    function hkNluExpOn() { try { return localStorage.getItem(HK_NLU_EXP_KEY) === '1'; } catch (e) { return false; } }
    function hkNluReady() { return typeof HKNLU !== 'undefined' && typeof HKNLU2 !== 'undefined' && !!HKNLU.Context; }
    function hkNluReset() { _hkNlu = { S: null, at: 0 }; }
    /* زمینهٔ موتور فعلی (زنجیره‌ای و قبلی)؛ «باز کن» و فهرست آخر (hkAsstSetTarget) دست نمی‌خورند */
    function hkNluOldCtxReset() { try { _hkAsstCtx = null; _hkAsstPending = null; hkAsstChainReset(); } catch (e) {} }
    function hkNluExpSet(on) {
      try { if (on) localStorage.setItem(HK_NLU_EXP_KEY, '1'); else localStorage.removeItem(HK_NLU_EXP_KEY); } catch (e) {}
      hkNluReset(); hkNluOldCtxReset();
      return hkNluExpOn();
    }
    /* موتور فعلی پاسخ داده‌ای داد: زمینهٔ موتور جدید کهنه است */
    function hkNluOldAnswered(r) { try { if (r && r.kind === 'result' && hkNluExpOn()) hkNluReset(); } catch (e) {} return r; }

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
      if (tm.kind === 'month') return HK_ASST_MONTH_NAMES[tm.m - 1] + ' ' + toPersianDigits(String(tm.y));
      if (tm.kind === 'year') return 'سال ' + toPersianDigits(String(tm.y));
      if (tm.range) { var f = hkNluYmd(tm.range.from).split('-'), t = hkNluYmd(tm.range.to).split('-'); return 'از ' + toPersianDigits(f[2] + ' ' + HK_ASST_MONTH_NAMES[f[1] - 1]) + ' تا ' + toPersianDigits(t[2] + ' ' + HK_ASST_MONTH_NAMES[t[1] - 1]); }
      return '';
    }
    /* فیلترهای مشترک؛ null یعنی پل این ترکیب را ندارد (بازگشت امن پیش از اجرا) */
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
      if (b.cats) b.cats = b.cats.map(function (c) { try { return hkAsstCatLabel(c) || c; } catch (e) { return c; } });   /* دستهٔ ساخت کاربر: نام، نه شناسه */
      var u = ''; try { u = hkAsstUnderstood(intent, b); } catch (e) { u = ''; }
      if (tm && tm.kind !== 'month' && tm.kind !== 'year') { var tl = hkNluTimeLabel(tm); if (tl) u += (u ? '، ' : '') + tl; }
      return u;
    }
    /* برنامهٔ اجرا: { cmd, chart?: 'cat'|'section'|'tab' } یا null */
    function hkNluPlan(t) {
      var r = t.request, m = r.measure || {}, op = m.op, pres = (r.presentation && r.presentation.kind) || 'default';
      if (m.idx || r.of) return null;                         /* ارجاع ترتیبی: همان مسیر فعلی با فهرست آخر */
      var tx = (r.txn_resolved && r.txn_resolved.value) || (r.txn_type && r.txn_type.value) || 'unspecified', tab = /^(income|expense)$/.test(tx) ? tx : null;
      var subj = r.subject || [], first = function (ty) { return subj.filter(function (s) { return s.type === ty; })[0]; };
      var base = { explain: '', corrections: (r.corrections || []).slice(0, 3), followUps: [], rawQ: r.text, nlu: true };
      if (op === 'debt') { var pr = first('person'); return { cmd: Object.assign(base, { tool: 'insights.ledger', args: { person: pr && pr.scope === 'one' ? pr.values[0] : '' }, intent: 'ledger' }) }; }
      if (op === 'balance' || op === 'entity_list') {
        var pj = first('project'); if (!pj) return null;
        if (op === 'balance' && pj.scope === 'one' && pj.values.length === 1) return { cmd: Object.assign(base, { tool: 'projects.summary', args: { project: pj.values[0] }, intent: 'projsum' }) };
        return { cmd: Object.assign(base, { tool: 'projects.list', args: {}, intent: 'projlist' }) };
      }
      var a = hkNluFilters(r, tab); if (!a) return null;
      /* مقایسهٔ دو ماه */
      if (m.compare && m.compare.items && m.compare.items.length) {
        var it = (t.time && t.time.items) || [];
        if (m.compare.axis !== 'time' || it.length !== 2 || it.some(function (x) { return x.kind !== 'month'; }) || a.textAny || a.project || a.account || Object.keys(a).some(function (k) { return /^amount/.test(k); })) return null;
        var ca = { a: { year: it[0].y, month: it[0].m }, b: { year: it[1].y, month: it[1].m } }; if (a.tab) ca.tab = a.tab; if (a.text) ca.text = a.text; if (a.cats) ca.cats = a.cats;
        return { cmd: Object.assign(base, { tool: 'reports.compare', args: ca, intent: 'compare', understood: '' }) };
      }
      if (!hkNluTimeArgs(t.time, a)) return null;
      var tl = hkNluTimeLabel(t.time);
      /* نمودار: از همان شرط‌ها؛ نتیجهٔ گروه‌بندی یک بار گرفته و به نمودار تبدیل می‌شود */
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
        if (m.limit) return null;                            /* «جمع ۵ تای آخر»: پل ندارد */
        return { cmd: Object.assign(base, { tool: 'transactions.aggregate', args: a, explain: op === 'sum' ? '' : op, intent: op, understood: hkNluUnderstood(op, a, t.time) }) };
      }
      if (op === 'max' || op === 'min') return { label: tl, cmd: Object.assign(base, { tool: 'transactions.search', args: Object.assign({ sort: op === 'max' ? 'amountDesc' : 'amountAsc', limit: m.limit || 1 }, a), explain: op === 'max' ? 'بیشترین' : 'کمترین', intent: op, understood: hkNluUnderstood(op, a, t.time) }) };
      if (op === 'rows') {
        var srt = m.sort === 'amountDesc' || m.sort === 'amountAsc' || m.sort === 'dateAsc' ? m.sort : 'dateDesc';
        return { cmd: Object.assign(base, { tool: 'transactions.search', args: Object.assign({ sort: srt, limit: m.limit || 50 }, a), intent: 'search', understood: hkNluUnderstood('search', a, t.time) }) };
      }
      return null;
    }
    /* نتیجهٔ گروه‌بندی ← دادهٔ نمودار دایره‌ای (همان شکل insights.chart، همان رسم) */
    function hkNluChartFrom(res, by, label, tab) {
      var pal = ['#9ee858', '#32d74b', '#30d5c8', '#4f9dff', '#bf5af2', '#ffd60a', '#ff9f0a', '#8e8e93'], total = 0;
      var items = (res.groups || []).filter(function (g) { return g.sum > 0; }).map(function (g, i) {
        total += g.sum;
        if (by === 'category') return { label: hkAsstCatLabel(g.key), id: g.key, sum: g.sum, color: hkCatColor(g.key) };
        if (by === 'tab') return { label: g.key === 'income' ? 'درآمد' : 'هزینه', sum: g.sum, color: g.key === 'income' ? 'var(--hk-income)' : 'var(--hk-expense)' };
        return { label: g.key, sum: g.sum, color: pal[i % pal.length] };
      });
      items.forEach(function (o) { o.share = total ? o.sum / total : 0; });
      if (items.length > 8) { var rest = items.slice(7), rs = rest.reduce(function (s, o) { return s + o.sum; }, 0); items = items.slice(0, 7).concat([{ label: 'سایر', sum: rs, share: total ? rs / total : 0, color: '#8e8e93' }]); }
      return { tab: tab || 'expense', by: 'cat', label: label, total: total, items: items };
    }

    /* ---------- پرسش روشن‌کننده (فارسی طبیعی، بی اصطلاح فنی) ---------- */
    function hkNluClarify(t) {
      var r = t.request, A = (r.ambiguity || [])[0] || {}, X = HKNLU.Context.MSG, rs = t.gate.reason;
      var out = function (text, sg) { return { role: 'bot', kind: 'text', text: text, suggestions: sg || [], chipRaw: true, final: true, decision: 'ask' }; };
      if (rs === 'tab_ambiguous') return out('«' + A.term + '» هم توی خرج‌ها ثبت شده، هم توی درآمدها. کدومش رو بگم؟', ['خرج', 'درآمد']);
      if (rs === 'txn_type_unspecified') return out('تفکیک خرج‌ها رو بگم یا درآمدها؟', ['خرج', 'درآمد']);
      if (rs === 'tab_switch_subject') { var nm = A.tab === 'income' ? 'درآمد' : 'خرج'; return out('منظورت ' + nm + 'ِ همان «' + A.term + '» است، یا کل ' + (A.tab === 'income' ? 'درآمدها' : 'خرج‌ها') + 'ی همان بازه؟', ['همون ' + A.term, 'همه‌ش']); }
      if (rs === 'entity_unknown') { var ps = []; try { ps = (loadFinancialSubjects() || []).map(function (s) { return s.name; }).filter(Boolean).slice(0, 4); } catch (e) {} return out(ps.length ? 'کدوم پروژه؟' : 'هنوز پروژه‌ای ثبت نکرده‌ای.', ps); }
      if (rs === 'statement_without_request') return out('گفتی «' + r.text + '». من فقط حساب‌ها رو می‌خونم و چیزی ثبت نمی‌کنم؛ چی رو برات حساب کنم؟ مثلاً «درآمد این ماه چقدر شد؟»');
      if (rs === 'number_without_role') return out(X.number_without_role(r));
      if (X[rs]) return out(X[rs](r));
      return null;
    }

    /* ---------- اجرای یک نوبت ---------- */
    function hkNluSnap(t, extra) {
      var r = (t && t.request) || {}, m = r.measure || {};
      return Object.assign({ route: t && t.gate ? t.gate.route : '', reason: t && t.gate ? (t.gate.reason || '') : '', op: m.op || null, group_by: m.group_by || [], presentation: r.presentation ? r.presentation.kind : '',
        txn_type: r.txn_type ? r.txn_type.value : '', txn_resolved: r.txn_resolved ? r.txn_resolved.value : null, subject: (r.subject || []).map(function (s) { return s.type + ':' + s.scope + (s.values && s.values.length ? ':' + s.values.join('+') : ''); }),
        time: t && t.time ? hkNluTimeLabel(t.time) : '', resolution: r.resolution || '', speech_act: r.speech_act ? r.speech_act.kind : '' }, extra || {});
    }
    function hkNluAsk(q) {
      if (!hkNluReady()) return null;
      var raw = String(q || '').trim();
      if (/^نظر\s*[:：]/.test(raw)) return hkNluFbComment(raw.replace(/^نظر\s*[:：]\s*/, ''));
      if (!_hkNlu.S || Date.now() - _hkNlu.at > 900000) _hkNlu.S = HKNLU2.newState();
      var S = _hkNlu.S, snap = JSON.stringify(S), t, plan, why = '';
      var back = function (w) { try { _hkNlu.S = JSON.parse(snap); } catch (e) { hkNluReset(); } hkAsstTraceStep('nlu2_fallback', { reason: w, interp: t ? hkNluSnap(t) : null }); return null; };
      try {
        t = HKNLU2.turn(raw, HKNLU.worldFromApp(), S);
        var g = t.gate;
        if (g.route === 'clarify') {
          if (g.reason === 'not_understood') return back('not_understood');
          var cr = hkNluClarify(t); if (!cr) return back('clarify_without_text:' + g.reason);
          HKNLU2.commit(S, t, null); _hkNlu.at = Date.now(); hkNluOldCtxReset();
          cr.engine = 'nlu2'; cr.nlu = hkNluSnap(t); hkAsstTraceStep('nlu2', { interp: cr.nlu });
          return cr;
        }
        if (g.route !== 'execute') return back('route:' + g.route);
        plan = hkNluPlan(t); if (!plan) return back('no_plan:' + (t.request.measure.op || 'none'));
      } catch (e) { return back('exception:' + String(e && e.message || e)); }
      /* از این‌جا ابزار اجرا می‌شود: حداکثر یک بار و بی بازگشت به موتور دیگر */
      var fr, executed = false;
      try {
        executed = true;
        fr = hkAsstFinish(plan.cmd);
        /* بیشترین/کمترین: خود ردیف و مبلغش در جملهٔ اصلی */
        var mm = plan.cmd.intent; if ((mm === 'max' || mm === 'min') && fr && fr.kind === 'result' && fr.data && fr.data.items && fr.data.items.length === 1) {
          var it = fr.data.items[0], tb = plan.cmd.args.tab;
          fr.text = (mm === 'max' ? 'بیشترین ' : 'کمترین ') + (tb === 'income' ? 'درآمد' : tb === 'expense' ? 'خرج' : 'تراکنش') + (plan.label ? ' در ' + plan.label : '') + (plan.cmd.args.text ? ' (فقط «' + plan.cmd.args.text + '»)' : '') + ': «' + it.desc + '» با ' + hkAsstMoney(it.amount) + (it.day ? ' (' + toPersianDigits(String(it.day)) + ' ' + HK_ASST_MONTH_NAMES[it.m - 1] + ' ' + toPersianDigits(String(it.y)) + ')' : '') + '.' + ((plan.cmd.corrections || []).length ? '\n' + plan.cmd.corrections.map(function (c) { return '«' + c.from + '» را «' + c.to + '» در نظر گرفتم.'; }).join(' ') : '');
        }
        if (plan.chart && fr && fr.kind === 'result' && fr.data && fr.data.groups) {
          var cd = hkNluChartFrom(fr.data, plan.chart, plan.label, plan.cmd.args.tab);
          fr.tool = 'insights.chart'; fr.data = cd;
          fr.text = cd.total ? 'اینم نمودار ' + (plan.chart === 'tab' ? 'درآمد و هزینهٔ ' : plan.cmd.args.tab === 'income' ? 'درآمدِ ' : 'خرجِ ') + (plan.cmd.args.text ? '«' + plan.cmd.args.text + '» در ' : '') + plan.label + '؛ جمعش ' + hkAsstMoney(cd.total) + '.' : 'برای این شرط‌ها در ' + plan.label + ' چیزی ثبت نشده که نمودارش رو بکشم.';
        }
      } catch (e2) { fr = { role: 'bot', kind: 'text', text: 'نشد این را حساب کنم. یه بار دیگه، با جملهٔ دیگری بپرس.' }; why = String(e2 && e2.message || e2); }
      try {
        var d = fr && fr.data, empty = !!(d && ((d.count === 0) || (d.groups && !d.groups.length) || (d.total === 0 && d.items)));
        HKNLU2.commit(S, t, fr && fr.kind === 'result' ? { empty: empty } : { error: true }); _hkNlu.at = Date.now();
        hkNluOldCtxReset(); hkAsstSetTarget(fr); hkAsstMissedLog(raw, fr);
        fr.engine = 'nlu2'; fr.nlu = hkNluSnap(t, { tool: plan.cmd.tool, args: plan.cmd.args, executed: executed, error: why || null });
        hkAsstTraceStep('nlu2', { interp: fr.nlu });
      } catch (e3) {}
      return fr;
    }

    /* ---------- بازخورد آزمایش (فقط محلی) ---------- */
    function hkNluMask(s) { return String(s == null ? '' : s).replace(/[0-9۰-۹][0-9۰-۹٬,.]{3,}/g, '#').slice(0, 220); }
    function hkNluFbList() { try { var a = JSON.parse(localStorage.getItem(HK_NLU_FB_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function hkNluFbSave(a) { try { localStorage.setItem(HK_NLU_FB_KEY, JSON.stringify(a.slice(-200))); } catch (e) {} }
    function hkNluFbLog(q, msg, good) {
      try {
        var n = msg.nlu || {}, a = hkNluFbList();
        a.push({ at: new Date().toISOString().slice(0, 16), q: hkNluMask(q), verdict: good ? 'درست' : 'نادرست', interp: { route: n.route, reason: n.reason || undefined, op: n.op, by: (n.group_by || []).join(',') || undefined, pres: n.presentation, txn: n.txn_resolved || n.txn_type, subject: (n.subject || []).map(hkNluMask), time: n.time, tool: n.tool || undefined }, answer: hkNluMask(String(msg.text || '').split('\n')[0]) });
        hkNluFbSave(a);
      } catch (e) {}
    }
    function hkNluFbComment(c) {
      var a = hkNluFbList(), t = hkNluMask(c).slice(0, 160);
      if (!a.length || !t) return { role: 'bot', kind: 'text', text: 'اول زیر یکی از پاسخ‌ها درست یا نادرست بودنش رو بزن، بعد نظرت رو بنویس.', final: true, engine: 'nlu2' };
      a[a.length - 1].comment = t; hkNluFbSave(a);
      return { role: 'bot', kind: 'text', text: 'نظرت کنار آخرین بازخورد ثبت شد. ممنون.', final: true, engine: 'nlu2' };
    }
    function hkNluFbText() {
      var a = hkNluFbList();
      return 'بازخورد موتور آزمایشی دستیار (' + toPersianDigits(String(a.length)) + ' مورد)\n' + a.map(function (x, i) {
        return toPersianDigits(String(i + 1)) + '. «' + x.q + '» — ' + x.verdict + '\n   برداشت: ' + JSON.stringify(x.interp) + '\n   پاسخ: ' + x.answer + (x.comment ? '\n   نظر: ' + x.comment : '');
      }).join('\n');
    }
