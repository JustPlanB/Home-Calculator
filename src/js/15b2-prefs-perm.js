    /* ۱.۴.۵۶: صفحهٔ «دسترسی‌ها» در شخصی‌سازی (از 15b-prefs.js جدا شد تا آن فایل از ۱۰۰ک کوچک‌تر بماند).
       همهٔ دسترسی‌ها یک‌جا؛ لمس هر کلید = صفحهٔ دسترسی همان مورد در تنظیمات گوشی (وضعیت از خود گوشی خوانده می‌شود) */
    function hkPrefsPermBuild(body, grp, rowEl, chev) {
          var g = grp(body);
          var B = hkBankSmsPlugin();
          var defs = [['sms', 'sms', 'پیامک بانکی (دریافت و خواندن)'], ['notif', 'remind', 'اعلان‌ها'], ['mic', 'recap', 'میکروفون (صدا و یادداشت صوتی)']];
          var sws = {};
          defs.forEach(function (d) {
            var r = rowEl(g, d[1], d[2]); r.dataset.k = 'perm-' + d[0];
            var b = document.createElement('button'); b.type = 'button'; b.className = 'hk-pf-sw'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', 'false'); b.setAttribute('aria-label', d[2]);
            r.appendChild(b); sws[d[0]] = b;
            var go = function (e) { if (e) e.stopPropagation(); try { if (B) B.openPermSettings({ which: d[0] }); } catch (eO) {} };
            b.onclick = go; r.onclick = function (e) { if (e.target !== b) go(e); };
          });
          var note = document.createElement('div'); note.className = 'hk-pf-note'; note.textContent = 'با لمس هر کلید، صفحهٔ دسترسی همان مورد در تنظیمات گوشی باز می‌شود. دوربین دسترسی جدا نمی‌خواهد؛ عکس با دوربین خود گوشی گرفته می‌شود.';
          body.appendChild(note);
          var more = rowEl(grp(body), null, 'همهٔ دسترسی‌ها در تنظیمات گوشی', 'button'); more.dataset.k = 'perm-all';
          more.insertAdjacentHTML('beforeend', chev); more.onclick = function () { try { if (B) B.openPermSettings({ which: 'sms' }); } catch (eA) {} };
          var refresh = function () {
            if (!B || typeof B.permStatus !== 'function') { g.style.display = 'none'; return; }
            B.permStatus().then(function (r) {
              var st = { sms: !!(r && r.sms) && !(r && r.smsRead === false), notif: !!(r && r.notif), mic: !!(r && r.mic) };
              Object.keys(sws).forEach(function (k) { sws[k].classList.toggle('on', st[k]); sws[k].setAttribute('aria-checked', st[k] ? 'true' : 'false'); });
            }).catch(function () {});
          };
          refresh();
          var vis = function () { if (!document.body.contains(body)) { document.removeEventListener('visibilitychange', vis); return; } if (document.visibilityState === 'visible') refresh(); };
          document.addEventListener('visibilitychange', vis);
    }
