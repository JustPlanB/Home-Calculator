/* ۱.۴.۶۸: بازیابی پشتیبان کامل در نصب تازه: ردیف‌های ماه جاری نباید با ماه جاریِ خالی جایگزین شوند (وقتی آرشیو درآمد ثابت هم در فایل هست) */
const { chromium } = require('playwright'); const path = require('path');
const INDEX = process.env.HK_INDEX || path.resolve(__dirname, '../../index.html');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await c.newPage(); await p.goto('file://' + INDEX);
  await p.waitForTimeout(800);
  const R = await p.evaluate(() => {
    const key = periodKey(currentYear, currentMonth);
    const mk = (id, desc, amount) => ({ id, day: '3', desc, amount, status: 'paid', account: '', createdBy: '', createdByName: '', createdAt: 1, updatedAt: 1, deletedAt: null });
    const pd = emptyPeriodData();
    pd.expense = { sections: [{ id: 's1', title: 'سپهر', color: '#ff2d55', collapsed: false, rows: [mk('r_a1', 'خرید ۱', 1000), mk('r_a2', 'خرید ۲', 2000), mk('r_a3', 'خرید ۳', 3000)] }], nextId: 2 };
    pd.income = { sections: [{ id: 's1', title: 'سپهر', color: '#39ff14', collapsed: false, rows: [mk('r_b1', 'حقوق', 50000)] }], nextId: 2 };
    const arch = {}; arch[key] = pd;
    const data = { version: 1, app: 'qero', exportedAt: new Date().toISOString(), currentYear: currentYear, currentMonth: currentMonth, archive: arch, selectedUserCards: ['سپهر'], personCardOrder: ['سپهر'], recurringArchive: [{ key: key, secTitle: 'سپهر', row: Object.assign(mk('r_rec1', 'اجاره', 9000), { fromRecurringId: 'rc1' }) }], backupScope: { v: 1, complete: true, allMonths: true, allCards: true, months: [key], cards: null, parts: ['archive'] } };
    const res = applyBackupData(data, 'replace');
    const out = archive[key];
    const cnt = t => out[t].sections.reduce((n, s) => n + s.rows.filter(r => r.desc).length, 0);
    return { res: res !== false, exp: cnt('expense'), inc: cnt('income'), inMem: periodData.expense.sections.reduce((n, s) => n + s.rows.filter(r => r.desc).length, 0) };
  });
  ok(R.res, 'بازیابی انجام شد');
  ok(R.exp === 3, 'ردیف‌های مخارج ماه جاری سر جایشان ماندند (' + R.exp + ')');
  ok(R.inc === 2, 'درآمد ماه جاری + واریز آرشیو درآمد ثابت (' + R.inc + ')');
  ok(R.inMem === 3, 'دادهٔ در حافظه هم همان است');
  const pa = require('fs').readFileSync(path.resolve(__dirname, '../../scripts/patch-android.js'), 'utf8');
  ok(/windowSplashScreenAnimatedIcon/.test(pa) && /windowSplashScreenBackground">#1B1B1B/.test(pa), 'اسپلش سیستمی اندروید: پس‌زمینهٔ #1B1B1B و آیکون شفاف (لوگوی نرم‌افزار پیش از اسپلش دیده نمی‌شود)');
  const T = await p.evaluate(() => { const d = { todos: { 'سپهر': { '1405-8': [{ id: 'a1', items: [{ t: 'x', done: false }] }, { id: 'a2', ink: [{ c: 't', w: 3, p: [[1, 2], [3, 4]] }], at: 1 }, { id: 'a3' }] } } }; const rep = sanitizeBackupData(d, 'replace'); return { n: d.todos['سپهر']['1405-8'].length, bad: rep.invalidRecords }; });
  ok(T.n === 2 && T.bad === 1, 'یادداشت دست‌نویس هنگام بازیابی «ناسازگار» شمرده نمی‌شود، فقط فهرست بی‌محتوا (' + T.n + '،' + T.bad + ')');
  const hd = require('fs').readFileSync(path.resolve(__dirname, '../../src/html/01-head.html'), 'utf8'), cs = require('fs').readFileSync(path.resolve(__dirname, '../../src/css/10c-pages.css'), 'utf8');
  ok(/<style id="hkSpCss">[\s\S]*#hkSplash \{[\s\S]*<\/style>/.test(hd) && !/#hkSplash/.test(cs), 'قاعده‌های اسپلش در style کوچک ابتدای head هستند (نه آخر CSS بزرگ)');
  const bd = require('fs').readFileSync(path.resolve(__dirname, '../../src/html/02-body.html'), 'utf8');
  const bd0 = bd.slice(0, bd.indexOf('اندروید: رابط اصلی ساخته شد')); /* بخش اندروید فقط پرچم «ساخته شد» می‌فرستد و چیزی را نگه نمی‌دارد */
  ok(/if \(auto\) hide\(\);\s*else if \(isSys\(\)\) \{[\s\S]*?\} else play\(false\);/.test(bd0) && !/readyState/.test(bd0) && !/hkSplashGo\(\);[^}]*appReady/.test(bd0), 'اسپلش وب بی‌تأخیر: بدون انتظار برای پایان بارگذاری یا فریم‌های سالم؛ اندروید اسپلش سیستمی دارد');
  await b.close();
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
