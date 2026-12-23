// تأیید سمت جاوااسکریپت جریان پیامک بانکی با کد واقعی اپ (نه روی گوشی؛ نه برای تبلیغ).
// نقطهٔ ورود: window.onBankSmsReceived — همان تابعی که پل بومی اندروید (BankSmsPlugin ← poll) صدا می‌زند.
// دریافت خود پیامک (BroadcastReceiver) اینجا اجرا نمی‌شود؛ فقط «پس از دریافت».
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(__dirname, '../docs/sms-flow-verification');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { ['bankSetupDone', 'tourDone', 'cardSwipeHintDone'].forEach((k) => localStorage.setItem('hesabKetabArchive_v5_' + k, '1')); });
  try { await ctx.clock.setFixedTime(new Date('2026-06-10T10:00:00')); } catch (e) {} const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); const rep = { note: 'تست سمت JS با پیامک نمونه؛ دریافت بومی اجرا نشده', errs };
  await p.goto((process.env.HK_INDEX_FILE ? 'file://' + process.env.HK_INDEX_FILE : 'file:///home/user/Home-Calculator/index.html')); await p.waitForTimeout(3000);
  await p.evaluate(() => { const t = allPersonTitles()[0], exp = findSectionByTitle('expense', t); exp.rows = [Object.assign(emptyRow('expense'), { id: 'q1', day: '2', desc: 'پیتزا با دوستان', amount: 1800000, status: 'paid', account: '' })]; renderAll(); });
  const sms = 'بانک ملی\nبرداشت:1,250,000-\nاز0000111122\nمانده:8,640,000\n0925-12:30';
  rep.entry = await p.evaluate((t) => typeof window.onBankSmsReceived === 'function' ? window.onBankSmsReceived(t, { nid: 4242, sender: '9830000941' }) : 'no-fn', sms);
  await p.waitForTimeout(4500);
  rep.modalOpen = await p.evaluate(() => !!document.querySelector('#smsConfirmModal.open'));
  rep.title = await p.evaluate(() => (document.getElementById('smsConfirmTitle') || {}).textContent);
  rep.fields = await p.evaluate(() => [...document.querySelectorAll('#smsConfirmModal input, #smsConfirmModal select, #smsConfirmModal textarea')].map((e) => ({ id: e.id, type: e.type, value: (e.value || '').slice(0, 40), visible: !!e.getClientRects().length })));
  rep.labels = await p.evaluate(() => [...document.querySelectorAll('#smsConfirmModal .family-label')].map((x) => x.textContent.trim()));
  rep.header = await p.evaluate(() => (document.querySelector('#smsConfirmModal')?.innerText || '').replace(/\s+/g, ' ').slice(0, 400));
  await p.screenshot({ path: path.join(OUT, '01-form-after-receive.png') });
  await p.fill('#smsConfirmDesc', 'ناهار کاری'); await p.waitForTimeout(300);
  await p.click('#smsConfirmModal .modal-btn.yes'); await p.waitForTimeout(1500);
  rep.recorded = await p.evaluate(() => { const s = findSectionByTitle('expense', allPersonTitles()[0]); const r = s && s.rows.find((x) => /ناهار کاری/.test(x.desc || '')); return r ? { desc: r.desc, amount: r.amount, day: r.day, account: r.account, status: r.status } : null; });
  await p.screenshot({ path: path.join(OUT, '02-after-register.png') });
  rep.rowVisibleInDom = await p.evaluate(() => /ناهار کاری/.test(document.body.innerText));
  await p.evaluate(() => { try { openHomeMandeh(); } catch (e) {} }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const i = document.getElementById('balanceSearchInput'); if (i) { i.value = 'ناهار'; i.dispatchEvent(new Event('input', { bubbles: true })); } }); await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(OUT, '03-row-in-transaction-list.png') });
  rep.searchRows = await p.evaluate(() => [...document.querySelectorAll('#search-result-body tr')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()));
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(rep, null, 1)); console.log(JSON.stringify(rep, null, 1)); await b.close();
})();
