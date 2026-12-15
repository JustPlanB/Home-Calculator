// نسخهٔ بازار — بانک‌های تازه، علامت +/− اول خط، پیامک اطلاعات حساس کارت. فرمت‌های پیامک «ساختگی برای تست» هستند، نه نمونهٔ واقعی بانک.
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const INDEX = 'file://' + (process.env.HK_INDEX ? path.resolve(process.env.HK_INDEX) : path.join(ROOT, 'index.html'));
const P = 'hesabKetabArchive_v5';
const BASE_LS = { 'hk_perm_disc_v1': '1', [P + '_tourDone']: '1', [P + '_bankSetupDone']: '1', [P + '_cardSwipeHintDone']: '1', [P + '_recCleanupAsked']: '1' };
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Tehran' });
  await ctx.addInitScript(o => { if (!sessionStorage.getItem('__seeded')) { for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__seeded', '1'); } }, BASE_LS);
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  await page.goto(INDEX); await page.waitForTimeout(1800);
  const R = await page.evaluate(() => {
    const o = {};
    o.banks = ['بانک صنعت و معدن', 'بانک توسعه صادرات', 'بانک توسعه تعاون', 'موسسه اعتباری نور'].map(n => ALL_IRAN_BANKS.indexOf(n) >= 0 && HK_BANK_TERMS.some(t => t.name === n) && BANK_SMS_ALIASES.some(a => a.name === n));
    o.plus = detectTxnTypeFromSms('+۲۰۰٬۰۰۰ ریال\nمانده: ۵۰۰٬۰۰۰');
    o.minus = detectTxnTypeFromSms('-1,500,000\nبانک نور مانده 3,000,000');
    o.cvv = isOtpOrAuthSms('CVV2: 123 تاریخ انقضا 0412 مبلغ 100,000');
    o.pin = isOtpOrAuthSms('پین کارت شما 1234 است');
    o.normal = isOtpOrAuthSms('برداشت 100,000 ریال از حساب 1234 مانده 900,000');
    o.noorName = hkBankFullInText ? hkBankFullInText('پیامک از موسسه اعتباری نور') : '';
    return o;
  });
  ok(R.banks.every(Boolean), 'چهار بانک تازه در فهرست، واژه‌نامه و نام‌های پیامک‌اند ' + JSON.stringify(R.banks));
  ok(R.plus === 'income' && R.minus === 'expense', '+/− اول خط نوع را مشخص می‌کند ' + R.plus + '/' + R.minus);
  ok(R.cvv && R.pin, 'پیامک CVV2/تاریخ انقضا/پین کارت حساس است');
  ok(!R.normal, 'پیامک تراکنش عادی حساس نیست');
  ok(R.noorName === 'موسسه اعتباری نور', 'نام «موسسه اعتباری نور» از متن شناخته می‌شود ' + R.noorName);
  ok(errs.length === 0, 'بدون خطای صفحه ' + errs.join('|'));
  console.log('\n' + passed + ' passed, ' + failed + ' failed'); await b.close(); process.exit(failed ? 1 : 0);
})();
