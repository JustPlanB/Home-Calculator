    function isLocallyOwnedRow(row) {
      if (!row || typeof row !== 'object') return false;
      const owner = (row.createdBy || '').trim();
      if (!owner) return true; // ردیف محلی بدون مالک
      if (owner === currentUserId()) return true;
      try { if (typeof isOwnedByMe === 'function' && isOwnedByMe(owner)) return true; } catch (e) {}
      const h = normalizeHandle(memberHandle);
      if (h && rowOwnerHandle(row) === h) return true;
      return false;
    }




        function familyStorageKey(code) {
      return STORAGE_KEY + '_fam_' + (code || 'local');
    }

    function getBundle() {
      registerSelfInFamily();
      try { hkBackfillAll(); } catch (eBf) {}
      try { persistCurrent(); } catch (e) {}
      return {
        archive: archive,
        plans: plans || [],
        recurringIncomes: (typeof recurringIncomes !== 'undefined' && Array.isArray(recurringIncomes)) ? recurringIncomes : [],
        members: familyMembers || {},
        memberName: memberName || '',
        memberHandle: memberHandle || '',
        updatedAt: localUpdatedAt || Date.now()
      };
    }


    var _hkBoot = false, _hkSkipSame = false;
    function applyBundle(obj) {
      if (!obj) return;
      // ادغام آرشیو: ماه‌های ریموت اضافه/جایگزین شوند
      if (obj.archive && typeof obj.archive === 'object') {
        if (!archive || typeof archive !== 'object') archive = {};
        Object.keys(obj.archive).forEach(pk => {
          archive[pk] = obj.archive[pk];
        });
      }
      if (Array.isArray(obj.plans)) {
        // ادغام اقساط بر اساس id
        const map = {};
        (plans || []).forEach(p => { if (p && p.id) map[p.id] = p; });
        obj.plans.forEach(p => {
          if (!p || !p.id) return;
          const local = map[p.id];
          if (!local || (Number(p.updatedAt) || 0) >= (Number(local.updatedAt) || 0)) map[p.id] = p;
        });
        plans = Object.keys(map).map(k => map[k]);
      }
      if (Array.isArray(obj.recurringIncomes)) {
        const map = {};
        (recurringIncomes || []).forEach(r => { if (r && r.id) map[r.id] = r; });
        obj.recurringIncomes.forEach(r => {
          if (!r || !r.id) return;
          const local = map[r.id];
          if (!local || (Number(r.updatedAt) || 0) >= (Number(local.updatedAt) || 0)) map[r.id] = r;
        });
        recurringIncomes = Object.keys(map).map(k => map[k]);
        try { saveRecurring(); 
        /* ۱.۳.۶۰: هنگام بالا آمدن نرم‌افزار، صفحه بعداً یک‌بار کامل ساخته می‌شود؛ اینجا فقط ذخیره (بی‌رندر و بی‌تغییر زمان ویرایش) */
        if (_hkBoot) { setTimeout(function () { try { persistCurrent(); } catch (e1) {} _hkSkipSame = true; try { saveArchive(); } catch (e2) {} _hkSkipSame = false; }, 450); } else {
        try { scheduleSave(); } catch (e) {}
        try { renderHomeCards(); } catch (e) {}
        try {
          if (typeof _detailContext !== 'undefined' && _detailContext && _detailContext.kind === 'income') {
            renderPersonDetailPanel('income', _detailContext.title);
          }
        } catch (e) {}
        }
} catch (e) {}
      }
      if (obj.members && typeof obj.members === 'object') {
        familyMembers = Object.assign({}, familyMembers || {}, obj.members);
      }
      if (obj.updatedAt) localUpdatedAt = Math.max(localUpdatedAt || 0, obj.updatedAt || 0);
    }
    function touchLocal() {
      localUpdatedAt = Date.now();
    }

    /* ===== لایهٔ ذخیره‌سازی: شکست نوشتن بی‌صدا رد نمی‌شود =====
       hkStorageSet نتیجه را برمی‌گرداند (true/false) تا فراخوان بداند واقعاً ذخیره شده یا نه.
       پیام به کاربر یکی و با فاصله (چند خطای پشت‌سرهم = یک پیام). در کنسول فقط نام کلید و نوع خطا، هرگز محتوا. */
    var _hkPersist = { fails: 0, lastKind: '', lastKey: '', lastAt: 0, lastToastAt: 0, quiet: 0 };
    function hkIsQuotaError(e) {
      if (!e) return false;
      var n = String(e.name || ''), c = e.code;
      return n === 'QuotaExceededError' || n === 'NS_ERROR_DOM_QUOTA_REACHED' || c === 22 || c === 1014;
    }
    function hkPersistFailed(key, e) {
      var quota = hkIsQuotaError(e);
      _hkPersist.fails++; _hkPersist.lastKind = quota ? 'quota' : 'error'; _hkPersist.lastKey = String(key || ''); _hkPersist.lastAt = Date.now();
      try { console.warn('storage: write failed for "' + _hkPersist.lastKey + '":', quota ? 'quota' : (e && e.name ? e.name : 'error')); } catch (eL) {}
      if (_hkPersist.quiet > 0) return;           /* عملیات بزرگ‌تر (مثل بازیابی) خودش یک پیام جمع‌بندی می‌دهد */
      if (Date.now() - _hkPersist.lastToastAt < 6000) return;
      _hkPersist.lastToastAt = Date.now();
      try {
        showToastLong(quota ? 'حافظهٔ ذخیره‌سازی پر است؛ آخرین تغییرات ذخیره نشد. پیش از بستن برنامه یک پشتیبان بگیرید.'
                            : 'ذخیرهٔ اطلاعات ناموفق بود؛ آخرین تغییرات ذخیره نشد. پیش از بستن برنامه یک پشتیبان بگیرید.');
      } catch (eT) {}
    }
    function hkStorageSet(key, value) {
      /* ۱.۳.۶۰: فقط ذخیرهٔ هنگام شروع: همان مقدار از قبل ذخیره است → نوشتن دوباره لازم نیست (نوشتن بزرگ روی گوشی کند است) */
      if (_hkSkipSame) { try { if (localStorage.getItem(key) === value) return true; } catch (eG) {} }
      try { localStorage.setItem(key, value); return true; }
      catch (e) { hkPersistFailed(key, e); return false; }
    }
    /** ذخیرهٔ آرشیو؛ true فقط وقتی هر سه کلید نوشته شده باشند.
        اول کلید خانواده (که بوت اول همان را می‌خواند)؛ اگر نشد، بقیه هم نوشته نمی‌شوند تا ذخیره‌ها ناهمسان نشوند. */
    function saveArchive() {
      var ok = false;
      try { if (typeof hkOpeningResyncLive === 'function') hkOpeningResyncLive(); } catch (eOR) {}
      try {
        if (!localUpdatedAt) localUpdatedAt = Date.now();
        const bundle = getBundle();
        const bundleStr = JSON.stringify(bundle);
        /* ۱.۳.۶۳: نسخهٔ دوم در IndexedDB (بی‌سقف ۵ میلیون حرفی)؛ علامت «جلوتر» قبل از نوشتن اصلی گذاشته و بعد از موفقیت برداشته می‌شود */
        if (!_hkMirrorHold) {
          try { if (!_hkSkipSame) localStorage.setItem(HK_MIRROR_FLAG, '1'); } catch (eF) {}
          hkMirrorSchedule(bundleStr, localUpdatedAt);
        }
        ok = hkStorageSet(familyStorageKey(familyCode), bundleStr) &&
        hkStorageSet(STORAGE_KEY + '_meta', JSON.stringify({
          familyCode: familyCode,
          memberName: memberName,
          firebaseUrl: firebaseUrl,
          firebaseApiKey: firebaseApiKey,
          localUid: localUid,
          authUid: authUid,
          authRefreshToken: authRefreshToken,
          sharedAccountId: sharedAccountId,
          currentYear: currentYear,
          currentMonth: currentMonth,
          currentTab: currentTab,
          localUpdatedAt: localUpdatedAt
        })) &&
        /* ۱.۳.۶۳: کلید اصلی دیگر نسخهٔ تکراری کل داده نیست (نصف فضا آزاد می‌شود)؛ داده فقط در کلید خانواده */
        hkStorageSet(STORAGE_KEY, JSON.stringify({ currentYear, currentMonth, currentTab, memberName }));
        if (ok && !_hkMirrorHold) { try { localStorage.removeItem(HK_MIRROR_FLAG); } catch (eR) {} }
      } catch (e) { hkPersistFailed('archive', e); ok = false; }
      scheduleRemotePush();
      return ok;
    }
    /* ===== ۱.۳.۶۳: نسخهٔ دوم آرشیو در IndexedDB =====
       بعد از هر ذخیره (با کمی مکث) آخرین آرشیو آنجا هم نوشته می‌شود. فقط وقتی به کار می‌رود که آخرین نوشتن اصلی
       شکست خورده باشد (علامت HK_MIRROR_FLAG مانده باشد)؛ آن‌وقت در بالا آمدن بعدی، اگر نسخهٔ IndexedDB جدیدتر باشد، همان خوانده می‌شود. */
    var HK_MIRROR_FLAG = STORAGE_KEY + '_mirrorAhead';
    /* وضعیت لحظهٔ بالا آمدن (پیش از هر ذخیره)؛ تا بررسی نسخهٔ دوم تمام نشده، ذخیره‌ها به علامت و نسخهٔ دوم دست نمی‌زنند */
    var _hkMirrorBoot = null, _hkMirrorHold = false;
    function hkMirrorNoteBoot(diskUpd) {
      if (_hkMirrorBoot) return;
      var flag = false, missing = false;
      try { flag = !!localStorage.getItem(HK_MIRROR_FLAG); missing = !localStorage.getItem(familyStorageKey(familyCode)); } catch (e) {}
      _hkMirrorBoot = { flag: flag, missing: missing, upd: Number(diskUpd) || 0 };
      _hkMirrorHold = flag || missing;
    }
    var HKStore = (function () {
      var DB = 'hk-store', ST = 'kv', _db = null;
      function db() {
        if (_db) return Promise.resolve(_db);
        return new Promise(function (res, rej) {
          try {
            var rq = indexedDB.open(DB, 1);
            rq.onupgradeneeded = function () { if (!rq.result.objectStoreNames.contains(ST)) rq.result.createObjectStore(ST); };
            rq.onsuccess = function () { _db = rq.result; res(_db); };
            rq.onerror = function () { rej(rq.error); };
          } catch (e) { rej(e); }
        });
      }
      function put(k, v) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction(ST, 'readwrite'); t.objectStore(ST).put(v, k); t.oncomplete = function () { res(true); }; t.onerror = function () { rej(t.error); }; }); }); }
      function get(k) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction(ST, 'readonly'), rq = t.objectStore(ST).get(k); rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { rej(rq.error); }; }); }); }
      function del(k) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction(ST, 'readwrite'); t.objectStore(ST).delete(k); t.oncomplete = function () { res(true); }; t.onerror = function () { res(false); }; }); }); }
      return { put: put, get: get, del: del };
    })();
    var _hkMirrorT = null, _hkMirrorPending = null;
    function hkMirrorSchedule(str, upd) {
      if (typeof indexedDB === 'undefined') return;
      _hkMirrorPending = { v: str, upd: Number(upd) || 0, at: Date.now() };
      clearTimeout(_hkMirrorT);
      _hkMirrorT = setTimeout(hkMirrorFlush, 1500);
    }
    function hkMirrorFlush() {
      clearTimeout(_hkMirrorT); _hkMirrorT = null;
      var p = _hkMirrorPending; _hkMirrorPending = null;
      if (!p) return Promise.resolve(false);
      return HKStore.put('archive', p).catch(function () { return false; });
    }
    /* رفتن نرم‌افزار به پس‌زمینه: نوشتن معوق همان لحظه انجام شود */
    try { document.addEventListener('visibilitychange', function () { if (document.hidden && _hkMirrorPending) hkMirrorFlush(); }); window.addEventListener('pagehide', function () { if (_hkMirrorPending) hkMirrorFlush(); }); } catch (eVis) {}
    function hkMirrorClear() {
      clearTimeout(_hkMirrorT); _hkMirrorT = null; _hkMirrorPending = null;
      try { localStorage.removeItem(HK_MIRROR_FLAG); } catch (e) {}
      try { return HKStore.del('archive'); } catch (e2) { return Promise.resolve(false); }
    }
    /* بالا آمدن: اگر آخرین نوشتن اصلی ناموفق بوده و نسخهٔ IndexedDB جدیدتر است، یا کلید داده اصلاً نیست، همان جایگزین می‌شود */
    function hkMirrorRecover() {
      var st = _hkMirrorBoot || { flag: false, missing: false, upd: 0 };
      function done(r) { _hkMirrorHold = false; return r; }
      if ((!st.flag && !st.missing) || typeof indexedDB === 'undefined') return Promise.resolve(done(false));
      return HKStore.get('archive').then(function (m) {
        if (!m || !m.v || !(st.missing || Number(m.upd) > st.upd)) return done(false);
        var obj = JSON.parse(m.v);
        if (!obj || typeof obj !== 'object' || !obj.archive) return done(false);
        _hkMirrorHold = false;
        applyBundle(obj);
        localUpdatedAt = Math.max(Number(localUpdatedAt) || 0, Number(m.upd) || 0);
        try { loadCurrent(); } catch (e1) {}
        try { renderAll(); } catch (e2) {}
        try { if (saveArchive()) localStorage.removeItem(HK_MIRROR_FLAG); } catch (e3) {}
        return true;
      }).catch(function () { return done(false); });
    }

    function loadArchive() {
      try {
        const metaRaw = localStorage.getItem(STORAGE_KEY + '_meta');
        if (metaRaw) {
          const meta = JSON.parse(metaRaw);
          familyCode = meta.familyCode || '';
          memberName = meta.memberName || '';
          firebaseUrl = meta.firebaseUrl || '';
          firebaseApiKey = meta.firebaseApiKey || '';
          localUid = meta.localUid || '';
          authUid = meta.authUid || '';
          authRefreshToken = meta.authRefreshToken || '';
          sharedAccountId = meta.sharedAccountId || '';
          if (meta.currentYear) currentYear = meta.currentYear;
          if (meta.currentMonth) currentMonth = meta.currentMonth;
          if (['expense', 'income', 'install', 'balance'].includes(meta.currentTab)) currentTab = meta.currentTab;
          if (meta.localUpdatedAt) localUpdatedAt = meta.localUpdatedAt;
        }
        try { hkMirrorNoteBoot(localUpdatedAt); } catch (eMb) {}
        let raw = localStorage.getItem(familyStorageKey(familyCode));
        if (!raw) { raw = localStorage.getItem(STORAGE_KEY); if (raw && raw.indexOf('"archive"') < 0) raw = null; /* ۱.۳.۶۳: کلید اصلی کوچک‌شده داده ندارد */ }
        if (!raw) raw = localStorage.getItem('hesabKetabArchive_v4');
        if (!raw) raw = localStorage.getItem('hesabKetabArchive_v3');
        if (!raw) raw = localStorage.getItem('hesabKetabArchive_v2');
        if (!raw) raw = localStorage.getItem('hesabKetabArchive_v1');
        if (raw) {
          const obj = JSON.parse(raw);
          applyBundle(obj);
          // سازگاری نسخه‌های قدیمی که ماه را داخل bundle داشتند
          if (obj.currentYear && !metaRaw) currentYear = obj.currentYear;
          if (obj.currentMonth && !metaRaw) currentMonth = obj.currentMonth;
          if (!localUpdatedAt && obj.updatedAt) localUpdatedAt = obj.updatedAt;
          return true;
        }
      } catch (e) {}
      return false;
    }



    function ensureLocalUid() {
      if (localUid && String(localUid).length > 8) return localUid;
      try {
        const stored = localStorage.getItem(STORAGE_KEY + '_uid');
        if (stored && stored.length > 8) { localUid = stored; return localUid; }
      } catch (e) {}
      localUid = 'u_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
      try { localStorage.setItem(STORAGE_KEY + '_uid', localUid); } catch (e) {}
      return localUid;
    }
    function currentUserId() {
      ensureLocalUid();
      return (authUid && String(authUid).length > 4) ? authUid : localUid;
    }
    function newRecordId() {
      return 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
    }
    function normalizeHandle(h) {
      return String(h || '').trim().toLowerCase().replace(/\s+/g, '');
    }
    /** نمایش @handle: لاتین → @ سمت چپ؛ فارسی → @ سمت راست */
    function formatHandleDisplay(handle) {
      const h = String(handle || '').trim();
      if (!h) return '';
      const isLatin = /^[a-zA-Z0-9._-]+$/.test(h);
      if (isLatin) {
        return '<span class="fam-handle" dir="ltr">@' + escapeHtml(h) + '</span>';
      }
      return '<span class="fam-handle" dir="rtl">' + escapeHtml(h) + '@</span>';
    }
    function isHandleTakenByOther(handle, myUid) {
      const h = normalizeHandle(handle);
      if (!h) return false;
      const me = myUid || currentUserId();
      const members = familyMembers || {};
      return Object.keys(members).some(uid => {
        if (uid === me) return false;
        const mh = normalizeHandle(members[uid] && (members[uid].handle || members[uid].name));
        if (mh === h) return true;
        // display_name ممکن است «نام · handle» باشد
        const raw = String((members[uid] && members[uid].name) || '');
        if (raw.indexOf('·') >= 0) {
          const parts = raw.split('·').map(s => normalizeHandle(s));
          if (parts.some(p => p === h)) return true;
        }
        return false;
      });
    }
    function myOwnerHandles() {
      const set = new Set();
      const h = normalizeHandle(memberHandle);
      if (h) set.add(h);
      const n = normalizeHandle(memberName);
      if (n) set.add(n);
      return set;
    }
    function rowOwnerHandle(row) {
      if (!row) return '';
      const h = normalizeHandle(row.ownerHandle || row.createdByHandle || '');
      if (h) return h;
      return normalizeHandle(row.createdByName || '');
    }
    function canEditRow(row) {
      if (!row) return true;
      if (row.deletedAt) return false;
      /* قسط گذشته (قفل): فقط برای دیدن */
      if (row.planLocked && row.fromPlanId) return false;
      const owner = (row.createdBy || '').trim();
      if (!owner) return true;
      if (owner === currentUserId()) return true;
      try { if (typeof isOwnedByMe === 'function' && isOwnedByMe(owner)) return true; } catch (e) {}
      const handles = myOwnerHandles();
      if (handles.size) {
        const rh = rowOwnerHandle(row);
        if (rh && handles.has(rh)) return true;
      }
      return false;
    }
    function ensureRecordMeta(row) {
      if (!row || typeof row !== 'object') return row;
      if (!row.id) row.id = newRecordId();
      const now = Date.now();
      if (!row.createdAt) row.createdAt = now;
      row.updatedAt = now;
      if (row.deletedAt === undefined) row.deletedAt = null;
      return row;
    }
    function ownerAuthUid() {
      // برای RLS باید auth.uid() باشد نه localUid
      if (supabaseUserId && String(supabaseUserId).length > 8) return supabaseUserId;
      if (authUid && String(authUid).length > 8) return authUid;
      return currentUserId();
    }
    function stampRowOwner(row) {
      if (!row) return;
      ensureRecordMeta(row);
      if (!(row.createdBy || '').trim()) {
        row.createdBy = ownerAuthUid();
        const nm = (memberName || '').trim();
        if (nm) row.createdByName = nm;
        const h = normalizeHandle(memberHandle) || normalizeHandle(memberName);
        if (h) row.ownerHandle = h;
        row.createdAt = row.createdAt || Date.now();
      } else if (canEditRow(row)) {
        if (!normalizeHandle(row.ownerHandle)) {
          const h = normalizeHandle(memberHandle) || normalizeHandle(memberName);
          if (h) row.ownerHandle = h;
        }
        if (!(row.createdByName || '').trim()) {
          const nm = (memberName || '').trim();
          if (nm) row.createdByName = nm;
        }
      }
      row.updatedAt = Date.now();
    }






    const ICON_SVG_SHARE = '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<circle cx="18" cy="5" r="3" stroke="currentColor" stroke-width="2"/>' +
      '<circle cx="6" cy="12" r="3" stroke="currentColor" stroke-width="2"/>' +
      '<circle cx="18" cy="19" r="3" stroke="currentColor" stroke-width="2"/>' +
      '<line x1="8.6" y1="10.6" x2="15.4" y2="6.4" stroke="currentColor" stroke-width="2"/>' +
      '<line x1="8.6" y1="13.4" x2="15.4" y2="17.6" stroke="currentColor" stroke-width="2"/>' +
      '</svg>';
    const ICON_SVG_COPY = '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<rect x="8" y="8" width="12" height="12" rx="4" stroke="currentColor" stroke-width="2"/>' +
      '<path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';

