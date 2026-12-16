// نسخهٔ بازار — نصب تازه: مجوزها پیش از راهنما، همان لحظهٔ باز شدن (پیش‌تر راهنما مستقیم صفحهٔ «حساب‌هایت را پیدا کنیم» را باز می‌کرد و مجوز هرگز خواسته نمی‌شد)
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const INDEX = 'file://' + (process.env.HK_INDEX ? path.resolve(process.env.HK_INDEX) : path.join(ROOT, 'index.html'));
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Tehran' });
  await ctx.addInitScript(() => {
    window.__calls = [];
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { BankSms: {
      requestPermission: async () => { window.__calls.push('req'); return { granted: true }; },
      permStatus: async () => ({ sms: false, notif: false, smsRead: false, mic: true }),
      getAllPending: async () => ({ items: [] }), getPendingSms: async () => ({ has: false }), cancelHandledNotifications: async () => ({}),
      readInbox: async () => { window.__calls.push('inbox'); return { items: [] }; }
    } } };
  });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(INDEX);
  await page.waitForTimeout(7500);
  const R = await page.evaluate(() => ({ dlg: !!document.getElementById('hkPermDisc'), tour: !!document.querySelector('.tour-skip'), setup: !!document.getElementById('hkSetupOv'), calls: window.__calls.slice() }));
  ok(R.dlg && !R.tour && !R.setup && R.calls.length === 0, 'همان لحظهٔ باز شدن، پیش از راهنما، پنجرهٔ توضیح می‌آید و هنوز هیچ درخواستی نیست');
  const BT = await page.evaluate(() => Array.from(document.querySelectorAll('#hkPermDisc button')).map(b => b.textContent.trim()));
  ok(BT.length === 1 && BT[0] === 'ادامه بده', 'جعبه فقط یک دکمه دارد: «ادامه بده»');
  await page.click('[data-k="disc-ok"]'); await page.waitForTimeout(1500);
  const R2 = await page.evaluate(() => ({ dlg: !!document.getElementById('hkPermDisc'), calls: window.__calls.slice() }));
  ok(R2.calls.length === 1 && !R2.dlg, 'با «ادامه» مجوزها (پیامک و اعلان) در یک درخواست خواسته می‌شود');
  let skip = null;
  for (let i = 0; i < 60 && !skip; i++) { await page.waitForTimeout(500); skip = await page.$('.tour-skip'); }
  ok(!!skip, 'بعد از مجوزها راهنمای اولین ورود شروع می‌شود');
  if (skip) await skip.click();
  await page.waitForTimeout(1500);
  const R3 = await page.evaluate(() => ({ dlg: !!document.getElementById('hkPermDisc'), setup: !!document.getElementById('hkSetupOv'), calls: window.__calls.length }));
  ok(!R3.dlg && R3.setup && R3.calls === 1, 'بعد از راهنما پنجره و درخواست دوباره نیست و صفحهٔ پیدا کردن حساب‌ها باز می‌شود');
  ok(errs.length === 0, 'بدون خطای صفحه ' + errs.join('|'));
  console.log('\n' + passed + ' passed, ' + failed + ' failed'); await b.close(); process.exit(failed ? 1 : 0);
})();
