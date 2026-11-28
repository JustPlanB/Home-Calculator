// ۱.۴.۵۰ — دستیار: شش باگ گزارش‌شده در تست واقعی، روی مسیر کامل (پرسش ← تحلیل ← تطبیق ← محاسبه ← پاسخ، و کلیک روی نتیجه در رابط)
// ۱) انتقال اشتباه موضوع قبلی  ۲) نام تراکنش در برابر کل دسته (بنزین/حمل‌ونقل)  ۳) باز شدن ردیف اشتباه با کلیک
// ۴) حساب ملت با نام بانک و چهار رقم آخر  ۵) محاوره و غلط تایپی  ۶) سؤال عمومی (آب‌وهوا) پاسخ مالی نمی‌گیرد
const W = require('../lib/assistant-world.js');
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
(async () => {
  const w = await W.open(), { fmt, ref, ym, info } = Object.assign({ info: w.info }, W);
  /* حساب ملت با چهار رقم (مثل نام واقعی حساب در نرم‌افزار) */
  await w.page.evaluate(() => {
    const all = Object.values(archive).concat([periodData]);
    all.forEach(pd => ['expense', 'income'].forEach(t => pd[t].sections.forEach(s => s.rows.forEach(r => { if (r.account === 'ملت') r.account = 'ملت ۶۱۶۳'; }))));
    selectedBankAccounts.length = 0; selectedBankAccounts.push({ id: 'b1', bank: 'ملت', label: 'ملت ۶۱۶۳' });
  });
  const one = async (q) => (await w.ask([q]))[0], last = async (qs) => { const r = await w.ask(qs); return r[r.length - 1]; };
  const melli = (f) => ref(w.info, Object.assign({ pred: (r) => r.account === 'ملت' }, f)).sum;
  const cur = [ym(w.info, 0)];

  console.log('• ۲) نام تراکنش در برابر کل دسته');
  let r = await one('بنزین این ماه چقدر شد؟');
  ok(r.text.indexOf(fmt(100000)) >= 0 && /فقط «بنزین»/.test(r.text) && r.text.indexOf(fmt(230000)) > r.text.indexOf(fmt(100000)), '«بنزین»: فقط ردیف‌های بنزین (۱۰۰ هزار)؛ کل حمل‌ونقل (۲۳۰ هزار) فقط کنارش: ' + r.text.slice(0, 90));
  r = await one('حمل و نقل این ماه چقدر؟');
  ok(r.text.indexOf(fmt(230000)) >= 0 && /حمل‌ونقل/.test(r.text), 'نام خود دسته («حمل و نقل») همان کل دسته است');
  r = await one('خرج آرایشگاه چقدره؟');
  ok(!r.tool && /آرایشگاه/.test(r.text) && /دستهٔ/.test(r.text), 'کالایی که هیچ ردیفی به آن نام نیست: جمع بی‌صدای کل دسته نه، پرسش با پیشنهاد کل دسته');
  r = await one('حقوق چقدر گرفتم؟');
  ok(/فقط «حقوق»/.test(r.text) && r.text.indexOf(fmt(ref(w.info, { tab: 'income', pred: (x) => x.desc === 'حقوق' }).sum)) >= 0, '«حقوق»: ردیف‌های حقوق، نه کل درآمد');

  console.log('• ۴) حساب ملت');
  r = await one('خرج ملت این ماه');
  ok(r.tool === 'transactions.aggregate' && r.args && /ملت/.test(r.args.account || '') && r.text.indexOf(fmt(melli({ tab: 'expense', ym: cur }))) >= 0, '«خرج ملت این ماه» با نام بانک تنها: ' + r.text.slice(0, 70));
  r = await one('حساب ۶۱۶۳ این ماه چقدر خرج داشته؟');
  ok(r.args && /ملت/.test(r.args.account || '') && r.text.indexOf(fmt(melli({ tab: 'expense', ym: cur }))) >= 0, '«حساب ۶۱۶۳» با چهار رقم آخر');
  r = await one('کارت 6163 این ماه');
  ok(r.args && /ملت/.test(r.args.account || ''), '«کارت 6163» با رقم لاتین');
  r = await one('موجودی ملت چنده؟');
  ok(r.tool === 'insights.balance' && /ملت/.test(r.text) && !/نمی‌توانم/.test(r.text), 'موجودی همان حساب (نه ردّ پرسش): ' + r.text.slice(0, 60));

  console.log('• ۶) سؤال عمومی');
  for (const q of ['هوا امروز چطوره؟', 'فردا بارون میاد؟', 'نتیجه بازی پرسپولیس چی شد؟']) {
    r = await one(q);
    ok(!r.tool && !/[۰-۹][۰-۹,]* تومن|[۰-۹][۰-۹,]* تومان|خرج کردی/.test(r.text) && /(خرج|درآمد|حساب)/.test(r.text), '«' + q + '»: بی ابزار مالی، توضیح محدودهٔ کار');
  }
  r = await last(['بنزین این ماه چقدر شد؟', 'هوا چطوره؟']);
  ok(!r.tool, 'سؤال عمومی وسط گفتگو هم پاسخ مالی نمی‌گیرد');
  r = await one('یه ردیف هزینه برای امروز بنویس');
  ok(!r.tool && /ثبت|بخونم/.test(r.text), 'دستور ثبت ردیف: دستیار فقط خواندنی است (بی‌اجرای جست‌وجو)');

  console.log('• ۱) زمینهٔ گفتگو');
  r = await last(['حقوق چقدر گرفتم؟', 'رستوران این ماه']);
  ok(r.args && r.args.tab !== 'income' && r.text.indexOf(fmt(300000)) >= 0, 'موضوع تازه (رستوران) نوع «درآمد» پرسش قبلی را نمی‌گیرد');
  r = await last(['بنزین ماه قبل', 'درآمدم چقدره؟']);
  ok(r.args && r.args.tab === 'income' && r.args.month == null, 'پرسش کامل و مستقل («درآمدم چقدره؟») ماهِ پرسش قبلی را به ارث نمی‌برد');
  r = await last(['این ماه چقدر خرج کردم؟', 'فقط اونایی که بالای یک میلیونن']);
  const big = ref(w.info, { tab: 'expense', ym: cur, pred: (x) => x.amount >= 1000000 });
  ok(r.args && r.args.month === w.info.cm && r.args.amountMin === 1000000 && r.text.indexOf(fmt(big.sum)) >= 0, 'پالایش («فقط اونایی که بالای یک میلیونن») بازهٔ این ماه را نگه می‌دارد: ' + r.text.slice(0, 70));
  r = await last(['خرج این ماه چقدره؟', 'جز اسنپ چقدر می‌شه؟']);
  ok(r.args && r.args.month === w.info.cm && r.args.tab === 'expense' && (r.args.excludeText || []).length === 1, 'استثنا در ادامه («جز اسنپ چقدر می‌شه؟») همان ماه و نوع را نگه می‌دارد');
  r = await last(['بیشترین خرج این ماه', 'کمترینش؟']);
  ok(r.args && r.args.sort === 'amountAsc' && /کمترین/.test(r.text), '«کمترینش؟» بعد از «بیشترین»: کمترین همان بازه');

  console.log('• ۵) محاوره و غلط تایپی');
  for (const [q, want] of [['ماه قبل چقد خرچ کردم', ref(w.info, { tab: 'expense', ym: [ym(w.info, -1)] }).sum], ['خرج ای ماه چن شد', ref(w.info, { tab: 'expense', ym: cur }).sum], ['ماه گدشته چقد خرج داشتم', ref(w.info, { tab: 'expense', ym: [ym(w.info, -1)] }).sum], ['رستورن این ماه', 300000]]) {
    r = await one(q); ok(r.tool && r.text.indexOf(fmt(want)) >= 0, '«' + q + '» ← ' + fmt(want));
  }
  r = await one('خرجای کوچیک‌تر از ۵۰ هزار تومنیِ این ماه');
  ok(!!r.tool, 'کسرهٔ اضافه («تومنیِ») مانع فهم نیست');
  r = await last(['خرج این ماه رو بگو', 'همینو برای ماه قبل بگو']);
  ok(r.args && r.args.month === ym(w.info, -1)[1] && r.args.tab === 'expense', '«همینو برای ماه قبل بگو» ارجاع به پرسش قبلی است نه واژهٔ ناشناخته');

  console.log('• ۳) کلیک روی نتیجه، همان ردیف را باز می‌کند');
  /* دو ردیف هم‌روز که جدول با ساعت جایشان را عوض می‌کند (قبلاً شمارهٔ ردیف در آرایه ملاک بود و ردیف کناری باز می‌شد) */
  const R = await w.page.evaluate(async () => {
    const wt = (ms) => new Promise((res) => setTimeout(res, ms));
    const sec = periodData.expense.sections[0];
    sec.rows.unshift({ id: 'zz1', day: '5', time: '21:30', desc: 'بستنی شب', amount: 61000, status: 'paid', account: '', deletedAt: null, createdAt: 1, updatedAt: 1 });
    sec.rows.unshift({ id: 'zz0', day: '', desc: '', amount: 0, deletedAt: 1 });
    sec.rows.push({ id: 'zz2', day: '5', time: '08:10', desc: 'بستنی صبح', amount: 62000, status: 'paid', account: '', deletedAt: null, createdAt: 1, updatedAt: 1 });
    try { archive[periodKey(currentYear, currentMonth)] = JSON.parse(JSON.stringify(periodData)); } catch (e) {}
    hkAsstOpen(); await wt(300); hkAsstSend('بستنی صبح رو پیدا کن'); await wt(900);
    const items = [...document.querySelectorAll('.hk-asst-item')].filter((b) => /بستنی صبح/.test(b.textContent));
    if (!items.length) return { err: 'no item' };
    items[items.length - 1].click();
    let tr = null; for (let i = 0; i < 40 && !tr; i++) { await wt(100); tr = document.querySelector('.person-detail-box tbody tr.sp-flash'); }
    const di = tr && tr.querySelector('textarea.pd-desc'); return { desc: tr ? (di ? di.value : tr.textContent) : null };
  });
  ok(/بستنی صبح/.test(R.desc || ''), 'کلیک روی «بستنی صبح» همان ردیف را روشن می‌کند (' + (R.desc || R.err) + ')');

  ok(!w.errs.length, 'بدون خطای صفحه ' + w.errs.join('|'));
  await w.close();
  console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
})();
