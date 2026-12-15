    /* ===== نسخهٔ بازار: پنجرهٔ توضیح پیش از درخواست دسترسی‌های اولین ورود =====
       فقط پیامک (دریافت و خواندن، با هم) و اعلان؛ بقیه (میکروفون) هنگام ورود به همان بخش پرسیده می‌شوند.
       بدون موافقت کاربر هیچ دسترسی‌ای خواسته نمی‌شود؛ هر وقت خواست، از شخصی‌سازی › دسترسی‌ها. */
    var HK_PERM_DISC_KEY = 'hk_perm_disc_v1';
    function hkPermDiscShown() { try { return localStorage.getItem(HK_PERM_DISC_KEY) === '1'; } catch (e) { return false; } }
    function hkStoreFirstRunPerms() {
      return new Promise(function (resolve) {
        var B = hkBankSmsPlugin();
        if (!B || hkPermDiscShown()) { resolve(); return; }
        /* بار اول: بعد از راهنما (راهنما خودش دوباره این را صدا می‌زند)؛ کسی که راه‌اندازی اولیه را گذرانده پنجره را نمی‌بیند */
        try { if (localStorage.getItem(STORAGE_KEY + '_tourDone') !== '1' || localStorage.getItem(STORAGE_KEY + '_bankSetupDone') === '1') { resolve(); return; } } catch (eT) {}
        var ov = document.createElement('div'); ov.id = 'hkPermDisc'; ov.className = 'modal-overlay open'; ov.style.cssText = 'z-index:900;display:flex;align-items:center;justify-content:center;';
        var box = document.createElement('div'); box.className = 'modal-box hk-prefs hk-pf'; ov.appendChild(box);
        box.innerHTML = '<div class="hk-pf-h"><div class="hk-prefs-t hk-pf-t">دسترسی‌هایی که نرم‌افزار می‌خواهد</div></div>' +
          '<div class="hk-pf-body">' +
          '<div class="hk-pf-note"><b>پیامک (دریافت و خواندن):</b> فقط برای شناختن پیامک تراکنش بانکی و ثبت آن در دفتر شما. پیامک‌هایی که رمز، کد تأیید، CVV2 یا تاریخ انقضا دارند هرگز خوانده یا ذخیره نمی‌شوند. هیچ پیامکی از گوشی بیرون نمی‌رود.</div>' +
          '<div class="hk-pf-note"><b>اعلان‌ها:</b> برای خبر دادن پیامک تازهٔ بانکی و یادآورهایی که خودتان می‌سازید.</div>' +
          '<div class="hk-pf-note">میکروفون فقط وقتی پرسیده می‌شود که وارد بخش صدا شوید. دوربین دسترسی جدا نمی‌خواهد. هر وقت خواستید از «شخصی‌سازی › دسترسی‌ها» خاموش یا روشن کنید.</div>' +
          '<div class="hk-pf-grp" style="margin-top:12px"><button type="button" class="hk-pf-row" data-k="disc-ok"><span class="hk-pf-l">ادامه و دادن دسترسی</span></button>' +
          '<button type="button" class="hk-pf-row" data-k="disc-no"><span class="hk-pf-l">فعلاً نه</span></button></div></div>';
        document.body.appendChild(ov);
        var done = function (yes) {
          try { localStorage.setItem(HK_PERM_DISC_KEY, '1'); } catch (e) {}
          ov.remove();
          if (!yes) { resolve(); return; }
          Promise.resolve().then(function () { return B.requestPermission(); }).catch(function () {})
            .then(function () { return B.requestNotif ? B.requestNotif() : null; }).catch(function () {})
            .then(function () { setTimeout(resolve, 600); });
        };
        box.querySelector('[data-k="disc-ok"]').onclick = function () { done(true); };
        box.querySelector('[data-k="disc-no"]').onclick = function () { done(false); };
        ov._hkCancel = function () { /* با برگشت بسته نمی‌شود: انتخاب صریح لازم است */ };
      });
    }
