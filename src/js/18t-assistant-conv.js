    /* ===== ۱.۴.۵۳-آزمایشی: حافظهٔ مرجع واحد گفتگو، آداپتور Legacy و نگهبان اجرا =====
       طرح: «آزمایش موتور جدید دستیار» (کلید _asstNluExp؛ پیش‌فرض خاموش). با کلید خاموش هیچ تابعی از این فایل صدا زده نمی‌شود.
       یک منبع حقیقت: HK_CONV (فقط RAM، حداکثر ۱۵ دقیقه، وابسته به scope_key فضای دادهٔ فعال).
       متغیرهای قدیمی دستیار (_hkAsstCtx، _hkAsstChainState، _hkAsstPending، _hkAsstLastTarget، _hkAsstLastList، _hkAsstGuide) حافظهٔ مستقل نیستند:
       آداپتور آن‌ها را پیش از هر نوبت از HK_CONV می‌سازد (hydrate) و پس از نوبت نتیجه را به همان HK_CONV برمی‌گرداند (commit).
       «آخرین پرسش پاسخ‌داده‌شده» فقط یک رکورد است (HK_CONV.last)؛ نمای دیگرِ آن (ctx قدیمی یا Request v2) همیشه از همان رکورد مشتق می‌شود، ذخیره‌شدهٔ جدا نیست. */
    var HK_CONV_TTL = 900000;
    var HK_CONV = null;
    function hkConvHash(s) { var h = 5381, i; s = String(s || ''); for (i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return 'h-' + h.toString(36); }
    /* شناسهٔ فضای دادهٔ فعال: کلید ذخیرهٔ خانواده (یا «local») + حساب مشترک؛ شناسهٔ دستگاه کافی نیست */
    function hkConvScopeKey() {
      var s = '';
      try { s = familyStorageKey(familyCode) + '|' + (typeof sharedAccountId !== 'undefined' ? sharedAccountId : ''); } catch (e) { s = 'unknown'; }
      return hkConvHash(s);
    }
    function hkConvNew(scope, reason) {
      return { v: 1, scope: scope, born: Date.now(), at: Date.now(), turn: 0, seq: 0, last: null, pending: null, correction: null, ask: null, alias: {},
        legacy: { pending: null, target: null, list: null, guide: null, chain: null, chainSeq: -1 }, resets: reason ? [{ reason: reason, at: Date.now() }] : [] };
    }
    function hkConvReset(reason) {
      HK_CONV = hkConvNew(hkConvScopeKey(), reason || 'manual');
      /* متغیرهای قدیمی فقط نمای آداپتورند؛ با پاک شدن حافظهٔ مرجع آن‌ها هم پاک می‌شوند */
      try { _hkAsstCtx = null; _hkAsstPending = null; _hkAsstLastTarget = null; _hkAsstLastList = null; _hkAsstGuide = null; hkAsstChainReset(); } catch (e) {}
      return HK_CONV;
    }
    /* حافظهٔ معتبر؛ با تغییر فضای داده یا پایان عمر پاک می‌شود */
    function hkConvGet() {
      var sc = hkConvScopeKey();
      if (!HK_CONV) HK_CONV = hkConvNew(sc, 'init');
      else if (HK_CONV.scope !== sc) hkConvReset('scope_change');
      else if (Date.now() - HK_CONV.at > HK_CONV_TTL) hkConvReset('expired');
      return HK_CONV;
    }
    function hkConvStable(o) {
      if (o == null || typeof o !== 'object') return JSON.stringify(o === undefined ? null : o);
      if (Array.isArray(o)) return '[' + o.map(hkConvStable).join(',') + ']';
      return '{' + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ':' + hkConvStable(o[k]); }).join(',') + '}';
    }

    /* ---------- نمای قدیمی (ctx) و نمای v2 (Request) از «آخرین پاسخ» ---------- */
    var HK_CONV_CTX_TOOLS = /^(transactions\.(aggregate|search|group)|insights\.(overview|top|trend|chart|monthavg|share))$/;
    function hkConvCtxFromCmd(cmd) {
      if (!cmd || !cmd.tool || !HK_CONV_CTX_TOOLS.test(cmd.tool)) return null;
      return { tool: cmd.tool, args: Object.assign({}, cmd.args || {}), explain: cmd.explain || '', intent: cmd.intent || '', yearExplicit: !!cmd.yearExplicit, catAmb: cmd.catAmb || null, at: Date.now() };
    }
    function hkConvReqFromCtx(ctx) {
      if (!ctx || !/^(transactions\.(aggregate|search|group)|insights\.chart)$/.test(ctx.tool || '')) return null;
      var a = ctx.args || {}, op = 'sum', gb = [], lim = null, sort = null, pres = 'default';
      if (ctx.tool === 'transactions.aggregate') op = ctx.explain === 'count' ? 'count' : ctx.explain === 'avg' ? 'avg' : 'sum';
      else if (ctx.tool === 'transactions.search') { op = 'rows'; lim = a.limit || null; sort = a.sort || null; if (a.limit === 1 && /^amount(Desc|Asc)$/.test(a.sort || '')) op = a.sort === 'amountDesc' ? 'max' : 'min'; }
      else { op = 'breakdown'; gb = ['category']; if (ctx.tool === 'insights.chart') pres = 'chart'; }
      var subj = [];
      if (a.text) subj.push({ type: 'row_term', scope: 'one', values: [String(a.text)], origin: 'context' });
      else if (a.textAny && a.textAny.length) subj.push({ type: 'row_term', scope: 'many', values: a.textAny.slice(), origin: 'context' });
      if (a.cats && a.cats.length) subj.push({ type: 'category', scope: a.cats.length > 1 ? 'many' : 'one', values: a.cats.slice(), origin: 'context' });
      if (a.project) subj.push({ type: 'project', scope: 'one', values: [String(a.project)], origin: 'context' });
      var time = { kind: 'unspecified', origin: null };
      if (a.month && a.year) time = { kind: 'month', y: a.year, m: a.month, origin: 'explicit' };
      else if (a.year && !a.dateFrom) time = { kind: 'year', y: a.year, origin: 'explicit' };
      else if (!a.year && !a.month && !a.dateFrom) time = { kind: 'all', origin: 'explicit' };
      var amt = {}; ['Eq', 'Min', 'Max', 'Gt', 'Lt'].forEach(function (k) { if (a['amount' + k] != null) amt[k.toLowerCase()] = a['amount' + k]; });
      return { v: 2, text: '', speech_act: { kind: 'question' }, measure: { op: op, compare: null, group_by: gb, limit: lim, sort: sort, idx: null }, presentation: { kind: pres, origin: 'context' },
        txn_type: { value: a.tab === 'income' || a.tab === 'expense' ? a.tab : 'unspecified', origin: 'context' }, subject: subj, exclude: [], amount: amt, time: time,
        dependency: { kind: 'standalone', reasons: [] }, correction: null, ambiguity: [], meta: null, v1: null, evidence: [], unresolved: [] };
    }
    function hkConvLastReq(c) { var L = c && c.last; if (!L) return null; if (L.req) return L.req; if (L.ctx && !L.reqDerived) { L.reqDerived = true; L.req = hkConvReqFromCtx(L.ctx); } return L.req || null; }
    function hkConvLastCtx(c) { var L = c && c.last; return L && L.ctx ? L.ctx : null; }
    /* spec کمینهٔ Chain از آخرین پاسخ (Chain فقط binding، slots و resume را از spec قبلی می‌خواند) */
    function hkConvChainPrev(c) {
      var ctx = hkConvLastCtx(c); if (!ctx) return null;
      var b = { tool: ctx.tool, args: Object.assign({}, ctx.args), explain: ctx.explain, intent: ctx.intent, yearExplicit: !!ctx.yearExplicit, catAmb: ctx.catAmb || null, followUps: [] };
      var sl = null; try { sl = hkAsstSpecSlots(b.args, b); } catch (e) { sl = null; }
      return { action: 'run_tool', intent: b.intent, binding: b, slots: sl, resume: null };
    }

    /* ---------- آداپتور Legacy ---------- */
    function hkConvHydrate(c) {
      var ctx = hkConvLastCtx(c);
      _hkAsstCtx = ctx ? Object.assign({}, ctx, { at: c.last.at }) : null;
      _hkAsstPending = c.legacy.pending; _hkAsstLastTarget = c.legacy.target; _hkAsstLastList = c.legacy.list; _hkAsstGuide = c.legacy.guide;
      var ch = c.legacy.chain;
      if (!ch || c.legacy.chainSeq !== c.seq) ch = { prev: hkConvChainPrev(c), at: c.last ? c.last.at : 0 };
      _hkAsstChainState = ch;
      c.legacy.hyd = { ctx: _hkAsstCtx, prev: ch.prev };
    }
    /* پس از اجرای مسیر قدیمی: اگر پاسخ داده‌ای داد، همان رکورد مرجع به‌روز می‌شود */
    function hkConvCommitLegacy(c, reply) {
      var h = c.legacy.hyd || {}, changed = (_hkAsstCtx !== h.ctx) || (_hkAsstChainState && _hkAsstChainState.prev !== h.prev);
      if (changed) {
        c.seq++;
        var ctx = _hkAsstCtx && _hkAsstCtx.tool ? _hkAsstCtx : null, d = reply && reply.data;
        c.last = { src: 'legacy', seq: c.seq, at: Date.now(), ctx: ctx, req: null, empty: !!(d && (d.count === 0 || (d.groups && !d.groups.length) || (d.items && !d.items.length && d.total === 0))), mentions: [], reply_id: reply && reply.reply_id || null };
        c.legacy.chain = _hkAsstChainState; c.legacy.chainSeq = c.seq;
      }
      hkConvSaveScratch(c);
    }
    function hkConvSaveScratch(c) { c.legacy.pending = _hkAsstPending; c.legacy.target = _hkAsstLastTarget; c.legacy.list = _hkAsstLastList; c.legacy.guide = _hkAsstGuide; c.at = Date.now(); }
    /* پس از پاسخ موتور جدید: رکورد مرجع از همان فرمان اجراشده و Request ساخته می‌شود؛ زمینهٔ Chain دیگر معتبر نیست (seq) */
    function hkConvCommitAnswer(c, info) {
      c.seq++;
      c.last = { src: 'v2', seq: c.seq, at: Date.now(), ctx: hkConvCtxFromCmd(info.cmd), req: info.req || null, empty: !!info.empty, mentions: info.mentions || [], reply_id: info.reply_id || null, turn: c.turn };
      c.pending = null; hkConvSaveScratch(c);
    }
    /* وضعیت V2 برای همین نوبت (نما از رکورد مرجع؛ پس از نوبت دوباره به رکورد برمی‌گردد) */
    function hkConvV2State(c) {
      var L = c.last, req = hkConvLastReq(c), S = HKNLU2.newState();
      S.turn = c.turn; S.pending = c.pending;
      if (req) S.last = { req: req, turn: L.turn || c.turn - 1, empty: !!L.empty, mentions: L.mentions || [] };
      return S;
    }

    /* ---------- نگهبان اجرای ابزار ---------- */
    var _hkExecG = null;
    function hkExecGuardBegin(turnId) {
      if (_hkExecG) hkExecGuardEnd();
      var orig = window.hkAsstExec, g = { turn: turnId, orig: orig, map: {}, real: [], blocked: 0 };
      window.hkAsstExec = function (name, args) {
        var key = name + '|' + hkConvStable(args || {});
        if (Object.prototype.hasOwnProperty.call(g.map, key)) { g.blocked++; return JSON.parse(JSON.stringify(g.map[key])); }
        var out = orig(name, args);
        g.map[key] = out; g.real.push({ tool: name, key: key });
        return out;
      };
      _hkExecG = g; return g;
    }
    function hkExecGuardEnd() {
      var g = _hkExecG; if (!g) return null;
      window.hkAsstExec = g.orig; _hkExecG = null;
      var seen = {}, dup = 0; g.real.forEach(function (r) { if (seen[r.key]) dup++; seen[r.key] = 1; });
      return { turn: g.turn, real: g.real.length, blocked: g.blocked, duplicate_real: dup, tools: g.real.map(function (r) { return r.tool; }) };
    }
