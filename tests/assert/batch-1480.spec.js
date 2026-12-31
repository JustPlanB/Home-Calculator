// ۱.۴.۸۲: اسپلش به سبک تلگرام در اندروید: اسپلش سیستمی با لوگوی Qero (آیکون متحرک) تا آماده شدن صفحه می‌ماند و کات می‌شود؛
// با بازگشت فعالیت بسته می‌شود (پردازه می‌ماند)؛ اسپلش وب و پردهٔ بومی در اندروید غیرفعال؛ نوار «لغو» با کشیدن افقی رد می‌شود.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const INDEX = require('../lib/index-url');
const androidSource = require('../lib/android-src');
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } }
(async () => {
  const a = androidSource(), root = path.join(__dirname, '..', '..');
  const mainJ = fs.readFileSync(path.join(root, 'android-src/MainActivity.java'), 'utf8');
  ok(/SplashScreen\.installSplashScreen\(this\)/.test(mainJ) && /hkBootOn\(\);/.test(mainJ) && /R\.drawable\.hk_splash_icon/.test(mainJ) && /getWindow\(\)\.getDecorView\(\)\)\.addView\(f/.test(mainJ), 'اندروید: اسپلش سیستمی و بلافاصله پردهٔ بومی هم‌شکل با همان لوگو (بدون تیرگی خالی)');
  ok(/onSplashScreenExit\(SplashScreenViewProvider p\)\{ p\.remove\(\); \}/.test(mainJ) && /void appShown\(\)\{ hkH\.post/.test(mainJ) && /hkBootOff\(\); \} \},3500\)/.test(mainJ), 'اسپلش سیستمی کات می‌شود؛ پرده با HkSys.appShown (اولین فریم صفحه) برداشته می‌شود، سقف ۳٫۵ ثانیه');
  ok(/boolean sysSplash\(\)\{ return true; \}/.test(mainJ) && /if\(true\) return;/.test(mainJ.slice(mainJ.indexOf('private void hkWidgetSplash'))), 'پردهٔ بومی و ورود ویجت غیرفعال؛ HkSys.sysSplash خبر می‌دهد');
  ok(/hk_splash_vec\.xml/.test(a) && /animator\/hk_sp_key\.xml/.test(a) && /valueType="'\+type\+'"|pathType/.test(a) && /windowSplashScreenAnimationDuration">'\+DUR/.test(a), 'آیکون اسپلش سیستمی: برداری متحرک از مسیرهای اسپلش وب (کلید و «۰»)');
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { window.__shown = 0; const P = 'qeroArchive_v5'; [P + '_tourDone', P + '_bankSetupDone', P + '_cardSwipeHintDone', P + '_recCleanupAsked'].forEach(k => localStorage.setItem(k, '1')); window.HK_SPLASH_TEST = true; window.__arm = 0; window.HkSys = { sdk: () => 34, sysSplash: () => true, appShown: () => { window.__shown++; }, arm: () => { window.__arm++; }, splashReady: () => {}, splashStarted: () => {}, splashDone: () => {} }; });
  const p = await ctx.newPage(); await p.goto(INDEX); await p.waitForTimeout(1800);
  ok(await p.evaluate(() => document.getElementById('hkSplash').className === 'hk-sp-off' && hkSplashState() === 'idle'), 'با اسپلش سیستمی: اسپلش وب روی برنامه نمی‌آید');
  ok(await p.evaluate(() => window.__shown === 1), 'پس از load و چند فریم، یک‌بار appShown فرستاده می‌شود (کات پردهٔ بومی)');
  await p.evaluate(() => hkSplashPlay(5)); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.getElementById('hkSplash').className === 'hk-sp-off' && hkSplashState() === 'idle'), 'ورود ویجت/بازگشت: اسپلش وب پخش نمی‌شود');
  const r = await p.evaluate(async () => {
    let min = 0, exit = 0; window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { minimizeApp: () => { min++; return Promise.resolve(); }, exitApp: () => { exit++; } } } };
    localStorage.removeItem('hk_lock_app_exit'); onBackGuard(); await new Promise(r => setTimeout(r, 400));
    return { min, exit, arm: window.__arm, lock: localStorage.getItem('hk_lock_app_exit') === '1', cls: document.getElementById('hkSplash').className };
  });
  ok(r.exit === 1 && r.min === 0 && r.arm === 0 && r.cls === 'hk-sp-off', 'Back: فعالیت بسته می‌شود (exitApp)؛ نه پس‌زمینه، نه پردهٔ اسپلش');
  ok(r.lock, 'قفل نرم‌افزار هنگام برگشتن مثل قبل رمز می‌خواهد');
  await ctx.close();
  /* کشیدن افقی نوار لغو */
  const c2 = await b.newContext({ viewport: { width: 385, height: 700 }, hasTouch: true }); const q = await c2.newPage();
  await q.goto(INDEX); await q.waitForTimeout(1800);
  const cd = await c2.newCDPSession(q);
  const tch = (t, x, y) => cd.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y }] });
  const swipe = async dx => { const [x, y] = await q.evaluate(() => { const e = document.getElementById('hkUndoBar').getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; }); await tch('touchStart', x, y); for (let i = 1; i <= 8; i++) await tch('touchMove', x + dx * i / 8, y); await tch('touchEnd'); };
  const gone = () => q.evaluate(() => !document.getElementById('hkUndoBar'));
  for (const dx of [140, -140]) { await q.evaluate(() => hkUndoBarShow({ key: 'k', raw: '', sender: '' })); await q.waitForTimeout(350); await swipe(dx); await q.waitForTimeout(600); ok(await gone(), 'نوار لغو با کشیدن افقی ' + (dx > 0 ? 'به راست' : 'به چپ') + ' رد می‌شود'); }
  await q.evaluate(() => hkUndoBarShow({ key: 'k', raw: '', sender: '' })); await q.waitForTimeout(350); await swipe(25); await q.waitForTimeout(500);
  ok(await q.evaluate(() => { const e = document.getElementById('hkUndoBar'); return !!e && e.classList.contains('on') && e.style.transform === ''; }), 'کشیدن کم: نوار برمی‌گردد و می‌ماند');
  ok(/touch-action: pan-y/.test(fs.readFileSync(path.join(root, 'src/css/10c-pages.css'), 'utf8')), 'کشیدن عمودی صفحه مزاحم نیست (pan-y)');
  await b.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
