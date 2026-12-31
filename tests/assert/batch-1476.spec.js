/* ۱.۴.۷۶: مسدودی از «پیامک‌های ثبت‌نشده» فقط پیامک‌های بعدی را نادیده می‌گیرد؛ پیامک برمی‌گردد؛ ارقام فارسی؛ تومان در اعلان؛ نوار لغو */
const { chromium } = require('playwright'); const path = require('path');
const INDEX = process.env.HK_INDEX || path.resolve(__dirname, '../../index.html');
let fail = 0; const ok = (c, m) => { if (!c) fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await p.goto('file://' + INDEX);
  await p.waitForTimeout(2200);
  const R = await p.evaluate(async () => {
    const w = (ms) => new Promise(r => setTimeout(r, ms)), o = {};
    selectedBankAccounts = [{ id: 'a1', bank: 'بانک ملی', label: 'ملی ۲۰۰۲', srcName: 'بانک ملی · ۲۰۰۲', openingBalance: 0 }];
    const raw = 'برداشت 1,200,000\nحساب 1630166345\nمانده 5,000,000';
    hkUnregAdd({ raw: raw, sender: '', at: Date.now() });
    hkOpenUnregSms(); await w(400);
    o.digits = document.querySelector('#hkUnregOv .hk-ur-tx').textContent;
    document.querySelector('#hkUnregOv .hk-ur-b[data-a=blk]').click(); await w(300);
    const L = hkBlockedLoad(); o.n = L.length; o.keep = !!(L[0] && L[0].keep); o.msgs = L[0] && L[0].msgs ? L[0].msgs.length : 0;
    try { hkBlockedFillAccts(); } catch (e) {}
    o.accts = !!(hkBlockedLoad()[0].accts && hkBlockedLoad()[0].accts.length);
    o.hidden = hkAccHidden('ملی ۲۰۰۲'); o.unregAfterBlock = hkUnregLoad().length;
    hkOpenBlockedAccounts(); await w(300);
    o.secs = document.querySelectorAll('#hkBlockOv .hk-block-h.off').length;
    document.querySelector('#hkBlockOv .hk-block-un').click(); await w(300);
    o.unregAfterUnblock = hkUnregLoad().length; o.blockedAfter = hkBlockedLoad().length;
    return o;
  });
  ok(!/[0-9]/.test(R.digits), 'متن پیامک در منوی ثبت‌نشده ارقام فارسی دارد');
  ok(R.n === 1 && R.keep && !R.accts && !R.hidden, 'مسدودی: کارت و ردیف‌های قبلی پنهان نشد');
  ok(R.msgs === 1 && R.unregAfterBlock === 0, 'پیامک مسدودشده از ثبت‌نشده‌ها رفت و در فهرست نادیده‌ها ماند');
  ok(R.secs === 1, 'مسدودی فقط-پیامک در بخش جدا («پیامک‌های نادیده») است');
  ok(R.unregAfterUnblock === 1 && R.blockedAfter === 0, 'کلید روشن/خاموش: پیامک به ثبت‌نشده‌ها برگشت');
  await b.close();
  const src = require('../lib/android-src.js')();
  ok(/fmtFa\(amA\/10\)\+" تومان"/.test(src), 'اعلان: مبلغ رنگی به تومان');
  ok(/faDigits\(text\)/.test(src), 'اعلان: ارقام متن فارسی');
  { const b2 = await chromium.launch(); const p2 = await (await b2.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await p2.goto('file://' + INDEX); await p2.waitForTimeout(2000);
    const Q = await p2.evaluate(async () => { const w = (ms) => new Promise(r => setTimeout(r, ms)), o = {};
      selectedBankAccounts = [{ id: 'a1', bank: 'بانک ملی', label: 'ملی ۲۰۰۲', srcName: 'بانک ملی · ۲۰۰۲', openingBalance: 0 }];
      hkUnregAdd({ raw: 'برداشت 1,200,000\nحساب 1630166345\nمانده 5,000,000', sender: '', at: Date.now() }); hkOpenUnregSms(); await w(400);
      document.querySelector('#hkUnregOv .hk-ur-b[data-a=del]').click(); await w(400); onBackGuard(); await w(500);
      o.confirmClosed = !document.getElementById('confirmModal').classList.contains('open'); o.ovStays = !!document.getElementById('hkUnregOv');
      const ov0 = document.getElementById('hkUnregOv'); document.querySelector('#hkUnregOv .hk-ur-b[data-a=reg]').click(); await w(600); hkSmsDismiss(); await w(700);
      o.sameOv = document.getElementById('hkUnregOv') === ov0 && getComputedStyle(ov0).visibility === 'visible';
      o.kept = hkUnregLoad().length; o.smsClosed = !isSmsConfirmOpen(); return o; });
    ok(Q.confirmClosed && Q.ovStays, 'بازگشت روی تأییدیهٔ حذف: فقط تأییدیه بسته می‌شود نه منوی زیرش');
    ok(Q.kept === 1 && Q.smsClosed, 'ثبت از ثبت‌نشده‌ها: بازگشت/بیرون باکس، پیامک را ثبت نمی‌کند و همان‌جا نگه می‌دارد');
    ok(Q.sameOv, 'همان صفحهٔ «ثبت‌نشده‌ها» می‌ماند (دوباره باز نمی‌شود)');
    await b2.close(); }
  { const fs = require('fs'); const html = fs.readFileSync(path.resolve(__dirname, '../../src/html/02-body.html'), 'utf8'); const m = /AL = \[([^\]]*)\]/.exec(html);
    ok(m && m[1].split(',').every(v => /^-?[0-9.]+$/.test(v.trim())), 'اسپلش وب: زاویه‌ها عددی‌اند (رشته باشند «-30»+«0» می‌شود «-300» و «۰» کج می‌شود)'); }
  { const fs = require('fs'); const j = fs.readFileSync(path.resolve(__dirname, '../../android-src/MainActivity.java'), 'utf8');
    const bridgeBody = (/class HkSysBridge \{([\s\S]*?)\n  \}/.exec(j) || [])[1] || '';
    ok(/protected void load\(\)\s*\{[\s\S]*?addJavascriptInterface\(new HkSysBridge\(\),"HkSys"\)[\s\S]*?super\.load\(\)/.test(j), 'HkSys پیش از loadUrl نصب می‌شود (override load پیش از super.load)');
    ok(/bridgeBuilder\.addWebViewListener/.test(j) && j.indexOf('bridgeBuilder.addWebViewListener') < j.indexOf('super.onCreate(savedInstanceState)'), 'WebViewListener پیش از ساخت Bridge ثبت می‌شود');
    ok(/SplashScreen\.installSplashScreen\(this\)[\s\S]*?setKeepOnScreenCondition[\s\S]*?!hkUiReady[\s\S]*?setOnExitAnimationListener[\s\S]*?hkSplashExit\(p\)/.test(j) && j.indexOf('installSplashScreen') < j.indexOf('super.onCreate(savedInstanceState)'), 'اسپلش سیستمی پیش از super.onCreate نصب می‌شود؛ شرط نگه‌داشتن تا رابط ساخته شود');
    ok(/boolean sysSplash\(\)\{ return true; \}/.test(bridgeBody) && /void appReady\(\)\{[^}]*hkUiReady=true; \}/.test(bridgeBody) && !/getWebView|hkSplashRemove|addView/.test(bridgeBody), 'پل HkSys فقط پرچم می‌گذارد؛ به View دست نمی‌زند');
    ok(!/hkCover|hkFailOpen|hkProbe|hkBoot|FrameLayout|addView|postDelayed|splashReady|appShown|hkWidgetSplash/.test(j), 'ماشین‌حالت قدیمی، پردهٔ دوم و تایمرها در MainActivity نیست');
    ok(/public void onStop\(\)\{ super\.onStop\(\); hkUiReady=true; hkSplashRemove\(\); \}/.test(j) && !/void onRestart\(|void onStart\(|void onResume\(|void onPause\(/.test(j), 'Home/خروج پیش از آماده شدن: اسپلش نگه داشته نمی‌شود؛ بقیهٔ چرخهٔ عمر دست‌نخورده');
    ok(!/setRecentsScreenshotEnabled|FLAG_SECURE/.test(j), 'setRecentsScreenshotEnabled و FLAG_SECURE استفاده نشده');
    const h = fs.readFileSync(path.resolve(__dirname, '../../src/html/02-body.html'), 'utf8');
    ok(/DUR = 450/.test(h) && /var f = still \? 100 : 150;/.test(h) && /setTimeout\(end, 300\)/.test(h) && /SDUR = 150/.test(h) && /LO = mv \? 13 : 0; HI = mv \? 29 : N/.test(h) && /play\(true\)/.test(h) && !/setTimeout\(start, 600\)|splashReady/.test(h) && /draw\(still && reduce \? 1 : 0\)/.test(h), 'مدت‌ها: انیمیشن ۴۵۰ms + محو ۱۵۰؛ انیمیشن کوتاه ۱۵۰ (نمونهٔ ۱۳ تا ۲۹) + محو ۱۰۰؛ Reduce Motion ۳۰۰ms'); }
  console.log(fail ? 'FAIL' : 'OK'); process.exit(fail ? 1 : 0);
})();
