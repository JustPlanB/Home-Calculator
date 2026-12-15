// نسخهٔ بازار — دسترسی‌ها: پنجرهٔ توضیح اولین ورود؛ تا موافقت نشود هیچ درخواستی نیست؛ بعد از آن پیامک (دریافت و خواندن با هم) و اعلان؛ بار دوم پنجره نمی‌آید؛ بروزرسانی داخلی بسته است
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const INDEX = 'file://' + (process.env.HK_INDEX ? path.resolve(process.env.HK_INDEX) : path.join(ROOT, 'index.html'));
const P = 'hesabKetabArchive_v5';
const BASE_LS = { [P + '_tourDone']: '1', [P + '_bankSetupDone']: '1', [P + '_cardSwipeHintDone']: '1', [P + '_recCleanupAsked']: '1' };
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Tehran' });
  await ctx.addInitScript(o => { if (!sessionStorage.getItem('__seeded')) { for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__seeded', '1'); } }, BASE_LS);
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(INDEX); await page.waitForTimeout(1800);
  const R = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)); const o = {}, calls = [];
    const oC = window.Capacitor;
    const mk = () => ({ requestPermission: async () => { calls.push('sms'); return {}; }, requestNotif: async () => { calls.push('notif'); return {}; } });
    window.Capacitor = { isNativePlatform: () => true, Plugins: Object.assign({}, (oC && oC.Plugins) || {}, { BankSms: mk() }) };
    try { localStorage.removeItem(HK_PERM_DISC_KEY); localStorage.removeItem(STORAGE_KEY + '_bankSetupDone'); } catch (e) {}
    const p1 = hkStoreFirstRunPerms(); await w(200);
    o.dlg = !!document.getElementById('hkPermDisc'); o.before = calls.slice();
    document.querySelector('#hkPermDisc [data-k="disc-ok"]').click(); await p1;
    o.after = calls.slice(); o.gone = !document.getElementById('hkPermDisc');
    calls.length = 0; await hkStoreFirstRunPerms(); o.again = calls.slice(); o.dlg2 = !!document.getElementById('hkPermDisc');
    try { localStorage.removeItem(HK_PERM_DISC_KEY); localStorage.removeItem(STORAGE_KEY + '_bankSetupDone'); } catch (e) {}
    const p3 = hkStoreFirstRunPerms(); await w(100); document.querySelector('#hkPermDisc [data-k="disc-no"]').click(); await p3;
    o.no = calls.slice();
    o.store = HK_STORE === true; o.upd = typeof checkAppUpdate === 'function';
    window.Capacitor = oC; return o;
  });
  ok(R.dlg && R.before.length === 0, 'پنجرهٔ توضیح می‌آید و تا موافقت نشده هیچ درخواستی نیست');
  ok(JSON.stringify(R.after) === '["sms"]' && R.gone, 'با «ادامه»: یک درخواست یکجا (پیامک و اعلان در همان درخواست)');
  ok(R.again.length === 0 && !R.dlg2, 'بار دوم پنجره و درخواست نیست');
  ok(R.no.length === 0, '«فعلاً نه»: هیچ درخواستی نیست');
  ok(R.store && R.upd, 'نسخهٔ بازار: بروزرسانی داخلی بسته (فقط باز کردن صفحهٔ بازار)');
  ok(errs.length === 0, 'بدون خطای صفحه ' + errs.join('|'));
  console.log('\n' + passed + ' passed, ' + failed + ' failed'); await b.close(); process.exit(failed ? 1 : 0);
})();
