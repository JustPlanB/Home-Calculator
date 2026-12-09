    /* ===== ۱.۴.۵۵: تم شب یلدا =====
       فعال فقط از ۲۹ آذر تا ۱ دی (روز پیش از شب یلدا تا روز پس از آن)؛ بیرون از این بازه هیچ چیزی ساخته یا نشان داده نمی‌شود.
       فقط تزئین: لایهٔ بی‌لمس (pointer-events: none) با ستاره‌های ریز، میوه‌ها و جام در کناره‌ها و باران بسیار کم‌تراکم دانهٔ انار و برف.
       «پیام تبریک» روزی یک بار. رنگ‌های ثابت برنامه (درآمد/مخارج) تغییر نمی‌کنند. */
    var HKY_ART = {
      melon: '<svg viewBox="0 0 120 70" width="100%" height="100%"><path d="M4 10h112a56 56 0 0 1-112 0z" fill="#5aa9a0"/><path d="M10 10h100a50 50 0 0 1-100 0z" fill="#86c7bf"/><path d="M15 10h90a45 45 0 0 1-90 0z" fill="#fff"/><path d="M19 10h82a41 41 0 0 1-82 0z" fill="#ff6b81"/><g fill="#1f2433"><ellipse cx="38" cy="22" rx="3" ry="5" transform="rotate(-20 38 22)"/><ellipse cx="55" cy="30" rx="3" ry="5"/><ellipse cx="72" cy="30" rx="3" ry="5"/><ellipse cx="86" cy="22" rx="3" ry="5" transform="rotate(20 86 22)"/><ellipse cx="62" cy="18" rx="2.6" ry="4.4"/></g><g stroke="#ffd2da" stroke-width="1.4" stroke-linecap="round"><path d="M30 14l6 6M46 15l4 8M80 15l-4 8M94 14l-6 6"/></g></svg>',
      pomeHalf: '<svg viewBox="0 0 72 72" width="100%" height="100%"><path d="M24 7l5 8 7-10 7 10 5-8 2 13H22z" fill="#c92f48"/><circle cx="36" cy="42" r="28" fill="#d9374f"/><circle cx="36" cy="42" r="23" fill="#ffa3b4"/><path d="M36 20v44M16 36q20 10 40 0" stroke="#d9374f" stroke-width="2.4" fill="none" stroke-linecap="round"/><g fill="#ff6a86"><circle cx="26" cy="30" r="4.2"/><circle cx="46" cy="30" r="4.2"/><circle cx="24" cy="46" r="4.2"/><circle cx="48" cy="46" r="4.2"/><circle cx="36" cy="55" r="4.2"/><circle cx="30" cy="40" r="3.6"/><circle cx="43" cy="40" r="3.6"/></g></svg>',
      pomeWhole: '<svg viewBox="0 0 60 64" width="100%" height="100%"><path d="M20 6l4 8 6-10 6 10 4-8 2 12H18z" fill="#c92f48"/><circle cx="30" cy="38" r="22" fill="#e0475a"/><path d="M18 30q6-8 16-6" stroke="#ff9bb0" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M14 44q4 8 14 9" stroke="#b02640" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
      leaf: '<svg viewBox="0 0 40 18" width="100%" height="100%"><path d="M1 10C8-3 28-3 39 9 28 21 9 21 1 10z" fill="#4aa39a"/><path d="M3 10q18-3 34-1" stroke="#2f7f77" stroke-width="1.2" fill="none"/></svg>',
      glass: '<svg viewBox="0 0 40 64" width="100%" height="100%"><path d="M8 4h24c1 16-4 27-12 29C12 31 7 20 8 4z" fill="rgba(255,255,255,0.16)" stroke="#d7dfe9" stroke-width="1.6"/><path d="M9.6 15h20.8c-1 10-5 16-10.4 17-5.4-1-9.4-7-10.4-17z" fill="#a3123a"/><path d="M13 8q-1 8 1 14" stroke="rgba(255,255,255,0.55)" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M20 33v22M11 58h18" stroke="#d7dfe9" stroke-width="2" stroke-linecap="round"/></svg>'
    };
    /* روز پیش از شب یلدا (۲۹ آذر) تا روز پس از آن (۱ دی) */
    function hkYaldaActive() {
      try { var t = getTodayPersian(); return !!t && ((t.m === 9 && t.d >= 29) || (t.m === 10 && t.d === 1)); } catch (e) { return false; }
    }
    function hkYaldaUnmount() { var o = document.getElementById('hkYalda'); if (o) o.remove(); }
    function hkYaldaMount() {
      if (document.getElementById('hkYalda') || !document.body) return;
      var o = document.createElement('div'); o.id = 'hkYalda'; o.setAttribute('aria-hidden', 'true');
      var h = '<div class="hky-sky"></div><div class="hky-glow"></div>';
      [[8, 5], [21, 2], [35, 7], [48, 3], [63, 6], [77, 2], [90, 6], [15, 13], [57, 12], [94, 14]].forEach(function (s, i) {
        h += '<i class="hky-star" style="left:' + s[0] + '%;top:' + s[1] + '%;animation-delay:' + ((i * 0.7) % 3.4).toFixed(1) + 's"></i>';
      });
      /* میوه‌ها: گوشهٔ پایین، کمی بیرون از لبه تا روی دکمه‌ها نیفتد */
      h += '<div class="hky-art" style="right:-8px;bottom:-12px;width:96px;height:56px;transform:rotate(-10deg)">' + HKY_ART.melon + '</div>';
      h += '<div class="hky-art" style="left:-10px;bottom:-10px;width:56px;height:56px;transform:rotate(8deg)">' + HKY_ART.pomeHalf + '</div>';
      h += '<div class="hky-art" style="left:34px;bottom:-14px;width:34px;height:36px">' + HKY_ART.pomeWhole + '</div>';
      h += '<div class="hky-art" style="right:70px;bottom:-4px;width:34px;height:14px;transform:rotate(-14deg)">' + HKY_ART.leaf + '</div>';
      h += '<div class="hky-art" style="left:78px;bottom:-6px;width:20px;height:44px;transform:rotate(6deg)">' + HKY_ART.glass + '</div>';
      /* باران کم‌تراکم: دانهٔ انار و برف (شمارهٔ ثابت برای پراکندگی یکنواخت) */
      for (var i = 0; i < 20; i++) {
        var seed = i % 2 === 0, left = 3 + ((i * 37) % 94), dur = 11 + ((i * 5) % 9), del = -((i * 7) % 16), sw = ((i % 2 ? 1 : -1) * (14 + (i * 3) % 22));
        h += '<i class="hky-p ' + (seed ? 'hky-seed' : 'hky-snow') + '" style="left:' + left + '%;animation-duration:' + dur + 's;animation-delay:' + del + 's;--sw:' + sw + 'px"></i>';
      }
      o.innerHTML = h; document.body.appendChild(o);
    }
    function hkYaldaGreetOnce() {
      try {
        if (navigator.webdriver && !window.__hkYaldaForce) return;
        var t = getTodayPersian(), key = 'hk_yalda_seen', stamp = t.y + '-' + t.m + '-' + t.d;
        if (localStorage.getItem(key) === stamp) return;
        /* باکس یا پنجرهٔ دیگری باز است / قفل: همین امروز دوباره (بار بعد) */
        if (document.querySelector('.modal-overlay.open, .backup-pick-overlay, #hkRowEdit, .hk-re-ov')) return;
        localStorage.setItem(key, stamp);
        var ov = document.createElement('div'); ov.id = 'hkYaldaGreet'; ov.className = 'backup-pick-overlay'; ov.setAttribute('data-hk-back', '1');
        var pn = document.createElement('div'); pn.className = 'backup-pick-panel hky-greet-panel';
        pn.innerHTML = '<div class="hky-greet-art"><div style="width:68px;height:40px;transform:rotate(-6deg)">' + HKY_ART.melon + '</div><div style="width:44px;height:48px">' + HKY_ART.pomeWhole + '</div><div style="width:28px;height:52px">' + HKY_ART.glass + '</div></div>' +
          '<div class="hky-greet-t">شب یلدا مبارک</div>' +
          '<div class="hky-greet-b">بلندترین شب سال، با آرزوی دورهمی‌های گرم و حسابی روشن و منظم برایتان.</div>' +
          '<div class="backup-pick-actions"><button type="button" style="background:#08b5f5;color:#04202b">ممنون</button></div>';
        ov.appendChild(pn);
        var close = function () { try { ov.remove(); } catch (e) {} };
        ov._hkCancel = close; ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
        pn.querySelector('button').onclick = close;
        document.body.appendChild(ov);
      } catch (e) {}
    }
    function hkYaldaSync() {
      try {
        if (hkYaldaActive()) hkYaldaMount(); else hkYaldaUnmount();
      } catch (e) {}
    }
    (function () {
      function start() {
        hkYaldaSync();
        if (hkYaldaActive()) setTimeout(hkYaldaGreetOnce, 2200);
        /* نیمه‌شب/برگشت از پس‌زمینه: اگر تاریخ از بازه بیرون رفت یا وارد شد، به‌روز شود */
        setInterval(hkYaldaSync, 300000);
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') hkYaldaSync(); });
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    })();
    try { window.hkYaldaActive = hkYaldaActive; window.hkYaldaGreetOnce = hkYaldaGreetOnce; } catch (eYw) {}
