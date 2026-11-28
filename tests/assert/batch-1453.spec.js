// ۱.۴.۵۱ — «کپی کل گفتگو + گزارش فنی»: مسیر کامل در رابط (دکمه ← کلیپ‌بورد) با دادهٔ ساختگی؛ شناسهٔ تراکنش‌های گزارش با ردیف‌های قابل کلیک یکی است
const W = require('../lib/assistant-world.js');
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
(async () => {
  const w = await W.open(), page = w.page;
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.evaluate(() => { try { hkAsstChainReset(); } catch (e) {} _hkAsstLog = []; hkAsstOpen(); });
  await page.waitForTimeout(400);
  const send = async (q) => { await page.evaluate((q) => hkAsstSend(q), q); await page.waitForTimeout(700); };
  console.log('• گفتگوی چندمرحله‌ای با تراکنش، پرسش روشن‌کننده، رد و نمودار');
  await send('بنزین این ماه چقدر شد؟');
  await send('رستورن ماه قبل');
  await send('فقط اونایی که بالای ۲۰۰ هزارن');
  await send('خرج‌های این ماه رو لیست کن');
  await send('خرج بدون زرتی');
  await send('هوا امروز چطوره؟');
  await send('نمودار خرج این ماه');
  await send('خرج بدون اسنپ این ماه');
  const btn = await page.$('.hk-asst-head .hk-asst-copyall');
  ok(!!btn && /کپی کل گفتگو/.test(await btn.textContent()), 'دکمهٔ «کپی کل گفتگو» در سربرگ چت دیده می‌شود');
  /* کلیک روی یک نتیجه */
  const clicked = await page.evaluate(async () => {
    const items = [...document.querySelectorAll('.hk-asst-item')].filter((b) => /بنزین/.test(b.textContent));
    if (!items.length) return null; items[0].click(); await new Promise((r) => setTimeout(r, 2500)); return true;
  });
  await page.evaluate(() => { hkAsstOpen(); }); await page.waitForTimeout(400);
  await page.click('.hk-asst-head .hk-asst-copyall'); await page.waitForTimeout(500);
  const T = await page.evaluate(async () => { try { return await navigator.clipboard.readText(); } catch (e) { return hkAsstExportText(); } });
  const log = await page.evaluate(() => _hkAsstLog.filter((m) => m.kind !== 'wait').length);
  ok(/# گزارش گفتگوی دستیار حساب‌کتاب/.test(T) && /نسخهٔ نرم‌افزار:/.test(T) && /spec v1/.test(T), 'سربرگ گزارش: نسخه‌ها');
  ok((T.match(/^## \d+\) (کاربر|دستیار)/gm) || []).length === log && log >= 16, 'همهٔ ' + log + ' پیام کاربر و دستیار به ترتیب (بدون کوتاه‌سازی)');
  ok(/«رستورن» را «رستوران»/.test(T) || /typo_notes|رستوران/.test(T), 'غلط تایپی و بازنویسی در متن/گزارش');
  ok((T.match(/گزارش فنی:/g) || []).length >= 8, 'برای هر پاسخ دستیار «گزارش فنی» هست: ' + (T.match(/گزارش فنی:/g) || []).length);
  ok(/تحلیل \(spec v1\): action=run_tool intent=sum/.test(T) && /تطبیق \(match v1\): status=ready ابزار=transactions\.aggregate/.test(T), 'تحلیل و تطبیق واقعی (ابزار و آرگومان‌ها) ثبت شده');
  ok(/علت پرسش:|پرسش روشن‌کننده\/دلیل:/.test(T) && /unknown_term|زرتی/.test(T), 'علت پرسش تکمیلی («زرتی») ثبت شده');
  ok(/out_of_domain|general_weather|refuse/.test(T) || /آب‌وهوا/.test(T), 'رد سؤال عمومی در متن و گزارش');
  /* شناسهٔ تراکنش‌های گزارش با ردیف‌های واقعی اپ یکی است */
  const ids = [...T.matchAll(/^- id=(\S+) \|/gm)].map((m) => m[1]);
  const real = await page.evaluate((ids) => { const all = hkAsstRows().map((r) => r.id); return ids.map((i) => all.indexOf(i) >= 0); }, ids);
  if (!real.every(Boolean)) console.log('    bad ids:', ids.filter((x, i) => !real[i]).join(','), '\n', T.split('\n').filter((l) => /^- id=/.test(l)).slice(0, 4).join('\n'));
  ok(ids.length >= 3 && real.every(Boolean), 'شناسهٔ ' + ids.length + ' تراکنش گزارش‌شده همگی ردیف واقعی‌اند');
  ok(/کلیک‌های کاربر روی این پاسخ:/.test(T) && /ردیف در جدول پیدا و روشن شد/.test(T) && clicked, 'کلیک روی نتیجه با شناسه و نتیجهٔ باز شدن ثبت شد');
  ok(/نمودار \(دادهٔ اصلی، قابل بازسازی\)/.test(T) || /insights\.chart/.test(T), 'نمودار: داده (نه فقط عنوان) در کپی');
  ok(!/password|token|secret|رمز عبور/i.test(T), 'هیچ رمز/توکن در گزارش نیست');
  ok(/پایان گزارش: \d+ پیام/.test(T), 'پایان گزارش و وضعیت کامل‌بودن مشخص است');
  console.log('• گفتگوی خالی و پیام بی‌گزارش');
  const E = await page.evaluate(() => { _hkAsstLog = []; const a = hkAsstExportText(); _hkAsstLog = [{ role: 'bot', kind: 'text', text: 'سلام', at: Date.now() }]; return { a, b: hkAsstExportText() }; });
  ok(/هنوز پیامی/.test(E.a) && /گزارش فنی: اطلاعات ثبت نشده/.test(E.b), 'پیام بی‌گزارش: «اطلاعات ثبت نشده» نه ساختگی');
  ok(!w.errs.length, 'بدون خطای صفحه ' + w.errs.join('|'));
  await w.close();
  console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
})();
