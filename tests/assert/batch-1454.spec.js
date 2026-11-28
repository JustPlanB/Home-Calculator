// ۱.۴.۵۱ — مرحلهٔ ۱ هوشمندی دستیار، روی مسیر کامل (پرسش ← تحلیل ← تطبیق ← محاسبه ← پاسخ) با دادهٔ ساختگی:
// ارجاع به نتیجهٔ قبلی، پالایش و اصلاح فیلتر، تغییر موضوع، مکالمهٔ طولانی، حساب بی‌تراکنش، تحلیل «چرا»، نمودار، بیرون از حوزه،
// عملیات غیرمجاز، تعارف و حاشیه، فعل و غلط تایپی، فینگلیش، عدد ترکیبی؛ و «دومی رو باز کن» با رابط واقعی
const W = require('../lib/assistant-world.js');
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
(async () => {
  const w = await W.open(), { fmt, ref, ym } = W, I = w.info, cur = [ym(I, 0)], prv = [ym(I, -1)];
  await w.page.evaluate(() => { selectedBankAccounts.length = 0; selectedBankAccounts.push({ id: 'b1', bank: 'ملت', label: 'ملت' }, { id: 'b2', bank: 'پاسارگاد', label: 'پاسارگاد ۴۴۲۱' }); });
  const last = async (qs) => { const r = await w.ask(qs); return r[r.length - 1]; };
  const expCur = ref(I, { tab: 'expense', ym: cur }), expPrv = ref(I, { tab: 'expense', ym: prv });

  console.log('• ارجاع به نتیجهٔ قبلی');
  let r = await last(['این ماه چقدر خرج کردم؟', 'لیستشون رو می‌خوام']);
  ok(r.tool === 'transactions.search' && (r.args || {}).month === I.cm && (r.args || {}).tab === 'expense', '«لیستشون رو می‌خوام» ← فهرست ردیف‌های همان پاسخ (همان ماه و نوع)');
  r = await last(['این ماه چقدر خرج کردم؟', 'نشونم بده کدوم خرجا بودن']);
  ok(r.tool === 'transactions.search' && (r.args || {}).month === I.cm && !/ثبت هزینه/.test(r.text), '«نشونم بده کدوم خرجا بودن» فهرست است، نه باز کردن صفحهٔ ثبت هزینه');
  r = await last(['این ماه چقدر خرج کردم؟', 'بیشترش مال چی بود؟']);
  ok(r.tool === 'transactions.group' && (r.args || {}).by === 'category' && (r.args || {}).month === I.cm, '«بیشترش مال چی بود؟» ← تفکیک دسته‌ای همان ماه');
  r = await last(['بنزین این ماه', 'قبلی چقدر بود؟']);
  ok(r.args && (r.args || {}).month === prv[0][1] && (r.args || {}).text === 'بنزین' && r.text.indexOf(fmt(400000)) >= 0, '«قبلی چقدر بود؟» ← همان بنزین برای ماه قبل (۴۰۰ هزار)');
  r = await last(['خرج این ماه', 'چرا اینقدر زیاد شده؟']);
  ok(r.tool === 'insights.why' && r.text.indexOf(fmt(expCur.sum - expPrv.sum)) >= 0 && /بیشترِ این تغییر/.test(r.text), '«چرا اینقدر زیاد شده؟» ← مقایسه با ماه قبل و سهم دسته‌ها در تغییر (عدد قطعی)');

  console.log('• پالایش و اصلاح فیلتر در چند مرحله');
  r = await last(['خرج‌های این ماه رو لیست کن', 'حالا بالای یک میلیون‌ها رو جدا کن']);
  const big = ref(I, { tab: 'expense', ym: cur, pred: (x) => x.amount >= 1000000 });
  ok(r.tool === 'transactions.search' && (r.args || {}).amountMin === 1000000 && (r.args || {}).month === I.cm && r.text.indexOf(fmt(big.sum)) >= 0, '«حالا بالای یک میلیون‌ها رو جدا کن» پالایش همان فهرست است، نه «تفکیک»');
  const R3 = await w.ask(['خرج‌های این ماه رو لیست کن', 'اونایی که پرداخت نشدن', 'جمعشون چقدر میشه؟']);
  const un = ref(I, { tab: 'expense', ym: cur, status: 'unpaid' });
  ok(R3[1].tool === 'transactions.search' && (R3[1].args || {}).status === 'unpaid' && R3[2].tool === 'transactions.aggregate' && (R3[2].args || {}).status === 'unpaid' && R3[2].text.indexOf(fmt(un.sum)) >= 0, 'فهرست ← «اونایی که پرداخت نشدن» (هنوز فهرست) ← «جمعشون» (جمع همان‌ها: ' + fmt(un.sum) + ')');
  r = await last(['خرج‌های این ماه رو لیست کن', 'فقط اسنپ‌ها رو نشون بده']);
  ok(r.args && (r.args || {}).text === 'اسنپ' && (r.args || {}).month === I.cm, '«فقط اسنپ‌ها رو نشون بده» روی همان بازه');

  console.log('• مکالمهٔ طولانی با تغییر موضوع (۱۲ نوبت)');
  const L = await w.ask(['خرج این ماه چقدره؟', 'ماه قبل چی؟', 'حالا درآمد', 'رستوران این ماه', 'کافه چی؟', 'هوا امروز چطوره؟', 'بنزین ماه قبل', 'جز اسنپ؟', 'کل خرج امسال چقدره؟', 'نمودارش رو بکش', 'خرج ملت این ماه', 'موجودی پاسارگاد چنده؟']);
  ok((L[1].args || {}).month === prv[0][1] && (L[1].args || {}).tab === 'expense', 'نوبت ۲: «ماه قبل چی؟» همان خرج، ماه قبل');
  ok((L[2].args || {}).tab === 'income' && (L[2].args || {}).month === prv[0][1], 'نوبت ۳: «حالا درآمد» فقط نوع را عوض کرد');
  ok((L[3].args || {}).tab !== 'income' && (L[3].args || {}).text === 'رستوران' && (L[3].args || {}).month === I.cm, 'نوبت ۴: موضوع تازه نوع «درآمد» را نگرفت');
  ok((L[4].args || {}).text === 'کافه' && (L[4].args || {}).month === I.cm, 'نوبت ۵: «کافه چی؟» همان ماه');
  ok(!L[5].tool, 'نوبت ۶: آب‌وهوا بی ابزار مالی');
  ok((L[6].args || {}).text === 'بنزین' && (L[6].args || {}).month === prv[0][1], 'نوبت ۷: بعد از سؤال عمومی، موضوع تازه درست فهمیده شد');
  ok((L[7].args || {}).text === 'بنزین' && ((L[7].args || {}).excludeText || [])[0] === 'اسنپ' && (L[7].args || {}).month === prv[0][1], 'نوبت ۸: «جز اسنپ؟» روی همان بنزین ماه قبل');
  ok((L[8].args || {}).year === I.cy && !(L[8].args || {}).month && !(L[8].args || {}).text && !(L[8].args || {}).excludeText, 'نوبت ۹: «کل خرج امسال» سؤال تازه؛ هیچ شرط قبلی (بنزین/اسنپ) منتقل نشد');
  ok(L[9].tool === 'insights.chart' && (L[9].args || {}).year === I.cy, 'نوبت ۱۰: «نمودارش رو بکش» نمودار همان سال');
  ok(/ملت/.test((L[10].args || {}).account || '') && (L[10].args || {}).month === I.cm, 'نوبت ۱۱: حساب ملت با نام بانک');
  ok(L[11].tool === 'insights.balance' && /پاسارگاد/.test(L[11].text), 'نوبت ۱۲: موجودی حساب بی‌تراکنش، نه «حساب ناشناخته»');

  console.log('• حساب بی‌تراکنش، بیرون از حوزه، عملیات غیرمجاز، ابهام');
  r = await last(['خرج پاسارگاد این ماه']);
  ok(r.tool && /پاسارگاد/.test(r.text) && /هیچ تراکنشی ثبت نشده/.test(r.text), 'حساب ساخته‌شدهٔ بی‌تراکنش: «هیچ تراکنشی ثبت نشده» (نه پرسش «کدام حساب؟»)');
  for (const q of ['ماه بعد چقدر خرج می‌کنم؟', 'اگه ماشین بخرم قسطش چقدر می‌شه؟', 'با ۵ میلیون تومن چی بخرم؟', 'بهترین سرمایه‌گذاری برای من چیه؟']) { r = await last([q]); ok(!r.tool, '«' + q + '»: رد با توضیح، بی ابزار مالی'); }
  for (const q of ['یه ردیف هزینه برای امروز بنویس', 'بنویس امروز ۵۰۰ هزار تومن بنزین زدم', 'مبلغ اون خرج رو ۲۰۰ هزار کن']) { r = await last([q]); ok(!r.tool, '«' + q + '»: دستیار فقط‌خواندنی است'); }
  r = await last(['برای برف روب چقد دادم؟']);
  ok(!/آب‌وهوا/.test(r.text), '«برف روب» نام کالاست، نه سؤال آب‌وهوا');
  r = await last(['دارو ماه قبل و سینما این ماه']);
  ok(!r.tool && /دو بازه/.test(r.text), 'دو بازهٔ زمانی در یک جمله: پرسش، نه جمع بی‌صدای یکی');
  r = await last(['اون تراکنش رو باز کن']);
  ok(!r.tool, 'ارجاع بی‌مرجع: پرسش');

  console.log('• زبان طبیعی: تعارف، فعل، غلط تایپی، فینگلیش، عدد ترکیبی');
  r = await last(['سلام عزیز، خسته نباشی. راستی بنزین این ماه چقد شد؟']);
  ok(r.tool && (r.args || {}).text === 'بنزین' && r.text.indexOf(fmt(100000)) >= 0, 'تعارف و حاشیه کنار رفت؛ بند اصلی پاسخ گرفت');
  r = await last(['ببخشید خیلی شلوغه ولی خرج ماه قبلم چنده؟']);
  ok(r.tool && r.text.indexOf(fmt(expPrv.sum)) >= 0, '«…شلوغه ولی خرج ماه قبلم چنده؟»');
  r = await last(['این ماه چقد بنزین زدمم؟']);
  ok(r.tool && r.text.indexOf(fmt(100000)) >= 0, 'فعل («زدمم») واژهٔ جست‌وجو نیست');
  r = await last(['in mah chand kharj kardam?']);
  ok(r.tool && r.text.indexOf(fmt(expCur.sum)) >= 0, 'فینگلیش «in mah chand kharj kardam?»');
  r = await last(['خرج های بالای یک میلیون و نیم این ماه چقدر شد؟']);
  ok(r.args && (r.args || {}).amountMin === 1500000, '«یک میلیون و نیم» = ۱٬۵۰۰٬۰۰۰');
  r = await last(['کل خرج نان توی این ماه رو می‌خوام']);
  ok(r.args && (r.args || {}).text === 'نان' && r.text.indexOf(fmt(40000)) >= 0, '«کل خرج نان» یعنی ردیف‌های نان، نه کل دستهٔ خوراکی');
  r = await last(['برای آب چقد دادم این ماه؟']);
  ok(r.tool && !/دستهٔ «قبوض»، /.test(r.text.split('\n')[0]) || !r.tool, '«آب» (واژهٔ دوحرفی) هم نام ردیف است، نه کل قبوض');

  console.log('• «دومی رو باز کن» در رابط واقعی (شناسهٔ پایدار)');
  const U = await w.page.evaluate(async () => {
    const wt = (ms) => new Promise((res) => setTimeout(res, ms));
    try { hkAsstChainReset(); } catch (e) {} _hkAsstCtx = null; _hkAsstLog = [];
    hkAsstOpen(); await wt(300); hkAsstSend('خرج‌های این ماه رو لیست کن'); await wt(700);
    const items = [...document.querySelectorAll('.hk-asst-item')]; const want = items[1] ? items[1].querySelector('.hk-asst-item-d').textContent : null;
    hkAsstSend('دومی رو باز کن'); let tr = null; for (let i = 0; i < 40 && !tr; i++) { await wt(100); tr = document.querySelector('.person-detail-box tbody tr.sp-flash'); }
    const di = tr && tr.querySelector('textarea.pd-desc'); return { want, got: di ? di.value : null };
  });
  ok(U.want && U.got === U.want, '«دومی رو باز کن» همان ردیف دوم فهرست را در جدول باز و روشن کرد (' + U.want + ' / ' + U.got + ')');

  ok(!w.errs.length, 'بدون خطای صفحه ' + w.errs.join('|'));
  await w.close();
  console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
})();
