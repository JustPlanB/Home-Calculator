// ۱.۴.۵۷ — تم کریسمس (۲۴ تا ۲۷ دسامبر)، کلاس hk-typing هنگام تایپ، خلاصهٔ ثبت گروهی (باکس شماره‌دار، بی «برگرداندن»)، پنهان بودن کارت‌های قسط تا «پیدا کن»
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
    /* کریسمس */
    o.hasXmas = typeof hkXmasActive === 'function'; /* نسخهٔ بازار تم کریسمس ندارد */
    const D = Date, mk = (m, d) => class extends D { constructor(...a) { if (a.length) super(...a); else super(2026, m, d, 12); } };
    if (o.hasXmas) { window.Date = mk(11, 23); o.d23 = hkXmasActive(); window.Date = mk(11, 24); o.d24 = hkXmasActive(); window.Date = mk(11, 27); o.d27 = hkXmasActive(); window.Date = mk(11, 28); o.d28 = hkXmasActive(); window.Date = mk(0, 1); o.jan = hkXmasActive();
    window.Date = mk(11, 25); hkXmasSync(); await w(200);
    o.mount = !!document.getElementById('hkXmas'); o.tree = !!document.querySelector('#hkXmas .hkx-tree'); o.snow = document.querySelectorAll('#hkXmas .hkx-snow').length; o.sleigh = !!document.querySelector('#hkXmas .hkx-sleigh');
    o.noTouch = getComputedStyle(document.getElementById('hkXmas')).pointerEvents;
    window.Date = mk(5, 10); hkXmasSync(); o.gone = !document.getElementById('hkXmas'); window.Date = D; }
    /* تایپ */
    const inp = document.createElement('input'); inp.type = 'text'; document.body.appendChild(inp); inp.focus(); await w(100);
    o.typingOn = document.documentElement.classList.contains('hk-typing'); inp.blur(); await w(200); o.typingOff = !document.documentElement.classList.contains('hk-typing'); inp.remove();
    /* خلاصهٔ ثبت گروهی */
    const ov = document.createElement('div'); ov.id = 'smsBulkOv'; ov.className = 'hk-bulk-ov'; ov.innerHTML = '<div class="hk-bulk-box"></div>'; document.body.appendChild(ov);
    hkBulkSummary({ added: 5, skipped: 2, linked: 0, gaps: 1, created: [], report: [], dupSms: 0, notices: 0, unknownOpen: [], newAccs: [], notes: [], checks: [], snap: { archive: '{}', period: '{}', accs: '[]', map: '{}' } });
    o.n = [...ov.querySelectorAll('.hk-bulk-sline .hk-bulk-n')].map(x => x.textContent);
    const ub = ov.querySelector('.hk-bulk-undo'); o.undoBtn = !!ub && getComputedStyle(ub).display !== 'none'; o.box = !!ov.querySelector('.hk-bulk-sumbox'); ov.remove();
    /* کارت قسط: تا پایان راه‌اندازی اولیه نیست */
    const key = STORAGE_KEY + '_bankSetupDone'; const old = localStorage.getItem(key);
    const O = hkInstLoad(); const save = JSON.stringify(O);
    hkInstSave({ cards: { c1: { id: 'c1', to: '1234', log: [{ y: 1405, m: 1, d: 1 }] } } });
    localStorage.removeItem(key); o.instFresh = hkInstCards().length;
    localStorage.setItem(key, '1'); o.instDone = hkInstCards().length;
    hkInstSave(JSON.parse(save)); if (old != null) localStorage.setItem(key, old);
    return o;
  });
  if (R.hasXmas) {
  ok(!R.d23 && R.d24 && R.d27 && !R.d28 && !R.jan, 'کریسمس: فقط ۲۴ تا ۲۷ دسامبر ' + [R.d23, R.d24, R.d27, R.d28, R.jan]);
  ok(R.mount && R.tree && R.snow >= 20 && R.sleigh && R.noTouch === 'none', 'درخت، برف و بابانوئل با درشکه؛ لایهٔ بی‌لمس');
  ok(R.gone, 'بیرون از بازه چیزی ساخته نمی‌شود');
  }
  ok(R.typingOn && R.typingOff, 'هنگام تایپ کلاس hk-typing روی صفحه می‌آید و با رفتن نشانگر برمی‌گردد');
  ok(JSON.stringify(R.n) === '["۱.","۲.","۳."]' && R.box && !R.undoBtn, 'خلاصهٔ ثبت گروهی: باکس، شماره‌دار، بدون «برگرداندن این ثبت» ' + JSON.stringify(R.n));
  ok(R.instFresh === 0 && R.instDone === 1, 'کارت‌های قسط تا «پیدا کن» نشان داده نمی‌شوند (' + R.instFresh + '/' + R.instDone + ')');
  ok(errs.length === 0, 'بدون خطای صفحه ' + errs.join('|'));
  console.log('\n' + passed + ' passed, ' + failed + ' failed'); await b.close(); process.exit(failed ? 1 : 0);
})();
