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
      requestPermission: async () => { window.__calls.push('req'); await new Promise(r => setTimeout(r, 2500)); window.__calls.push('reqDone'); return { granted: true }; },
      permStatus: async () => ({ sms: false, notif: false, smsRead: false, mic: true }),
      getAllPending: async () => ({ items: [] }), getPendingSms: async () => ({ has: false }), cancelHandledNotifications: async () => ({}),
      readInbox: async () => { window.__calls.push('inbox'); return { items: [] }; }
    } } };
  });
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(INDEX);
  await page.waitForTimeout(7500);
  const R = await page.evaluate(() => ({ dlg: !!document.getElementById('hkPermDisc'), tour: !!document.querySelector('.tour-skip'), setup: !!document.getElementById('hkSetupOv'), calls: window.__calls.slice() }));
  ok(R.dlg && !R.tour && !R.setup && R.calls.length === 0, 'همان لحظهٔ باز شدن جعبهٔ مجوزها می‌آید و تا زدن «ادامه بده» هیچ درخواستی نیست');
  const BT = await page.evaluate(() => Array.from(document.querySelectorAll('#hkPermDisc button')).map(b => b.textContent.trim()));
  ok(BT.length === 1 && BT[0] === 'ادامه بده', 'جعبه فقط یک دکمه دارد: «ادامه بده»');
  const BW = await page.evaluate(() => Array.from(document.querySelectorAll('#hkPermDisc b')).map(b => b.textContent + ':' + getComputedStyle(b).fontWeight));
  ok(BW.length === 2 && BW.every(x => parseInt(x.split(':').pop()) >= 700), 'کلمه‌های «پیامک» و «اعلان» در جعبهٔ مجوزها بولد است');
  await page.click('[data-k="disc-ok"]'); await page.waitForTimeout(1500);
  const RM = await page.evaluate(() => ({ tour: !!document.querySelector('.tour-skip'), setup: !!document.getElementById('hkSetupOv'), calls: window.__calls.slice() }));
  ok(RM.calls.join() === 'req' && !RM.tour && !RM.setup, 'تا پایان مجوزها نه راهنما شروع می‌شود و نه صفحهٔ پیدا کردن حساب‌ها');
  await page.waitForTimeout(3600);
  const R2 = await page.evaluate(() => ({ calls: window.__calls.slice(), setup: !!document.getElementById('hkSetupOv'), tour: !!document.querySelector('.tour-skip') }));
  ok(R2.calls.join() === 'req,reqDone' && R2.setup && !R2.tour, 'بعد از مجوزها مستقیم «حساب‌هایت را پیدا کنیم» باز می‌شود، نه راهنما');
  const NT = await page.evaluate(() => (document.querySelector('#hkSetupOv .hk-bulk-hint') || {}).textContent || '');
  const PT = await page.evaluate(() => { const h = document.querySelector('#hkSetupOv .hk-setup-txt'); const bs = h ? Array.from(h.querySelectorAll('b')).map(b => b.textContent) : []; const fs = h ? Array.from(h.querySelectorAll('.hk-setup-p')).map(p => getComputedStyle(p).fontSize) : []; return { bs, arr: h ? h.querySelectorAll('svg').length : 0, fs }; });
  ok(PT.bs.join('|') === 'منو|حساب‌ها و پیامک|ثبت تکی و گروهی پیامک‌ها|ثبت گروهی' && PT.arr === 3, 'مسیر دقیق: منو، حساب‌ها و پیامک، ثبت تکی و گروهی پیامک‌ها، ثبت گروهی با سه فلش کوچک');
  ok(PT.fs.length === 2 && PT.fs[0] === PT.fs[1] && parseFloat(PT.fs[0]) >= 14, 'همهٔ نوشته‌های صفحه یک‌اندازه و ۱۴ پیکسل یا بزرگتر است');
  await page.waitForTimeout(3000);
  const RS = await page.evaluate(() => !!document.querySelector('.tour-skip'));
  ok(!RS, 'تا کاربر حساب‌ها را تعیین نکرده راهنما شروع نمی‌شود');
  await page.click('#hkSetupOv .hk-bulk-close'); await page.waitForTimeout(500);
  let skip = null;
  for (let i = 0; i < 60 && !skip; i++) { await page.waitForTimeout(500); skip = await page.$('.tour-skip'); }
  ok(!!skip, 'بعد از تعیین حساب‌ها و رسیدن به صفحهٔ اصلی راهنما نشان داده می‌شود');
  if (skip) await skip.click();
  await page.waitForTimeout(1500);
  const R3 = await page.evaluate(() => ({ dlg: !!document.getElementById('hkPermDisc'), setup: !!document.getElementById('hkSetupOv'), calls: window.__calls.length }));
  ok(!R3.dlg && !R3.setup && R3.calls === 2, 'بعد از راهنما نه جعبه، نه درخواست و نه صفحهٔ پیدا کردن حساب‌ها دوباره می‌آید');
  ok(errs.length === 0, 'بدون خطای صفحه ' + errs.join('|'));
  console.log('\n' + passed + ' passed, ' + failed + ' failed'); await b.close(); process.exit(failed ? 1 : 0);
})();
