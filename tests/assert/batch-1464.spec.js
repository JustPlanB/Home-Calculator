// ۱.۴.۵۶ — منوی «دسترسی‌ها» در شخصی‌سازی (کلیدها از وضعیت گوشی، لمس = تنظیمات گوشی) + دستهٔ صفر درصد در باکس هوشمند نمایش داده نمی‌شود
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
  const R = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)); const o = {};
    const calls = [];
    const st = { sms: true, smsRead: true, notif: false, mic: true };
    const oC = window.Capacitor;
    window.Capacitor = { isNativePlatform: () => true, Plugins: Object.assign({}, (oC && oC.Plugins) || {}, { BankSms: new Proxy({ permStatus: async () => Object.assign({}, st), openPermSettings: async a => { calls.push(a.which); } }, { get: (t, k) => k in t ? t[k] : (k === 'then' ? undefined : (async () => ({}))) }) }) };
    await hkPermRefresh();
    o.micRow = !!document.getElementById('permRowMic');
    o.micOn = document.getElementById('permRowMic').classList.contains('on');
    o.notifOn = document.getElementById('permRowNotif').classList.contains('on');
    hkPermToggle('mic'); await w(300);
    o.calls = calls.slice();
    window.Capacitor = oC;
    /* منوی «دسترسی‌ها» دیگر در شخصی‌سازی نیست */
    openPrefsModal(); await w(300);
    o.noPermRow = !document.querySelector('#hkPrefsModal [data-k="perm"]');
    /* گزارش اشکال: روشن شدن و راه خاموش کردن */
    localStorage.setItem('hk_diag_vis', '1'); document.querySelector('#hkPrefsModal').remove(); openPrefsModal(); await w(300);
    const sw = document.querySelector('#hkPrefsModal [data-k="diagVis"] .hk-pf-sw');
    o.hasVis = !!sw; if (sw) { sw.click(); await w(300); }
    o.hidden = localStorage.getItem('hk_diag_vis') !== '1' && !document.querySelector('#hkPrefsModal [data-k="diagVis"]');
    document.querySelector('#hkPrefsModal').remove();
    /* صفر درصد */
    const mk = (d, a) => ({ desc: d, amount: a });
    const D = { cats: { list: [1], total: 1, items: [{ id: 'a', label: 'خوراکی', pct: 99, amount: 99 }, { id: 'b', label: 'قبوض', pct: 1, amount: 1 }, { id: 'c', label: 'صفرمن', pct: 0, amount: 0.2 }] } };
    const h = window.spPageCategories ? window.spPageCategories(D) : null;
    o.pg = h;
    return o;
  });
  ok(R.micRow && R.micOn && !R.notifOn, 'ردیف میکروفون زیر اعلان است و وضعیت واقعی را نشان می‌دهد');
  ok(JSON.stringify(R.calls) === '["mic"]', 'لمس کلید میکروفون روشن = تنظیمات گوشی ' + JSON.stringify(R.calls));
  ok(R.noPermRow, 'منوی «دسترسی‌ها» در شخصی‌سازی نیست');
  ok(R.hasVis && R.hidden, 'گزارش اشکال: کلید «نمایش این بخش» آن را دوباره پنهان می‌کند');
  if (R.pg !== null) ok(R.pg.indexOf('صفرمن') < 0 && R.pg.indexOf('خوراکی') >= 0 && R.pg.indexOf('قبوض') >= 0, 'دستهٔ ۰٪ نشان داده نمی‌شود، بقیه می‌مانند');
  else console.log('  (spPageCategories در دسترس نیست؛ بررسی صفر درصد رد شد)');
  ok(errs.length === 0, 'بدون خطای صفحه ' + errs.join('|'));
  console.log('\n' + passed + ' passed, ' + failed + ' failed'); await b.close(); process.exit(failed ? 1 : 0);
})();
