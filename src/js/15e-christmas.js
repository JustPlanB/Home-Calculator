    /* ===== ۱.۴.۵۷: تم شب کریسمس (نسخهٔ ۳نفره؛ پنهان، در یادداشت‌ها نمی‌آید) =====
       فعال فقط از ۲۴ تا ۲۷ دسامبر (یک روز پیش از کریسمس تا دو روز بعد؛ تاریخ میلادی)؛ بیرون از این بازه هیچ چیزی ساخته نمی‌شود.
       فقط تزئین: لایهٔ بی‌لمس با برف، درخت کریسمس با گوی‌های رنگی در گوشه، و بابانوئل با درشکه‌اش که هنگام باز شدن نرم‌افزار یک دور
       بالای صفحه می‌زند و می‌رود. رنگ‌های ثابت نرم‌افزار (درآمد/مخارج) تغییر نمی‌کنند. */
    var HKX_ART = {
      tree: '<svg viewBox="0 0 100 140" width="100%" height="100%"><rect x="44" y="118" width="12" height="18" rx="2" fill="#7a4a24"/><path d="M50 12l-30 38h14L14 82h20L8 118h84L66 82h20L66 50h14z" fill="#1f8a4c"/><path d="M50 12l-22 30h12L22 70h16L16 100h68L62 70h16L60 42h12z" fill="#27a85c"/><path d="M50 2l3.5 8.5 9 .7-6.9 5.8 2.2 8.8L50 21l-7.8 4.8 2.2-8.8-6.9-5.8 9-.7z" fill="#ffd60a"/><circle cx="36" cy="58" r="5" fill="#ff453a"/><circle cx="62" cy="48" r="4.5" fill="#08b5f5"/><circle cx="50" cy="76" r="5.5" fill="#ffd60a"/><circle cx="28" cy="92" r="5" fill="#bf5af2"/><circle cx="72" cy="88" r="5" fill="#ff9f0a"/><circle cx="48" cy="104" r="5" fill="#ff453a"/><circle cx="66" cy="68" r="4" fill="#32d74b"/><circle cx="34" cy="76" r="4" fill="#64d2ff"/></svg>',
      sleigh: '<svg viewBox="0 0 230 80" width="100%" height="100%"><g transform="translate(40 0)"><g fill="#8b5a2b"><ellipse cx="40" cy="42" rx="19" ry="9"/><circle cx="62" cy="34" r="6"/><path d="M56 30l-4-10M60 29l2-11M66 30l5-9" stroke="#8b5a2b" stroke-width="2" fill="none"/><rect x="26" y="48" width="3" height="14"/><rect x="34" y="49" width="3" height="14"/><rect x="46" y="49" width="3" height="14"/><rect x="53" y="48" width="3" height="14"/></g><circle cx="67" cy="34" r="2.6" fill="#ff453a"/></g>' +
        '<path d="M112 52L96 46" stroke="#3b2a1a" stroke-width="2" fill="none"/><path d="M106 62h110c6 0 9-5 4-9" stroke="#d7b450" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M112 58h98l4-20c-14 4-26 4-40 0-14 4-26 4-40 0z" fill="#c92f2f"/><path d="M112 58h98" stroke="#7a1414" stroke-width="2"/>' +
        '<circle cx="150" cy="30" r="12" fill="#ff453a"/><circle cx="152" cy="22" r="5.5" fill="#ffd9b0"/><path d="M143 20c2-12 14-12 17 0z" fill="#ff453a"/><circle cx="144" cy="10" r="3.5" fill="#fff"/><path d="M144 21h17" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path d="M148 27c3 4 8 4 10 0" fill="#fff"/><rect x="158" y="34" width="14" height="22" rx="3" fill="#2f8f4e"/><rect x="176" y="40" width="12" height="16" rx="2" fill="#08b5f5"/></svg>'
    };
    /* ۲۴ تا ۲۷ دسامبر (ماه ۱۲ میلادی) */
    function hkXmasActive() {
      try { if (window.__hkXmasForce != null) return !!window.__hkXmasForce; var d = new Date(); return d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 27; } catch (e) { return false; }
    }
    function hkXmasUnmount() { var o = document.getElementById('hkXmas'); if (o) o.remove(); }
    function hkXmasMount() {
      if (document.getElementById('hkXmas') || !document.body) return;
      var o = document.createElement('div'); o.id = 'hkXmas'; o.setAttribute('aria-hidden', 'true');
      var h = '<div class="hkx-sky"></div>';
      h += '<div class="hkx-tree">' + HKX_ART.tree + '</div>';
      /* برف: شمارهٔ ثابت برای پراکندگی یکنواخت */
      for (var i = 0; i < 28; i++) {
        var left = 2 + ((i * 37) % 96), dur = 9 + ((i * 5) % 9), del = -((i * 7) % 16), sw = ((i % 2 ? 1 : -1) * (10 + (i * 3) % 24)), sz = 3 + (i % 3);
        h += '<i class="hkx-snow" style="left:' + left + '%;width:' + sz + 'px;height:' + sz + 'px;animation-duration:' + dur + 's;animation-delay:' + del + 's;--sw:' + sw + 'px"></i>';
      }
      h += '<div class="hkx-sleigh">' + HKX_ART.sleigh + '</div>';
      o.innerHTML = h; document.body.appendChild(o);
      var sl = o.querySelector('.hkx-sleigh');
      if (sl) sl.addEventListener('animationend', function () { try { sl.remove(); } catch (e) {} });
    }
    function hkXmasSync() { try { if (hkXmasActive()) hkXmasMount(); else hkXmasUnmount(); } catch (e) {} }
    (function () {
      function start() {
        hkXmasSync();
        /* نیمه‌شب/برگشت از پس‌زمینه: اگر تاریخ از بازه بیرون رفت یا وارد شد، به‌روز شود (بابانوئل فقط یک‌بار در هر باز شدن نرم‌افزار می‌آید) */
        setInterval(hkXmasSync, 300000);
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') hkXmasSync(); });
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    })();
    try { window.hkXmasActive = hkXmasActive; window.hkXmasSync = hkXmasSync; } catch (eXw) {}
