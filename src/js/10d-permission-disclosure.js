    /* ===== نسخهٔ بازار: پنجرهٔ توضیح پیش از درخواست دسترسی‌های اولین ورود =====
       فقط پیامک (دریافت و خواندن، با هم) و اعلان؛ بقیه (میکروفون) هنگام ورود به همان بخش پرسیده می‌شوند.
       بدون موافقت کاربر هیچ دسترسی‌ای خواسته نمی‌شود؛ هر وقت خواست، از شخصی‌سازی › دسترسی‌ها. */
    var HK_PERM_DISC_KEY = 'hk_perm_disc_v1';
    function hkPermDiscShown() { try { return localStorage.getItem(HK_PERM_DISC_KEY) === '1'; } catch (e) { return false; } }
    function hkStoreFirstRunPerms() {
      return new Promise(function (resolve) {
        var B = hkBankSmsPlugin();
        if (!B || hkPermDiscShown()) { resolve(); return; }
        /* بار اول: همان لحظهٔ باز شدن، پیش از راهنما (راهنما تا بسته شدن این پنجره شروع نمی‌شود)؛ کسی که راه‌اندازی اولیه را گذرانده پنجره را نمی‌بیند */
        try { if (localStorage.getItem(STORAGE_KEY + '_bankSetupDone') === '1') { resolve(); return; } } catch (eT) {}
        var ov = document.createElement('div'); ov.id = 'hkPermDisc'; ov.className = 'modal-overlay open'; ov.style.cssText = 'z-index:900;display:flex;align-items:center;justify-content:center;';
        var box = document.createElement('div'); box.className = 'modal-box hk-prefs hk-pf'; ov.appendChild(box);
        box.innerHTML = '<div class="hk-pf-h"><div class="hk-prefs-t hk-pf-t">مجوزهای نرم‌افزار</div></div>' +
          '<div class="hk-pf-body">' +
          '<div class="hk-pf-note"><b style="font-weight:800;color:var(--text)">پیامک:</b> فقط برای شناختن پیامک تراکنش بانکی و ثبت آن در دفتر شما. پیامک‌های رمز، کد تأیید و CVV2 هرگز خوانده یا ذخیره نمی‌شوند و هیچ پیامکی از گوشی بیرون نمی‌رود.</div>' +
          '<div class="hk-pf-note"><b style="font-weight:800;color:var(--text)">اعلان:</b> برای خبر دادن تراکنش تازه و یادآورهایی که خودتان می‌سازید.</div>' +
          '<button type="button" class="hk-pf-go" data-k="disc-ok" style="display:block;width:100%;margin-top:14px;padding:13px;border:0;border-radius:14px;background:#08b5f5;color:#fff;font:inherit;font-weight:700;font-size:15px;">ادامه بده</button></div>';
        document.body.appendChild(ov);
        var done = function (yes) {
          try { localStorage.setItem(HK_PERM_DISC_KEY, '1'); } catch (e) {}
          ov.remove();
          if (!yes) { resolve(); return; }
          Promise.resolve().then(function () { return B.requestPermission(); }).catch(function () {})
            .then(function () { setTimeout(resolve, 600); });
        };
        box.querySelector('[data-k="disc-ok"]').onclick = function () { done(true); };
        ov._hkCancel = function () { /* با برگشت بسته نمی‌شود: انتخاب صریح لازم است */ };
      });
    }
