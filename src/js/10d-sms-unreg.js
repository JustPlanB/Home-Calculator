    /* ===== ۱.۴.۷۳: «لغو» بعد از ثبت پیامک + منوی «پیامک‌های ثبت‌نشده» =====
       ثبت پیامک (دکمهٔ «ثبت»، بازگشت یا زدن بیرون باکس) همیشه انجام می‌شود؛ بعدش ۶ ثانیه نوار «لغو» می‌آید
       (در اعلان: ۳۰ ثانیه). «لغو» = ردیف پاک (و حساب موقتی که فقط برای همین ردیف ساخته شده) و پیامک می‌رود به
       «پیامک‌های ثبت‌نشده»؛ از آنجا: ثبت (باز شدن همان باکس ثبت)، حذف (به سطل زباله) یا مسدود کردن کارت. */
    var HK_UNREG_KEY = STORAGE_KEY + '_smsUnreg';
    function hkSmsKey(raw) {
      var s = String(raw || '').replace(/\s+/g, ' ').trim(), h = 5381;
      for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
      return 's' + (h >>> 0).toString(36) + s.length;
    }
    function hkUnregLoad() { try { var a = JSON.parse(localStorage.getItem(HK_UNREG_KEY) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return x && x.raw; }) : []; } catch (e) { return []; } }
    function hkUnregSave(a) { var ok = hkStorageSet(HK_UNREG_KEY, JSON.stringify((a || []).slice(0, 200))); try { hkUnregBadge(); } catch (e) {} return ok; }
    function hkUnregAdd(e) {
      if (!e || !e.raw) return;
      var raw = String(e.raw).trim(), L = hkUnregLoad();
      if (L.some(function (x) { return String(x.raw).trim() === raw; })) return;
      L.unshift({ raw: String(e.raw), sender: e.sender || '', at: e.at || Date.now() });
      hkUnregSave(L);
    }
    function hkUnregRemove(raw) {
      raw = String(raw || '').trim(); if (!raw) return;
      var L = hkUnregLoad(), n = L.filter(function (x) { return String(x.raw).trim() !== raw; });
      if (n.length !== L.length) hkUnregSave(n);
    }
    function hkUnregBadge() {
      var btn = document.getElementById('menuUnregBtn'); if (!btn) return;
      var n = hkUnregLoad().length, b = btn.querySelector('.hk-unread-n');
      if (!n) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('b'); b.className = 'hk-unread-n hk-blk-n'; btn.appendChild(b); }
      b.textContent = toPersianDigits(String(n));
    }
    try { setTimeout(function () { try { hkUnregBadge(); } catch (e) {} }, 1200); } catch (eUb) {}

    /* ردیف ثبت‌شدهٔ یک پیامک (با نشانهٔ smsKey که hkSmsStamp روی ردیف می‌گذارد) در ماه جاری یا آرشیو */
    function hkFindRowBySmsKey(key) {
      var out = null;
      function scan(pd, pk) {
        ['income', 'expense'].forEach(function (tab) {
          ((pd && pd[tab] && pd[tab].sections) || []).forEach(function (sec) {
            (sec.rows || []).forEach(function (r, i) { if (!out && r && r.smsKey === key && !r.deletedAt) out = { pd: pd, pk: pk, tab: tab, sec: sec, row: r, idx: i }; });
          });
        });
      }
      scan(periodData, '');
      try { Object.keys(archive || {}).forEach(function (k) { scan(archive[k], k); }); } catch (e) {}
      return out;
    }
    function hkPersistFound(f) {
      if (f && f.pk) { try { saveArchive(); } catch (e) {} } else { try { persistCurrent(); } catch (e2) {} }
      try { scheduleSave(); } catch (e3) {}
    }
    function hkAccountStillUsed(label) {
      var used = false;
      function scan(pd) { ['income', 'expense'].forEach(function (tab) { ((pd && pd[tab] && pd[tab].sections) || []).forEach(function (sec) { (sec.rows || []).forEach(function (r) { if (r && r.account === label && !r.deletedAt && (r.amount || r.desc)) used = true; }); }); }); }
      scan(periodData); try { Object.keys(archive || {}).forEach(function (k) { scan(archive[k]); }); } catch (e) {}
      return used;
    }
    /* لغو یک ردیف پیامکی: ردیف پاک، حساب موقتیِ همین ردیف (اگر جای دیگری استفاده نشده) پاک، پیامک می‌رود به «ثبت‌نشده‌ها» */
    function hkUndoRow(f, raw, sender) {
      var tmp = f && f.row && f.row.smsNewAcc;
      if (f) {
        var sec = f.sec, row = f.row;
        if (row.id && typeof sharedAccountId !== 'undefined' && sharedAccountId) {
          row.deletedAt = Date.now(); row.updatedAt = Date.now();
          try { enqueueSync('delete_record', { id: row.id, kind: (f.tab === 'income' ? 'income_row' : 'expense_row'), period_key: f.pk || periodKey(currentYear, currentMonth), section_id: sec.id, section_title: sec.title || '', created_by: row.createdBy || currentUserId(), deleted_at: new Date(row.deletedAt).toISOString(), payload: row }); } catch (eS) {}
        }
        var i = sec.rows.indexOf(row);
        if (i >= 0) { if (sec.rows.length <= 1) sec.rows[0] = emptyRow(); else sec.rows.splice(i, 1); }
        hkPersistFound(f);
      }
      if (tmp && !hkAccountStillUsed(tmp)) {
        try {
          selectedBankAccounts = (selectedBankAccounts || []).filter(function (a) { return accountLabel(a) !== tmp; });
          saveBankAccountsSelection();
          Object.keys(smsAccountBankMap || {}).forEach(function (k) { if (smsAccountBankMap[k] === tmp) delete smsAccountBankMap[k]; });
          saveSmsAccountBankMap();
        } catch (eA) {}
      }
      hkUnregAdd({ raw: raw, sender: sender || '', at: Date.now() });
      try { renderAll(); } catch (e1) {}
      try { renderHomeCards(); } catch (e2) {}
      try { updateHomeBalanceCircle(); } catch (e3) {}
      try { renderBankAccountsList(); } catch (e4) {}
    }

    /* ----- نوار «لغو» (۶ ثانیه) ----- */
    function hkUndoBarHide() {
      var b = document.getElementById('hkUndoBar'); clearTimeout(window._hkUndoTimer);
      if (b) { b.classList.remove('on'); setTimeout(function () { if (!b.classList.contains('on') && b.parentNode) b.remove(); }, 260); }
    }
    /* ۱.۴.۸۲: کشیدن افقی (به هر دو سمت) نوار را زود رد می‌کند تا جلوی کار کاربر را نگیرد؛ کم‌کشیدن برمی‌گردد */
    function hkUndoBarSwipe(b) {
      if (b._hkSw) return; b._hkSw = 1;
      var x0 = 0, y0 = 0, dx = 0, act = false, drag = false, t0 = 0;
      b.addEventListener('touchstart', function (e) {
        if (!e.touches || e.touches.length !== 1) return;
        var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; act = true; drag = false; t0 = Date.now(); b.style.transition = 'none';
      }, { passive: true });
      b.addEventListener('touchmove', function (e) {
        if (!act) return;
        var t = e.touches[0]; dx = t.clientX - x0; var dy = t.clientY - y0;
        if (!drag) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) drag = true; else if (Math.abs(dy) > 12) { act = false; b.style.transition = ''; return; } }
        if (drag) { b.style.transform = 'translateX(' + dx + 'px)'; b.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / 260)); }
      }, { passive: true });
      var end = function () {
        if (!act) return; act = false;
        if (!drag) { b.style.transition = ''; return; }
        b._swiped = Date.now();
        var v = Math.abs(dx) / Math.max(1, Date.now() - t0);
        if (Math.abs(dx) > 70 || v > 0.5) {
          b.style.transition = 'transform .18s ease, opacity .18s ease';
          b.style.transform = 'translateX(' + (dx > 0 ? '' : '-') + '120vw)'; b.style.opacity = '0';
          hkUndoBarHide();
        } else { b.style.transition = ''; b.style.transform = ''; b.style.opacity = ''; }
      };
      b.addEventListener('touchend', end); b.addEventListener('touchcancel', end);
    }
    function hkUndoBarShow(ctx, mode) {
      var b = document.getElementById('hkUndoBar');
      if (!b) { b = document.createElement('div'); b.id = 'hkUndoBar'; document.body.appendChild(b); }
      else if (b.parentNode !== document.body) document.body.appendChild(b);
      var done = mode === 'done';
      b.className = 'hk-undo' + (done ? ' hk-undo-done' : '');
      b.style.transition = ''; b.style.transform = ''; b.style.opacity = ''; hkUndoBarSwipe(b);
      b.innerHTML = '<span class="hk-undo-t"></span><button type="button" class="hk-undo-b"></button><i class="hk-undo-p"></i>';
      b.querySelector('.hk-undo-t').textContent = done ? 'تراکنش لغو و به منوی «پیامک‌های ثبت‌نشده» منتقل شد.' : 'تراکنش با موفقیت ثبت شد.';
      var bt = b.querySelector('.hk-undo-b');
      bt.textContent = done ? 'باز کردن' : 'لغو';
      bt.onclick = function () {
        if (b._swiped && Date.now() - b._swiped < 350) return; /* پایان کشیدن، کلیک دکمه نیست */
        if (done) { hkUndoBarHide(); try { hkOpenUnregSms(); } catch (e) {} return; }
        var f = hkFindRowBySmsKey(ctx.key);
        if (!f) { hkUndoBarHide(); try { showToast('این تراکنش دیگر پیدا نشد'); } catch (e0) {} return; }
        hkUndoRow(f, ctx.raw, ctx.sender);
        hkUndoBarShow(ctx, 'done');
      };
      void b.offsetWidth; b.classList.add('on');
      clearTimeout(window._hkUndoTimer);
      window._hkUndoTimer = setTimeout(hkUndoBarHide, done ? 8000 : 6000);
      b.querySelector('.hk-undo-p').style.animationDuration = (done ? 8 : 6) + 's';
    }
    (function () {
      if (typeof confirmSmsEntry !== 'function' || confirmSmsEntry._hkUndo) return;
      var prev = confirmSmsEntry;
      var w = function () {
        var pe = pendingSmsEntry, was = false, plan = false, before = [];
        try {
          was = isSmsConfirmOpen();
          var d = document.getElementById('smsConfirmDesc');
          plan = !!(d && (d.getAttribute('data-plan-id') || ((d.getAttribute('data-plan-batch') || '[]') !== '[]')));
          before = (selectedBankAccounts || []).map(function (a) { return accountLabel(a); });
        } catch (e0) {}
        var res = prev.apply(this, arguments);
        try {
          if (pe && pe.raw && was && !plan && !pe._quick && !isSmsConfirmOpen()) {
            var key = hkSmsKey(pe.raw), f = hkFindRowBySmsKey(key);
            if (f) {
              var nw = (selectedBankAccounts || []).map(function (a) { return accountLabel(a); }).filter(function (l) { return before.indexOf(l) < 0; });
              if (nw.length && !f.row.smsNewAcc) { f.row.smsNewAcc = nw[0]; hkPersistFound(f); }
              hkUndoBarShow({ key: key, raw: pe.raw, sender: pe.sender || '' });
            }
          }
        } catch (e1) {}
        return res;
      };
      w._hkUndo = true;
      for (var k in prev) { try { w[k] = prev[k]; } catch (eK) {} }
      confirmSmsEntry = w;
      try { window.confirmSmsEntry = w; } catch (eW) {}
    })();
    /* لغو از اعلان: بومی پیامک را از صف برداشته؛ اگر ردیفش همین حالا ساخته شده پاک می‌شود */
    function hkTakeCancelledSms() {
      try {
        var B = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.BankSms;
        if (!B || typeof B.takeCancelled !== 'function') return;
        B.takeCancelled().then(function (res) {
          ((res && res.items) || []).forEach(function (it) {
            if (!it || !it.text) return;
            var f = hkFindRowBySmsKey(hkSmsKey(it.text));
            if (f) hkUndoRow(f, it.text, it.sender || '');
            else { hkUnregAdd({ raw: it.text, sender: it.sender || '', at: it.at || Date.now() }); try { smsPendingQueue = (smsPendingQueue || []).filter(function (q) { return !(q && q.raw && String(q.raw).trim() === String(it.text).trim()); }); } catch (eQ) {} }
          });
        }).catch(function () {});
      } catch (e) {}
    }
    setInterval(hkTakeCancelledSms, 3000);
    setTimeout(hkTakeCancelledSms, 1500);

    /* ----- صفحهٔ «پیامک‌های ثبت‌نشده» ----- */
    function hkOpenUnregSms() {
      try { closeSideMenu(); } catch (e) {}
      var old = document.getElementById('hkUnregOv'); if (old) old.remove();
      var ov = document.createElement('div'); ov.id = 'hkUnregOv'; ov.className = 'hk-bulk-ov hk-bulk-center'; ov.setAttribute('data-hk-back', '1');
      var CARD = '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10.5h18"/></svg>';
      var render = function () {
        var L = hkUnregLoad();
        var rows = L.map(function (x, i) {
          var p = null; try { p = parseBankSms(x.raw); } catch (eP) {}
          var inc = !!(p && p.type === 'income'), amt = p && p.amount ? formatNum(p.amount) + ' تومان' : '—';
          var bank = (p && p.bank) || 'پیامک بانکی', a4 = ''; try { a4 = hkSmsAcc4(x.raw) || ''; } catch (eA) {}
          var dt = ''; try { dt = hkJStr(hkJalaliOfTs(x.at)); } catch (eD) {}
          var tm = ''; try { tm = toPersianDigits(hkSmsTime(x.raw || '', x.at) || ''); } catch (eT) {}
          return '<div class="hk-block-r hk-ur" data-i="' + i + '"><i class="hk-mi" style="--c:' + (inc ? 'var(--hk-income,#CCFF00)' : 'var(--hk-expense,#ff6b4a)') + '">' + CARD + '</i><div class="nm">' +
            '<b class="hk-ur-amt ' + (inc ? 'inc' : 'exp') + '">' + (inc ? 'واریز ' : 'برداشت ') + escapeHtml(amt) + '</b>' +
            '<div class="hk-acc-hint">' + escapeHtml(bank + (a4 ? ' ' + toPersianDigits(a4) : '')) + (dt ? ' | ' + escapeHtml(dt + (tm ? ' ' + tm : '')) : '') + '</div>' +
            '<div class="hk-ur-tx">' + escapeHtml(toPersianDigits(String(x.raw).trim().replace(/\s+/g, ' ').slice(0, 110))) + '</div></div>' +
            '<div class="hk-ur-bt"><button type="button" class="hk-ur-b ok" data-a="reg">ثبت</button><button type="button" class="hk-ur-b" data-a="del">حذف</button><button type="button" class="hk-ur-b bad" data-a="blk">مسدود</button></div></div>';
        }).join('');
        ov.innerHTML = '<div class="hk-bulk-box hk-block-box"><div class="hk-bulk-title">پیامک‌های ثبت‌نشده</div>' +
          '<div class="hk-bulk-hint">پیامک‌هایی که لغو شده‌اند. «ثبت» همان تراکنش را در باکس ثبت باز می‌کند تا ثبتش کنید؛ «حذف» آن را به سطل زباله می‌برد؛ «مسدود» پیامک‌های بعدی همین کارت را هم نادیده می‌گیرد.</div>' +
          (L.length ? '<div class="hk-block-list">' + rows + '</div>' : '<div class="hk-block-empty">پیامک ثبت‌نشده‌ای نیست</div>') +
          '<div class="hk-bulk-btns"><button type="button" class="hk-bulk-close">بستن</button></div></div>';
        ov.querySelector('.hk-bulk-close').onclick = function () { ov.remove(); };
        ov._hkShow = function () { ov.style.visibility = ''; ov.setAttribute('data-hk-back', '1'); render(); };
        ov.querySelectorAll('.hk-ur-b').forEach(function (bt) {
          bt.onclick = function (ev) {
            ev.stopPropagation();
            var i = +bt.closest('.hk-ur').dataset.i, x = hkUnregLoad()[i]; if (!x) return;
            var a = bt.dataset.a;
            if (a === 'reg') {
              /* ۱.۴.۷۹: صفحه بسته نمی‌شود (دوباره باز نشود)؛ فقط پشت باکس ثبت پنهان می‌ماند و با بسته شدن باکس همان‌جا برمی‌گردد */
              ov.style.visibility = 'hidden'; ov.removeAttribute('data-hk-back');
              smsLaterOpen({ raw: x.raw, sender: x.sender, at: x.at, fromUnreg: true });
              if (!(typeof isSmsConfirmOpen === 'function' && isSmsConfirmOpen())) ov._hkShow();
              return;
            }
            if (a === 'del') {
              var p0 = null; try { p0 = parseBankSms(x.raw); } catch (e0) {}
              var nm = (p0 && p0.amount ? ((p0.type === 'income' ? 'واریز ' : 'برداشت ') + formatNum(p0.amount) + ' تومان') : 'این پیامک');
              askConfirm('«' + nm + '» به سطل زباله منتقل شود؟ هر وقت خواستید از آنجا برمی‌گردد.', function () {
                var ok = false;
                try { ok = pushToTrash('sms_unreg', nm + (p0 && p0.bank ? ' · ' + p0.bank : ''), { raw: x.raw, sender: x.sender || '', at: x.at, sourceLabel: 'پیامک ثبت‌نشده' }); } catch (e1) {}
                if (!ok) { showToast('انتقال به سطل زباله انجام نشد'); return; }
                hkUnregRemove(x.raw); showToast('به سطل زباله رفت'); render();
              });
              return;
            }
            if (a === 'blk') {
              var p1 = null; try { p1 = parseBankSms(x.raw); } catch (e2) {}
              var d4 = ''; try { d4 = hkSmsAcc4(x.raw) || ''; } catch (e3) {}
              var bk = (p1 && p1.bank) || '', okb = false;
              if (d4) okb = hkBlockAccount(d4, bk, { keep: true });
              else if (x.sender) okb = hkBlockAccount('', bk, { senders: [x.sender], nodig: true, keep: true });
              if (!okb) { showToast('کارت این پیامک مشخص نیست'); return; }
              try {
                var bx = d4 ? { d: String(d4).replace(/[^0-9]/g, '') } : { s: [x.sender], nodig: true, bank: bk };
                hkBlockedNoteHit(bx, x.raw, { ts: x.at });
                var BL = hkBlockedLoad(), by = BL.filter(function (z) { return hkBlockKey(z) === hkBlockKey(bx); })[0];
                if (by && by.msgs) { by.msgs.forEach(function (m) { if (m && m.raw === String(x.raw).trim()) { m.back = true; m.sender = x.sender || ''; } }); hkBlockedSave(BL); }
              } catch (eN) {}
              hkUnregRemove(x.raw); showToast('کارت مسدود شد؛ پیامک‌های بعدی نادیده گرفته می‌شود'); render();
            }
          };
        });
      };
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
      document.body.appendChild(ov);
      render();
    }
    try { Object.assign(window, { hkOpenUnregSms: hkOpenUnregSms, hkUnregLoad: hkUnregLoad, hkUnregAdd: hkUnregAdd, hkUnregRemove: hkUnregRemove, hkUnregBadge: hkUnregBadge, hkSmsKey: hkSmsKey }); } catch (eEx) {}
