/* ۱.۴.۶۴: اسپلش Qero، نام و نقطه‌های سه‌بعدی */
const { chromium } = require('playwright'); const path = require('path');
const INDEX = process.env.HK_INDEX || path.resolve(__dirname, '../../index.html');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { window.HK_SPLASH_TEST = true; });
  const p = await c.newPage(); await p.goto('file://' + INDEX);
  await p.waitForTimeout(500);
  let R = await p.evaluate(() => { const e = document.getElementById('hkSplash'); const cs = e && getComputedStyle(e); return { has: !!e, bg: cs && cs.backgroundColor, z: cs && +cs.zIndex, pos: cs && cs.position, title: document.title, stroke: e && getComputedStyle(e.querySelector('#hkSpPl')).fill }; });
  ok(R.has && R.pos === 'fixed' && R.bg === 'rgb(27, 27, 27)', 'اسپلش طوسی تیره و تمام‌صفحه هنگام باز شدن');
  ok(R.z > 100000, 'اسپلش بالاتر از همه (حتی قفل)');
  ok(/204, 255, 0|ccff00/i.test(R.stroke), 'رنگ لوگو #CCFF00');
  ok(R.title === 'Qero', 'نام نرم‌افزار Qero');
  await p.waitForTimeout(2400);
  R = await p.evaluate(() => ({ has: (function () { var e = document.getElementById('hkSplash'); return !!e && getComputedStyle(e).display !== 'none'; })(), lock: !!document.getElementById('appLockOverlay') }));
  ok(!R.has, 'اسپلش پس از پایان پنهان می‌شود');
  ok(R.lock, 'صفحهٔ قفل سر جایش است');
  const D = await p.evaluate(() => { const h = window.hkLoadingHtml('x'); const d = document.createElement('div'); d.innerHTML = h; document.body.appendChild(d); const i = d.querySelectorAll('.hk-loading-dots i'); const r = { n: i.length, an: getComputedStyle(i[0]).animationName, d2: getComputedStyle(i[1]).animationDelay, col: getComputedStyle(i[0]).backgroundColor }; d.remove(); return r; });
  ok(D.n === 3 && D.an === 'hkLoadOrbA' && /^0s$/.test(D.d2), 'سه نقطهٔ سه‌بعدی (مسیر جدا برای هر نقطه، از فیلم مرجع)');
  ok(D.col === 'rgb(8, 181, 245)', 'نقطه‌ها آبی نرم‌افزار');
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); const q = await c2.newPage(); await q.goto('file://' + INDEX); await q.waitForTimeout(300);
  ok(await q.evaluate(() => { var e = document.getElementById('hkSplash'); return !e || getComputedStyle(e).display === 'none'; }), 'در تست خودکار اسپلش مانع نمی‌شود');
  /* ۱.۴.۸۰: PREPARE ← READY ← GO با HkSys ساختگی (بخش بومی) و بی‌آن */
  const mkSys = async (opts) => {
    const cx = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 } }, opts || {}));
    await cx.addInitScript(() => { window.HK_SPLASH_TEST = true; window.__sys = []; window.HkSys = { sdk: () => 34, arm: a => __sys.push(['arm', a]), splashReady: t => __sys.push(['ready', t]), splashStarted: t => __sys.push(['started', t]), splashDone: t => __sys.push(['done', t]) };
      window.__obs = function () { var e = document.getElementById('hkSplash'); window.__tm = {}; new MutationObserver(function () { if (e.className === 'hk-sp-out' && !__tm.out) __tm.out = performance.now(); }).observe(e, { attributes: true }); }; });
    const pg = await cx.newPage(); await pg.goto('file://' + INDEX); await pg.waitForTimeout(1700); return pg;
  };
  const cnt = (pg, k, t) => pg.evaluate(([k, t]) => __sys.filter(x => x[0] === k && x[1] === t).length, [k, t]);
  {
    const q2 = await mkSys();
    ok(await q2.evaluate(() => __sys.length === 0 && hkSplashState() === 'idle'), 'شروع سرد بی token: بخش بومی صدا زده نمی‌شود و اسپلش بسته می‌شود');
    await q2.evaluate(() => { __obs(); window.__t = {}; hkSplashPlay(7); });
    await q2.waitForTimeout(350);
    const d0 = await q2.evaluate(() => document.getElementById('hkSpKey').getAttribute('d'));
    await q2.waitForTimeout(250);
    ok(await q2.evaluate(() => hkSplashState() === 'ready') && await cnt(q2, 'ready', 7) === 1, 'PREPARE: بعد از دو rAF فقط یک ready (token ۷) و منتظر Go');
    ok(await q2.evaluate(d => document.getElementById('hkSpKey').getAttribute('d') === d, d0), 'تا Go انیمیشن حرکت نمی‌کند');
    await q2.evaluate(() => { __t.go = performance.now(); hkSplashGo(7); hkSplashGo(7); hkSplashPlay(7); hkSplashPlay(8); });
    await q2.waitForTimeout(1500);
    const T = await q2.evaluate(() => ({ out: __tm.out - __t.go, st: hkSplashState(), hid: getComputedStyle(document.getElementById('hkSplash')).display === 'none' }));
    ok(T.out > 140 && T.out < 260, 'انیمیشن کوتاه (بازگشت/ویجت، توکن بومی): ۱۵۰ms از Go (' + Math.round(T.out) + ')');
    await q2.evaluate(() => { __tm = {}; __t.go = performance.now(); hkSplashPlay(0); }); await q2.waitForTimeout(1200);
    const C0 = await q2.evaluate(() => ({ out: __tm.out - __t.go, st: hkSplashState() }));
    ok(C0.out > 440 && C0.out < 620 && C0.st === 'idle', 'شروع سرد (بدون توکن): انیمیشن ≈۴۵۰ms (' + Math.round(C0.out) + ')');
    ok(T.st === 'idle' && T.hid, 'پایان: بسته و idle');
    ok(await cnt(q2, 'started', 7) === 1 && await cnt(q2, 'done', 7) === 1 && await cnt(q2, 'ready', 8) === 0, 'Go و لمس تکراری: یک شروع و یک splashDone؛ token دیگر در حال اجرا نادیده');
    await q2.evaluate(() => { hkSplashPlay(9); });
    await q2.waitForTimeout(1000);
    ok(await cnt(q2, 'started', 9) === 1 && await q2.evaluate(() => hkSplashState() !== 'ready'), 'Fallback: بدون Go بعد از ۶۰۰ms خود جاوااسکریپت شروع می‌کند و splashStarted می‌فرستد');
    await q2.waitForTimeout(900);
    await q2.evaluate(() => hkSplashGo(9));
    ok(await cnt(q2, 'done', 9) === 1 && await q2.evaluate(() => hkSplashState() === 'idle'), 'Go دیررس پس از Fallback اجرای تازه نمی‌سازد؛ splashDone یک‌بار');
    await q2.evaluate(() => { hkSplashPlay(10); }); await q2.waitForTimeout(250); await q2.evaluate(() => hkSplashGo(10)); await q2.waitForTimeout(200);
    await q2.evaluate(() => hkSplashAbort(10));
    ok(await cnt(q2, 'done', 10) === 1 && await q2.evaluate(() => hkSplashState() === 'idle'), 'Abort: splashDone یک‌بار و بسته');
    await q2.evaluate(() => { hkSplashPlay(11); }); await q2.waitForTimeout(450);
    ok(await q2.evaluate(() => hkSplashState() === 'ready' && document.getElementById('hkSplash').className === ''), 'پس از Abort اجرای تازه با تایمر قدیمی بسته نمی‌شود');
    await q2.evaluate(() => hkSplashGo(11)); await q2.waitForTimeout(1500);
    ok(await cnt(q2, 'done', 11) === 1 && await cnt(q2, 'done', 10) === 1, 'token قدیمی روی اجرای بعدی اثر ندارد');
    await q2.evaluate(() => { hkSplashArm(); document.dispatchEvent(new Event('visibilitychange')); });
    await q2.waitForTimeout(500);
    ok(await q2.evaluate(() => hkSplashState() === 'idle' && __sys.filter(x => x[0] === 'arm').length === 1), 'با بخش بومی: visibilitychange اسپلش پخش نمی‌کند (بخش بومی هدایت می‌کند)');
    /* بی‌پرش (۱.۴.۸۲): با دکمهٔ بازگشت اول پرده کشیده می‌شود، بعد minimizeApp؛ برگشتن همان فریم را بی‌وقفه ادامه می‌دهد */
    await q2.evaluate(() => { window.__cb = 0; hkSplashArm(() => { window.__cb++; window.__cbCls = document.getElementById('hkSplash').className; }); });
    await q2.waitForTimeout(300);
    ok(await q2.evaluate(() => window.__cb === 1 && window.__cbCls === '' && hkSplashState() === 'idle'), 'بازگشت: پیش از minimizeApp پردهٔ اسپلش دیده می‌شود (عکس لحظهٔ خروج) و فقط یک‌بار صدا زده می‌شود');
    await q2.evaluate(() => { __t.go = 0; hkSplashPlay(31); }); await q2.waitForTimeout(120);
    ok(await q2.evaluate(() => document.getElementById('hkSplash').className === '' && hkSplashState() === 'ready'), 'برگشتن: همان پرده می‌ماند و بسته/باز نمی‌شود (بی‌پرش)');
    await q2.evaluate(() => hkSplashGo(31)); await q2.waitForTimeout(700);
    ok(await q2.evaluate(() => hkSplashState() === 'idle'), 'پس از Go انیمیشن کوتاه تمام می‌شود');
    await q2.evaluate(() => { hkSplashArm(() => {}); }); await q2.waitForTimeout(1000);
    ok(await q2.evaluate(() => document.getElementById('hkSplash').className === 'hk-sp-off'), 'اگر کوچک‌شدن انجام نشود، پرده پس از ۸۰۰ms برداشته می‌شود');
    await q2.context().close();
  }
  {
    const q3 = await mkSys({ reducedMotion: 'reduce' });
    await q3.evaluate(() => { __obs(); __t = { go: 0 }; hkSplashPlay(21); }); await q3.waitForTimeout(350);
    await q3.evaluate(() => { __t.go = performance.now(); hkSplashGo(21); }); await q3.waitForTimeout(900);
    const R3 = await q3.evaluate(() => ({ out: __tm.out - __t.go, st: hkSplashState() }));
    ok(R3.out > 280 && R3.out < 420 && R3.st === 'idle', 'Reduce Motion: ۳۰۰ms نگه‌داری (' + Math.round(R3.out) + ') سپس محو');
    ok(await cnt(q3, 'started', 21) === 1 && await cnt(q3, 'done', 21) === 1, 'Reduce Motion: splashStarted و splashDone هرکدام یک‌بار');
    await q3.context().close();
  }
  {
    const cw = await b.newContext({ viewport: { width: 390, height: 844 } }); await cw.addInitScript(() => { window.HK_SPLASH_TEST = true; window.__n = 0; });
    const pw = await cw.newPage(); await pw.goto('file://' + INDEX); await pw.waitForTimeout(1700);
    await pw.evaluate(() => { hkSplashArm(); document.dispatchEvent(new Event('visibilitychange')); document.dispatchEvent(new Event('visibilitychange')); hkSplashPlay(); });
    await pw.waitForTimeout(120);
    ok(await pw.evaluate(() => hkSplashState() !== 'idle'), 'وب/iOS بی HkSys: بازگشت اسپلش را پخش می‌کند');
    await pw.waitForTimeout(1300);
    ok(await pw.evaluate(() => hkSplashState() === 'idle'), 'وب/iOS: بازگشت و لمس تکراری فقط یک اجرا و پایان');
    await cw.close();
  }
  await b.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
