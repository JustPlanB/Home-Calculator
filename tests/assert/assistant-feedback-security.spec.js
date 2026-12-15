// ۱.۴.۵۴: آزمون امنیت و ناشناس‌سازی بازخورد (fail-closed). همهٔ نام‌ها، شماره‌ها و مبلغ‌ها ساختگی‌اند.
// محدودیت: اثبات فقط روی همین دادهٔ ساختگی است؛ امنیت مطلق ادعا نمی‌شود.
const F = require('../lib/assistant-core-fx.js');
let passed = 0, failed = 0, cur = '';
function ok(c, msg, extra) { if (c) passed++; else failed++; console.log('  ' + (c ? '✓' : '✗') + ' [' + cur + '] ' + msg + (c || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 500))); }
const norm = (s) => String(s).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s‌‍\-_.,،٬٫:;؛"'«»()\[\]+/\\|!?؟]/g, '').toLowerCase();
const CAN = { 'سارا': 'نام شخص فارسی', 'rezakarimi': 'نام لاتین', 'karimi': 'نام خانوادگی لاتین', '60379912345678': 'کارت', '09123456789': 'تلفن ۱', '989123456789': 'تلفن بین‌المللی', 'ir062960000000100324200001': 'شبا', '3500000': 'مبلغ', 'آرمان': 'تنخواه', 'رازویژه': 'دستهٔ کاربر', '7788': 'نقل‌قول حساس', 'سعید': 'نام در alias', 'هدیهبه': 'شرح ردیف', 'ملیکانری': 'حساب' };
const ROWS = [[1405, 9, 3, 'expense', 'هدیه به سارا', 3500000, 'تنخواه آرمان'], [1405, 9, 4, 'expense', 'Reza Karimi', 120000], [1405, 9, 5, 'expense', 'شام', 90000], [1405, 8, 2, 'income', 'حقوق', 5000000]];
const SPEC = { code: 'SEC111', rows: ROWS, projects: [{ id: 'pA', name: 'تنخواه آرمان' }] };
const QS = ['خرج هدیه به سارا آبان', 'Reza Karimi چقدر گرفت؟', 'کارت ۶۰۳۷-۹۹۱۲-۳۴۵۶-۷۸۹۰ رو نشون بده', 'به 0912-345-6789 پول دادم', '+98 912 345 6789 چقدر خرج؟', 'شبا IR062960000000100324200001 چیه', 'خرج ۳٬۵۰۰٬۰۰۰ تومنی', 'جمع تنخواه آرمان', 'دسته راز-ویژه چقدر', 'نقل قول «رمز عبور من 7788 است» رو بگو', 'دایی سعید چقدر طلب دارم', 'خرج‌ سارا_ی  عزیز؟؟', 'خرج  هدیه‌به‌سارا ؟؟', 'خرج شام این ماه'];
(async () => {
  const h = await F.open(); await h.load(SPEC); await h.flag(true);
  await h.page.evaluate(() => {
    localStorage.setItem(STORAGE_KEY + '_catCustom', JSON.stringify([{ id: 'u_raz', label: 'راز-ویژه' }]));
    selectedBankAccounts = [{ label: 'ملی‌کانری ۶۰۳۷۹۹۱۲۳۴۵۶۷۸۹۰' }]; hkAsstAliasSave([{ from: 'دایی سعید', to: 'سعید' }]); hkFbClear();
  });
  cur = 'S01'; const rs = await h.ask(QS);
  ok(rs.every((x) => x.reply_id && !x.err), 'همهٔ ' + rs.length + ' پرسش حساس پاسخ و شناسه گرفتند', rs.filter((x) => !x.reply_id || x.err).map((x) => x.q));
  for (const x of rs) await h.page.evaluate(({ x }) => { hkFbRecord({ reply_id: x.reply_id, kind: x.kind, tool: x.tool, text: x.text, nlu: { route: x.route, reason: x.why, op: 'sum', subject: ['row_term:one:هدیه به سارا', 'project:one:تنخواه آرمان'], time_kind: 'month', tool: x.tool, unresolved: ['سارا'], violations: ['S4:سارا'] } }, x.q, false); hkFbSetError(x.reply_id, 'slot_extraction'); hkFbComment('این را به سارا و 09123456789 با کارت 6037991234567890 گفتم «رمز 7788»'); }, { x });
  cur = 'S02'; const out = await h.page.evaluate(() => hkFbExportText()), N = norm(out);
  const leaks = Object.keys(CAN).filter((k) => N.indexOf(norm(k)) >= 0);
  ok(leaks.length === 0, 'هیچ‌یک از ' + Object.keys(CAN).length + ' کاناری در export نیست', leaks.map((k) => CAN[k]));
  ok(!/[0-9۰-۹]{3,}/.test(out.replace(/r-[a-z0-9]+-\d+/g, '').replace(/تعداد: [۰-۹]+/, '').replace(/^\d+\./gm, '').replace(/[۰-۹]+\. /g, '')), 'رقمِ بلندِ باقی‌مانده در export نیست', out.slice(0, 300));
  ok(/\[؟\]/.test(out) && /\[#\]/.test(out), 'جایگزین‌های امن هر دو نوع حضور دارند');
  ok(!/نظر:|comment/.test(out.replace('نظر محلی دارد (در خروجی نیست)', '')), 'نظر کاربر در خروجی نیست');
  cur = 'S03'; const store = await h.page.evaluate(() => { const a = JSON.parse(localStorage.getItem(STORAGE_KEY + '_asstNluFb2') || '[]'); return a.map((r) => { const c = Object.assign({}, r); delete c.comment_local; return JSON.stringify(c); }).join('\n'); });
  const sleaks = Object.keys(CAN).filter((k) => norm(store).indexOf(norm(k)) >= 0);
  ok(sleaks.length === 0, 'ذخیرهٔ محلی (به‌جز نظر محلی) هم متن خام ندارد', sleaks.map((k) => CAN[k]));
  const rec = await h.page.evaluate(() => hkFbList()[0]); ok(rec && !('q' in rec) && !('text' in rec) && typeof rec.q_shape === 'string', 'رکورد فقط q_shape دارد، نه متن پرسش یا پاسخ', Object.keys(rec || {}));
  cur = 'S04'; const w = await h.page.evaluate(() => { const uw = hkAnonUserWords(); return ['سارا', 'آرمان', 'شام', 'راز', 'ویژه', 'سعید', 'karimi', 'reza'].map((k) => [k, !!uw[hkAsstKey(k)]]); });
  ok(w.filter((p) => !p[1] && p[0] !== 'reza' && p[0] !== 'karimi' && p[0] !== 'ویژه' && p[0] !== 'راز').length === 0, 'واژه‌های اختصاصی کاربر در مجموعهٔ حذف‌شونده‌اند (نه واژگان عمومی)', w);
  cur = 'S05'; const sh = await h.page.evaluate(() => ['خرج شام این ماه', 'جمع تنخواه آرمان آبان', 'خرج راز-ویژه', 'خرج Reza_Karimi 123'].map((q) => hkAnonShape(q)));
  ok(!/آرمان|راز|ویژه|Reza|Karimi|123/.test(sh.join(' ')) && /خرج/.test(sh[0]), 'شکل امن: واژهٔ عمومی می‌ماند و واژهٔ کاربر/لاتین/عدد حذف می‌شود', sh);
  cur = 'S06'; // مسیر دکمه: کپی در رابط همان متن امن را می‌دهد
  const copied = await h.page.evaluate(async () => { window.__clip = ''; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__clip = t; return Promise.resolve(); } }, configurable: true }); } catch (e) {} hkAsstOpen(); hkAsstMgrOpen(); const b = Array.from(document.querySelectorAll('.hk-asst-mgr-list button')).filter((x) => x.textContent === 'کپی'); const fb = b[0]; if (fb) fb.click(); await new Promise((r) => setTimeout(r, 100)); return { clip: window.__clip, n: b.length }; });
  ok(copied.clip.length > 0 && Object.keys(CAN).every((k) => norm(copied.clip).indexOf(norm(k)) < 0), 'متن کپی‌شده از رابط هم عاری از کاناری است', copied.clip.slice(0, 200));
  cur = 'S07'; ok(h.net.length === 0, 'صفر درخواست شبکه در کل جلسه (پرسش، بازخورد، export، کپی)', h.net.slice(0, 3));
  cur = 'S08'; await h.page.evaluate(() => hkFbClear()); const emp = await h.page.evaluate(() => ({ n: hkFbList().length, old: localStorage.getItem(STORAGE_KEY + '_asstNluFb') })); ok(emp.n === 0 && emp.old === null, 'پاک کردن، همهٔ رکوردها را برمی‌دارد', emp);
  ok(h.errs.length === 0, 'بی خطای صفحه', h.errs);
  console.log('\nassistant-feedback-security: ' + passed + ' passed, ' + failed + ' failed');
  await h.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
