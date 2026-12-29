    function setSyncStatus(msg, cls) {
      const el = document.getElementById('syncStatus');
      if (!el) return;
      let label = msg || '';
      if (cls === 'ok') label = msg || 'همگام شد';
      else if (cls === 'err') label = msg || 'خطا در همگام‌سازی';
      else if (cls === 'pending') label = msg || 'در انتظار اینترنت';
      else if (cls === 'busy') label = msg || 'در حال همگام‌سازی...';
      el.title = label;
      el.textContent = label;
      el.className = 'sync-status' + (cls ? ' ' + cls : '');
    }
    function refreshSyncStatusFromQueue() {
      try {
        if (!sharedAccountId || !SUPABASE_ENABLED) return;
        loadSyncQueue();
        if (!navigator.onLine) {
          if (syncQueue && syncQueue.length) setSyncStatus('در انتظار اینترنت', 'pending');
          return;
        }
        if (syncQueue && syncQueue.length) setSyncStatus('در حال همگام‌سازی...', 'busy');
      } catch (e) {}
    }

    function remotePath(token) {
      if (!firebaseUrl || !familyCode) return null;
      const base = firebaseUrl.replace(/\/+$/, '');
      let url = base + '/families/' + familyCode + '.json';
      if (token) url += (url.indexOf('?') >= 0 ? '&' : '?') + 'auth=' + encodeURIComponent(token);
      return url;
    }
    async function remotePathAuth() {
      const auth = await ensureFirebaseAuth(false);
      return remotePath(auth.token || null);
    }

    function scheduleRemotePush() {
      // مسیر قدیمی Firebase اینجا بود. برای حساب مشترک جدید، sync record-level را زمان‌بندی کن.
      scheduleSharedSync();
    }

    async function pushRemote(manual) {
      try { closeSideMenu(); } catch (e) {}
      // حساب مشترک جدید فقط از shared_records استفاده می‌کند.
      // account_data حذف شد چون last-write-wins روی کل bundle باعث از بین رفتن
      // تغییرات همزمان دو دستگاه می‌شد.
      return await syncSharedData(!!manual);
    }

    async function pullRemote(manual) {
      try { closeSideMenu(); } catch (e) {}
      // دریافت نیز همان مسیر record-level را استفاده می‌کند تا رکوردهای هر دو کاربر
      // مستقل از هم merge شوند.
      return await syncSharedData(!!manual);
    }

    function startSyncLoop() {
      /* ابر حذف شد — همگام‌سازی دوره‌ای غیرفعال */
      try { if (typeof syncTimer !== 'undefined' && syncTimer) clearInterval(syncTimer); } catch (e) {}
      syncTimer = null;
    }

    /* —— Installment reminders —— */
    function getReminderItems() {
      /* ۱.۳.۵۱: اقساط کامل پنهان: نوار یادآور قسط در هیچ ماهی نمی‌آید */
      if (!HK_INSTALLMENTS_ON) return [];
      const today = getTodayPersian();
      const todayIdx = dateToIndex(today.y, today.m, today.d);
      const items = [];

      plans.forEach(plan => {
        const count = Math.max(0, parseInt(plan.count, 10) || 0);
        const paid = Math.max(0, parseInt(plan.paidCount, 10) || 0);
        for (let i = paid; i < count; i++) {
          if (plan.paidEarlyMap && plan.paidEarlyMap[String(i)]) continue; /* پیش‌پرداخت شده */
          const due = dueDateForInstallment(plan, i);
          const dueIdx = dateToIndex(due.y, due.m, due.d);
          const amt = planInstallmentAmount(plan);
          const name = plan.name || 'بدون نام';
          const qNum = toPersianDigits(i + 1) + ' از ' + toPersianDigits(count);
          // سمت راست = روز، وسط = ماه، سمت چپ = سال — اعداد تک‌رقمی با صفر
          const dueLabel = toPersianPad2(due.y) + '/' + toPersianPad2(due.m) + '/' + toPersianPad2(due.d);
          const warnIdx = dueIdx - 1;
          if (todayIdx === warnIdx) {
            items.push({ kind: 'tomorrow', badge: 'فردا', title: name, qNum, amount: amt, dueLabel });
          } else if (todayIdx === dueIdx) {
            items.push({ kind: 'today', badge: 'امروز', title: name, qNum, amount: amt, dueLabel });
          } else if (todayIdx > dueIdx) {
            const daysLate = todayIdx - dueIdx;
            items.push({
              kind: 'overdue',
              badge: toPersianDigits(daysLate) + ' روز تاخیر',
              title: name, qNum, amount: amt, dueLabel
            });
          }
          break;
        }
      });
      return items;
    }

    
    function computePersonEndingInstants() {
      const map = {};
      try {
        (typeof allPersonTitles === 'function' ? allPersonTitles() : []).forEach(function(t) {
          try {
            const tot = personTotals(t);
            map[t] = Number(tot && tot.instant) || 0;
          } catch (e) { map[t] = 0; }
        });
      } catch (e) {}
      return map;
    }
    /** موجودی آنی پایانی هر حساب (برای انتقال به ماه بعد) */
    function computeAccountEndingBalances() {
      const map = {};
      try {
        const labels = (typeof selectedAccountLabels === 'function') ? selectedAccountLabels() : [];
        labels.forEach(function(lb) {
          map[lb] = (typeof getAccountOpeningBalance === 'function' ? getAccountOpeningBalance(lb) : 0) || 0;
        });
        // جمع تراکنش‌های paid همه کاربران روی هر حساب (فقط حساب‌های موجود به ماه بعد منتقل می‌شوند)
        ['income', 'expense'].forEach(function(tab) {
          const sign = tab === 'income' ? 1 : -1;
          ((periodData[tab] && periodData[tab].sections) || []).forEach(function(sec) {
            (sec && sec.rows || []).forEach(function(r) {
              if (!r || (r.status || 'paid') !== 'paid') return;
              const acc = (r.account || '').trim();
              if (!acc || !isLiveAccountLabel(acc)) return;
              const amt = Number(r.amount) || 0;
              map[acc] = (map[acc] || 0) + sign * amt;
            });
          });
        });
      } catch (e) {}
      return map;
    }
    function autoAdvancePersianMonthIfNeeded() {
      try {
        const today = getTodayPersian();
        if (!today || !today.y || !today.m) return false;
        // اگر ماه/سال فعلی نرم‌افزار عقب‌تر از ماه واقعی است، جلو ببر
        let guard = 0;
        let advanced = false;
        while (guard < 24) {
          guard++;
          const curKey = (currentYear || 0) * 100 + (currentMonth || 0);
          const todayKey = today.y * 100 + today.m;
          if (curKey >= todayKey) break;
          // ذخیره ماه فعلی با موجودی پایانی
          try { persistCurrent(); } catch (eP) {}
          const ending = computePersonEndingInstants();
          const accEnding = (typeof computeAccountEndingBalances === 'function') ? computeAccountEndingBalances() : {};
          try {
            archive[periodKey(currentYear, currentMonth)] = JSON.parse(JSON.stringify(periodData));
          } catch (eA) {}
          // ماه بعد
          let nm = (currentMonth || 1) + 1;
          let ny = currentYear || today.y;
          if (nm > 12) { nm = 1; ny += 1; }
          currentMonth = nm;
          currentYear = ny;
          // بارگذاری ماه جدید
          try { loadCurrent(); } catch (eL) {}
          if (!periodData.personOpeningInstant || typeof periodData.personOpeningInstant !== 'object') {
            periodData.personOpeningInstant = {};
          }
          if (!periodData.accountOpeningInstant || typeof periodData.accountOpeningInstant !== 'object') {
            periodData.accountOpeningInstant = {};
          }
          var hasRows = false;
          try {
            ['income', 'expense'].forEach(function(tab) {
              (periodData[tab] && periodData[tab].sections || []).forEach(function(s) {
                if (s && s.rows && s.rows.some(function(r) { return r && (r.amount || r.desc); })) hasRows = true;
              });
            });
          } catch (eH) {}
          if (!hasRows) {
            periodData.personOpeningInstant = ending;
            periodData.accountOpeningInstant = accEnding;
          } else {
            Object.keys(ending).forEach(function(k) {
              if (periodData.personOpeningInstant[k] == null) periodData.personOpeningInstant[k] = ending[k];
            });
            /* ماهی که الان رسیده: موجودی اول ماه = پایان ماه قبل. عددی که قبلاً (وقتی این ماه آینده بود) ذخیره شده کهنه است
               و جایگزین می‌شود؛ فقط حسابی که در همین ماه ساخته شده موجودی اولیهٔ خودش را نگه می‌دارد */
            var _arrK = currentYear * 100 + currentMonth;
            Object.keys(accEnding).forEach(function(k) {
              var _ck = 0; try { _ck = _hkAccCreationKey(k); } catch (eCk) {}
              if (periodData.accountOpeningInstant[k] == null || _ck < _arrK) periodData.accountOpeningInstant[k] = accEnding[k];
            });
          }
          /* ۱.۴.۴۵: «پایان ماه قبل» همین لحظه کنار موجودی اول ثبت می‌شود تا اگر ماه قبل بعداً عوض شد، موجودی اول این ماه به‌اندازهٔ همان تغییر جابه‌جا شود */
          try { periodData.accountOpeningBase = Object.assign({}, accEnding); } catch (eBs) {}
          /* موجودی زمان ایجاد کارت قفل است — با پایان ماه عوض نشود */
          try { persistCurrent(); } catch (eP2) {}
          advanced = true;
        }
        if (advanced) {
          try {
            const hm = document.getElementById('monthSelect');
            const hy = document.getElementById('yearSelect');
            if (hm) hm.value = currentMonth;
            if (hy) hy.value = currentYear;
            const mw = document.getElementById('monthSelectWrap');
            const yw = document.getElementById('yearSelectWrap');
            if (mw && mw.setValue) mw.setValue(currentMonth);
            if (yw && yw.setValue) yw.setValue(currentYear);
          } catch (eS) {}
          try { scheduleSave(); } catch (e) {}
          try { renderAll(); } catch (e) {}
          try { renderHomeCards(); } catch (e) {}
        }
        return advanced;
      } catch (e) {
        return false;
      }
    }

    function checkInstallReminders() {
      const bar = document.getElementById('remindBar');
      const banner = document.getElementById('remindBanner');
      const dot = document.getElementById('remindDot');
      let items = [];
      try { items = getReminderItems() || []; } catch (e) { items = []; }
      if (!bar || !banner) return;
      if (bar._dismissing) return; /* در حال انیمیشن بسته شدن */
      // یادآور باید داخل sticky-chrome بماند
      try {
        const chrome = document.getElementById('stickyChrome');
        if (chrome && bar.parentNode !== chrome) {
          const tabs = document.getElementById('tabsBar');
          if (tabs && tabs.parentNode === chrome) chrome.insertBefore(bar, tabs);
          else chrome.appendChild(bar);
        }
      } catch (e) {}
      if (window._remindDismissed && window._remindDismissed.install) {
        /* کاربر باکس اقساط را (موقتاً) بسته است؛ تا ورود دوباره به نرم‌افزار نمایش داده نمی‌شود */
        bar.style.display = 'none';
        bar.classList.remove('has-alerts');
        bar.classList.remove('open');
        bar.classList.remove('open-overlay');
        if (dot) dot.style.display = 'none';
        requestAnimationFrame(syncChromeHeight);
        return;
      }
      if (!items.length) {
        bar.style.display = 'none';
        bar.classList.remove('has-alerts');
        banner.innerHTML = '';
        if (dot) dot.style.display = 'none';
        requestAnimationFrame(syncChromeHeight);
        return;
      }
      bar.style.display = 'block';
      bar.classList.remove('has-alerts');
      if (dot) { dot.style.display = 'none'; }
      let html = '<div class="remind-table-wrap"><table class="remind-table"><thead><tr>' +
        '<th style="text-align:center;">وضعیت</th><th style="text-align:center;">نام</th><th style="text-align:center;">قسط</th><th style="text-align:center;">مبلغ</th><th style="text-align:center;">سررسید</th>' +
        '</tr></thead><tbody>';
      items.forEach(i => {
        html += '<tr>' +
          '<td class="r-badge-cell"><span class="remind-badge ' + i.kind + '">' + escapeHtml(i.badge) + '</span></td>' +
          '<td class="r-name"><strong>' + escapeHtml(i.title) + '</strong></td>' +
          '<td style="text-align:center;">' + escapeHtml(i.qNum) + '</td>' +
          '<td class="r-amt">' + formatNum(i.amount) + '</td>' +
          '<td class="r-due">' + escapeHtml(i.dueLabel) + '</td>' +
          '</tr>';
      });
      html += '</tbody></table></div>';
      banner.innerHTML = html;
      requestAnimationFrame(syncChromeHeight);

      if ('Notification' in window && Notification.permission === 'granted') {
        const today = getTodayPersian();
        const key = 'notif_' + today.y + '_' + today.m + '_' + today.d;
        if (!sessionStorage.getItem(key)) {
          const body = items.map(i => i.badge + ': ' + i.title + ' قسط ' + i.qNum).join(' | ');
          try {
            new Notification('یادآوری اقساط', { body: body, dir: 'rtl' });
            sessionStorage.setItem(key, '1');
          } catch (e) {}
        }
      }
    }
    function closeRemindBar() {
      try {
        const bar = document.getElementById('remindBar');
        const bd = document.getElementById('remindBackdrop');
        if (bar) {
          bar.classList.remove('open');
          bar.classList.remove('open-overlay');
        }
        const arrow = document.getElementById('remindArrow');
        if (arrow) arrow.style.transform = '';
        try { if (window.resetRemindCollapseStyles) window.resetRemindCollapseStyles(); } catch (eR) {}
        /* بستن یادآور کاربر هم اگر باز است */
        try {
          const ur = document.getElementById('userRemindBar');
          if (ur) {
            ur.classList.remove('open');
            ur.classList.remove('open-overlay');
          }
        } catch (eU) {}
        if (bd) bd.classList.remove('open');
        // ارتفاع کروم را قفل نگه دار تا صفحه اصلی تکان نخورد
        try {
          const locked = document.documentElement.style.getPropertyValue('--chrome-h');
          if (locked) {
            document.body.style.paddingTop = 'calc(' + locked.trim() + ' + env(safe-area-inset-top, 0px))';
          }
        } catch (eP) {}
      } catch (e) {}
    }
    function bindRemindScrollClose() {
      if (window._remindScrollCloseBound) return;
      window._remindScrollCloseBound = true;
      let lastY = 0;
      let touching = false;
      window._remindCollapse = 0; // 0 باز کامل … 1 بسته
      function getRemindBody() {
        const bar = document.getElementById('remindBar');
        return bar && (bar.querySelector('.remind-bar-body') || document.getElementById('remindBanner'));
      }
      function applyRemindCollapse(p, withTransition) {
        const bar = document.getElementById('remindBar');
        if (!bar || !bar.classList.contains('open')) return;
        const body = getRemindBody();
        p = Math.max(0, Math.min(1, p));
        window._remindCollapse = p;
        if (body) {
          const full = body._fullH || body.scrollHeight || body.offsetHeight || 280;
          body._fullH = full;
          const h = Math.max(0, Math.round(full * (1 - p)));
          body.style.overflow = 'hidden';
          if (withTransition) body.style.transition = 'max-height 0.22s ease, opacity 0.22s ease';
          else body.style.transition = 'none';
          body.style.maxHeight = h + 'px';
          body.style.opacity = String(Math.max(0.2, 1 - p * 0.85));
        }
      }
      function snapRemindCollapse() {
        const p = window._remindCollapse || 0;
        // بیشتر از نصف باز بود (collapse < 0.5) → کامل باز؛ وگرنه ببند
        if (p < 0.5) {
          applyRemindCollapse(0, true);
          setTimeout(function() {
            try { if (window.resetRemindCollapseStyles) window.resetRemindCollapseStyles(); } catch (e) {}
          }, 240);
        } else {
          applyRemindCollapse(1, true);
          setTimeout(function() {
            try { closeRemindBar(); } catch (e) {}
          }, 200);
        }
      }
      function resetRemindCollapseStyles() {
        const body = getRemindBody();
        if (body) {
          body.style.maxHeight = '';
          body.style.opacity = '';
          body.style.overflow = '';
          body.style.transition = '';
          body._fullH = 0;
        }
        window._remindCollapse = 0;
      }
      window.resetRemindCollapseStyles = resetRemindCollapseStyles;
      document.addEventListener('touchstart', function(e) {
        if (!e.touches || !e.touches[0]) return;
        lastY = e.touches[0].clientY;
        touching = true;
        const bar = document.getElementById('remindBar');
        if (bar && bar.classList.contains('open')) {
          const body = getRemindBody();
          if (body && !body._fullH) body._fullH = body.scrollHeight || body.offsetHeight || 280;
        }
      }, { passive: true });
      document.addEventListener('touchmove', function(e) {
        if (!touching) return;
        const bar = document.getElementById('remindBar');
        if (!bar || !bar.classList.contains('open')) return;
        if (!e.touches || !e.touches[0]) return;
        const y = e.touches[0].clientY;
        const dy = y - lastY;
        lastY = y;
        if (dy < 0) {
          applyRemindCollapse((window._remindCollapse || 0) + (-dy) / 220, false);
        } else if (dy > 0 && (window._remindCollapse || 0) > 0) {
          applyRemindCollapse((window._remindCollapse || 0) - dy / 260, false);
        }
      }, { passive: true });
      document.addEventListener('touchend', function() {
        if (!touching) return;
        touching = false;
        const bar = document.getElementById('remindBar');
        if (!bar || !bar.classList.contains('open')) return;
        if ((window._remindCollapse || 0) > 0.02) snapRemindCollapse();
      }, { passive: true });
      document.addEventListener('touchcancel', function() {
        touching = false;
        const bar = document.getElementById('remindBar');
        if (!bar || !bar.classList.contains('open')) return;
        if ((window._remindCollapse || 0) > 0.02) snapRemindCollapse();
      }, { passive: true });
      // چرخ موس: فقط در حین حرکت، بدون snap لحظه‌ای
      document.addEventListener('wheel', function(e) {
        const bar = document.getElementById('remindBar');
        if (!bar || !bar.classList.contains('open')) return;
        if (e.deltaY < 0) {
          applyRemindCollapse((window._remindCollapse || 0) + (-e.deltaY) / 400, false);
        } else if (e.deltaY > 0 && (window._remindCollapse || 0) > 0) {
          applyRemindCollapse((window._remindCollapse || 0) - e.deltaY / 450, false);
        }
      }, { passive: true });
    }
    function toggleRemindBar() {
      const bar = document.getElementById('remindBar');
      const bd = document.getElementById('remindBackdrop');
      if (!bar) return;
      const willOpen = !bar.classList.contains('open');
      if (willOpen) {
        try { syncChromeHeight(); } catch (e) {}
        bar.classList.add('open');
        bar.classList.add('open-overlay');
        if (bd) bd.classList.add('open');
        const arrow = document.getElementById('remindArrow');
        if (arrow) arrow.style.transform = 'rotate(180deg)';
        try { bindRemindScrollClose(); } catch (eB) {}
      } else {
        closeRemindBar();
        // بدون syncChromeHeight تا صفحه جابه‌جا نشود
      }
    }

    function closeRemindBarIfOpen() {
      const bar = document.getElementById('remindBar');
      if (!bar || !bar.classList.contains('open')) return;
      bar.classList.remove('open');
      const arrow = document.getElementById('remindArrow');
      if (arrow) arrow.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
      requestAnimationFrame(() => {
        syncChromeHeight();
        moveTabIndicator();
      });
    }

    function requestNotifPermission() {
      if ('Notification' in window && Notification.permission === 'default') {
        setTimeout(function () {
          try { Notification.requestPermission(); } catch (e) {}
        }, 1500);
      }
    }


