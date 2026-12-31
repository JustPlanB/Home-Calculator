// ۱.۴.۸۵: اسپلش اندروید = فقط اسپلش سیستمی AndroidX (بی پردهٔ دوم)، شروع/بازگشت/Back/ویجت بر پایهٔ چرخهٔ عمر Activity؛
// نوار «لغو» با کشیدن افقی رد می‌شود؛ منوی روز همیشه زیر دکمه.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const INDEX = require('../lib/index-url');
const androidSource = require('../lib/android-src');
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } }
(async () => {
  const a = androidSource(), root = path.join(__dirname, '..', '..');
  const j = fs.readFileSync(path.join(root, 'android-src/MainActivity.java'), 'utf8');
  const wp = fs.readFileSync(path.join(root, 'android-src/HkWidgetProvider.java'), 'utf8');
  ok(/hkSplashExit\(final SplashScreenViewProvider p\)\{[\s\S]*?postVisualStateCallback\(\+\+hkVsId[\s\S]*?hkSplashRemove\(\);/.test(j), 'اسپلش سیستمی پس از اولین رسم تا فریم آمادهٔ WebView (postVisualStateCallback) می‌ماند، بعد remove() = کات بی‌محو');
  ok(/isFinishing\(\)\)\{ try\{ p\.remove\(\)/.test(j) && /onRenderProcessGone[\s\S]*?hkUiReady=true/.test(j) && /onPageLoaded\(WebView v\)\{[^}]*hkUiReady=true; \}/.test(j), 'مسیرهای بدون بن‌بست: پایان Activity، فروپاشی رندرر و پایان بارگذاری صفحه آزادسازی می‌کنند (بی تایمر)');
  ok(j.indexOf('super.onCreate(savedInstanceState)') < j.indexOf('sp.setKeepOnScreenCondition') && j.indexOf('super.onCreate(savedInstanceState)') < j.indexOf('sp.setOnExitAnimationListener') && !/hkSplashAnimate/.test(j), 'شرط نگه‌داشتن و listener خروج پس از super.onCreate (تم AppCompat) و هر کدام جدا نصب می‌شوند');
  ok(!/postDelayed|Handler|Thread\.sleep|SystemClock/.test(j), 'هیچ تأخیر/تایمر ثابتی در MainActivity نیست');
  ok(!/hkSplash/.test(wp), 'ویجت دیگر پرچم اسپلش به Activity نمی‌دهد؛ (CLEAR_TOP + singleTask: Activity زنده بی اسپلش، Activity تازه با اسپلش سیستمی)');
  ok(/windowSplashScreenAnimatedIcon">@drawable\/hk_splash_vec/.test(a) && /android:rotation="'\+al\[0\]/.test(a) && /KEYS\[0\]\)\+'"\/>/.test(a) && /windowSplashScreenBackground">#1B1B1B/.test(a) && !/animated-vector|animator/.test(a.slice(a.indexOf('hk_splash_vec.xml'))), 'اسپلش سیستمی = عکس ثابت فریم شروع (بی AVD)، پس‌زمینهٔ #1B1B1B؛ در انتظار راه‌اندازی به‌جای صفحهٔ تیره لوگو دیده می‌شود');
  ok(/p\.getView\(\)[\s\S]*?sv\.draw\([\s\S]*?hkSplashFit\(/.test(j) && j.indexOf('hkSplashFit(p,wv)') < j.indexOf('wv.postVisualStateCallback') && /hkFrames\(3/.test(j), 'کادر واقعی لوگوی اسپلش سیستمی (از تصویر خودش) پیش از برداشتن آن به صفحه داده می‌شود و پس از آمادهٔ فریم سه فریم رسم رویدادی صبر می‌کنیم');
  const sync = fs.readFileSync(path.join(root, 'src/js/15c-nice-step.js'), 'utf8');
  ok(/renderAll\(\);\s*_hkBoot = false;\s*try \{ if \(window\.hkAppReady\) window\.hkAppReady\(\); \}/.test(sync), 'appReady پس از پایان بوت و اولین renderAll فرستاده می‌شود');
  const th = fs.readFileSync(path.join(root, 'src/js/14-theme.js'), 'utf8');
  ok(/HkSys\.sysSplash && window\.HkSys\.sysSplash\(\)\) \{ doAppExit\(\); return; \}/.test(th), 'Back در اندروید: پایان Activity (exitApp) بی لوگو و پرده');
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { const P = 'qeroArchive_v5'; [P + '_tourDone', P + '_bankSetupDone', P + '_cardSwipeHintDone', P + '_recCleanupAsked'].forEach(k => localStorage.setItem(k, '1')); window.HK_SPLASH_TEST = true; window.HkSys = { sdk: () => 34, sysSplash: () => true, appReady: () => {} }; });
  const p = await ctx.newPage(); await p.goto(INDEX); await p.waitForTimeout(1800);
  const r = await p.evaluate(async () => {
    let min = 0, exit = 0; window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { minimizeApp: () => { min++; return Promise.resolve(); }, exitApp: () => { exit++; } } } };
    localStorage.removeItem('hk_lock_app_exit'); onBackGuard(); await new Promise(r => setTimeout(r, 400));
    return { min, exit, lock: localStorage.getItem('hk_lock_app_exit') === '1', cls: document.getElementById('hkSplash').className };
  });
  ok(r.exit === 1 && r.min === 0, 'Back: exitApp (finish) و نه پس‌زمینه؛ ');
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
