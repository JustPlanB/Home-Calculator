/* ۱.۴.۷۱: صورتحساب/اخطار اپراتور (بدون خط مانده) تراکنش بانکی نیست؛ پیامک واقعی بانک هم‌چنان تراکنش است */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const INDEX = process.env.HK_INDEX || path.resolve(__dirname, '../../index.html');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
(async () => {
  const bill = 'مشتري گرامي تلفن: 6633240283\nمبلغ صورتحساب بروز تا ۱۴۰۵/۱۰/۵ ، 5983000 ریال می باشد\nدر صورت عدم پرداخت خط شما سلب امتیاز و به مراجع قضایی ارجاع میگردد .\nتعداد دوره عدم پرداخت: 20 دوره\nش قبض: 479204066144\nش پرداخت: 598351062...';
  const real = 'برداشت:1,200,000-\nمانده:5,000,000\nبانک ملی';
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await p.goto('file://' + INDEX);
  await p.waitForTimeout(800);
  const R = await p.evaluate(([bill, real]) => ({ bill: isNonTransactionSms(bill), real: isNonTransactionSms(real) }), [bill, real]);
  ok(R.bill !== false, 'نرم‌افزار: صورتحساب تلفن تراکنش نیست (' + R.bill + ')');
  ok(R.real === false, 'نرم‌افزار: پیامک واقعی بانک هنوز تراکنش است');
  await b.close();
  const src = require('../lib/android-src.js')();
  ok(/!hasBal0 && \(t\.contains\("صورتحساب"\)/.test(src) && /مراجع قضایی/.test(src), 'کد بومی: اخطار/صورتحساب بدون مانده رد می‌شود');
  ok(/hk_tx_amt/.test(src) && /rv\.setTextColor\(R\.id\.hk_tx_amt,colA\)/.test(src), 'اعلان: مبلغ با رنگ نوع تراکنش در چیدمان اختصاصی');
  ok(/class HkWidgetPreview/.test(src) && /setWidgetPreview/.test(src) && /SDK_INT<35/.test(src) && /HkWidgetPreview\.push\(ctx\)/.test(src), 'پیش‌نمایش زندهٔ ویجت‌ها (اندروید ۱۵+) با داده‌های واقعی؛ پایین‌تر همان عکس');
  ok(/static RemoteViews build\(Context ctx, AppWidgetManager mgr, int id\)/.test(src), 'ساخت ویجت جدا از نشاندن آن');
  ok(/HkWidgetPreview\.java'\),hkWidgetPreview\)/.test(src), 'کلاس پیش‌نمایش در پروژهٔ اندروید نوشته می‌شود');
  ok(/static void addAmountView\(/.test(src) && /if\(!personal\) addAmountView\(c,b,text\)/.test(src) && /hk_tx_chips/.test(src), 'اعلان تراکنش بی‌دکمهٔ دسته هم مبلغ رنگی دارد');
  console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
