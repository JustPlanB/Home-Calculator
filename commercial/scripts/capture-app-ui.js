// ضبط رابط واقعی اپ با Playwright و داده‌های کاملاً ساختگی (بدون هیچ اطلاعات شخصی).
// اجرا: NODE_PATH=$(npm root -g) node scripts/capture-app-ui.js   → assets/app-footage/*/ + app-ui-report.json
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..'); const OUT = path.join(ROOT, 'assets/app-footage');
const INDEX = 'file://' + (process.env.HK_INDEX_FILE || path.resolve(ROOT, '..', 'index.html'));
const report = { note: 'همهٔ داده‌ها ساختگی‌اند', steps: [], findings: {} };
const shot = async (p, dir, name, clip) => { const f = path.join(OUT, dir, name + '.png'); await p.screenshot({ path: f }); report.steps.push(dir + '/' + name + '.png'); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { ['bankSetupDone', 'tourDone', 'cardSwipeHintDone'].forEach((k) => localStorage.setItem('hesabKetabArchive_v5_' + k, '1')); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(INDEX); await p.waitForTimeout(3000);
  // --- داده‌های ساختگی ---
  await p.evaluate(() => {
    const t = allPersonTitles()[0], inc = findSectionByTitle('income', t), exp = findSectionByTitle('expense', t); let n = 0;
    const R = (d, s, a, acc) => Object.assign(emptyRow('expense'), { id: 'q' + (n++), day: String(d), desc: s, amount: a, status: 'paid', account: acc || '' });
    inc.rows = [R(1, 'حقوق', 45000000, 'حساب نمونه ۱۱۱۱'), R(12, 'فروش کتاب', 3200000, 'حساب نمونه ۱۱۱۱')];
    exp.rows = [R(2, 'پیتزا با دوستان', 1800000, 'حساب نمونه ۱۱۱۱'), R(3, 'بنزین', 900000, 'حساب نمونه ۲۲۲۲'), R(5, 'قبض برق', 650000, 'حساب نمونه ۱۱۱۱'), R(7, 'اجارهٔ ماه', 12000000, 'حساب نمونه ۱۱۱۱'), R(9, 'پیتزا', 700000, 'حساب نمونه ۲۲۲۲'), R(11, 'اینترنت', 480000, 'حساب نمونه ۱۱۱۱'), R(14, 'کفش ورزشی', 3500000, 'حساب نمونه ۲۲۲۲')];
    renderAll();
  });
  await p.waitForTimeout(800);
  await shot(p, 'sms-detect', '00-home');
  // --- ۱) پیامک ---
  const fake = 'بانک نمونه\nبرداشت:1,250,000-\nاز0000111122\nمانده:8,640,000\n0000-12:30';
  const smsInfo = {};
  smsInfo.hasFn = await p.evaluate(() => typeof openSmsImportModal === 'function' && typeof parseBankSms === 'function');
  smsInfo.parsed = await p.evaluate((t) => { const x = parseBankSms(t); return x ? { type: x.type, amount: x.amount } : null; }, fake);
  await p.evaluate(() => openSmsImportModal()); await p.waitForTimeout(500);
  await p.fill('#smsImportText', fake); await p.waitForTimeout(300);
  await shot(p, 'sms-detect', '01-paste');
  await p.click('#smsImportModal .modal-btn.yes'); await p.waitForTimeout(900);
  smsInfo.confirmOpen = await p.evaluate(() => !!document.querySelector('#smsConfirmModal.open'));
  smsInfo.confirmTitle = await p.evaluate(() => (document.getElementById('smsConfirmTitle') || {}).textContent);
  smsInfo.askLabel = await p.evaluate(() => { const l = [...document.querySelectorAll('#smsConfirmModal .family-label')].map((x) => x.textContent); return l; });
  await p.waitForTimeout(4200);
  await shot(p, 'sms-detect', '02-detected');
  await p.fill('#smsConfirmDesc', 'ناهار کاری'); await p.waitForTimeout(300);
  await shot(p, 'sms-detect', '03-write-purpose');
  const before = await p.evaluate(() => JSON.stringify(archive || {}).length);
  await p.click('#smsConfirmModal .modal-btn.yes'); await p.waitForTimeout(1200);
  smsInfo.recorded = await p.evaluate(() => { const s = findSectionByTitle('expense', allPersonTitles()[0]); const r = s && s.rows.find((x) => /ناهار کاری/.test(x.desc || '')); return r ? { desc: r.desc, amount: r.amount } : null; });
  await shot(p, 'sms-detect', '04-recorded');
  report.findings.sms = smsInfo;
  // --- ۲) جستجو و ۳) فیلتر ---
  const fl = {};
  await p.evaluate(() => { try { openHomeMandeh(); } catch (e) {} }); await p.waitForTimeout(1200);
  await shot(p, 'search', '00-mandeh-open');
  fl.handle = await p.evaluate(() => !!document.querySelector('.bsr-handle'));
  await p.evaluate(() => { const h = document.querySelector('.bsr-handle'); h && h.click(); }); await p.waitForTimeout(700);
  await shot(p, 'filters', '00-filters-open');
  fl.controls = await p.evaluate(() => ['balanceSearchType', 'balanceSearchDay', 'balanceSearchRange', 'balanceSearchCat', 'balanceSearchProj', 'balanceSearchAmtMin', 'balanceSearchAmtMax', 'balanceSearchInput'].map((id) => { const e = document.getElementById(id); return { id, exists: !!e, visible: !!(e && e.getClientRects().length), label: ((document.querySelector('label[for=' + id + ']') || {}).textContent || '').trim(), options: e && e.options ? [...e.options].map((o) => o.textContent.trim()).slice(0, 14) : undefined }; }));
  await p.fill('#balanceSearchInput', 'پیتزا'); await p.waitForTimeout(700);
  fl.searchRows = await p.evaluate(() => document.querySelectorAll('#search-result-body tr').length);
  await shot(p, 'search', '01-search-pizza');
  await p.fill('#balanceSearchInput', ''); await p.waitForTimeout(300);
  fl.typeSet = await p.evaluate(() => { const e = document.getElementById('balanceSearchType'); if (!e) return false; const o = [...e.options].find((x) => /مخارج|برداشت|خرج/.test(x.textContent)); if (!o) return 'no-expense-option'; e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true })); if (e._fancyRender) e._fancyRender(); return o.textContent.trim(); });
  await p.waitForTimeout(700); fl.typeRows = await p.evaluate(() => document.querySelectorAll('#search-result-body tr').length);
  await shot(p, 'filters', '01-filter-type');
  // مبلغ: ابزار «بازهٔ مبلغ» (اسلایدر دو دسته) را با ماوس بکش
  const hb = await p.evaluate(() => { const r = document.querySelector('#balanceAmtRange'); const c = r && r.getBoundingClientRect(); const th = r && r.querySelectorAll('[class*=thumb], [class*=knob], [class*=handle]'); return c ? { x: c.x, y: c.y, w: c.width, h: c.height, th: th ? [...th].map((t) => { const q = t.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2, t.className]; }) : [] } : null; });
  fl.slider = hb;
  if (hb) { const tx = hb.x + 4, ty = hb.y + 46; await p.mouse.move(tx, ty); await p.mouse.down(); await p.mouse.move(tx + hb.w * 0.4, ty, { steps: 12 }); await p.mouse.up(); fl.sliderDragged = true; }
  await p.waitForTimeout(700);
  fl.amtRows = await p.evaluate(() => document.querySelectorAll('#search-result-body tr').length);
  fl.amtVals = await p.evaluate(() => ['balanceSearchAmtMin', 'balanceSearchAmtMax'].map((id) => (document.getElementById(id) || {}).value));
  await shot(p, 'filters', '02-filter-amount');
  fl.catSet = await p.evaluate(() => { const e = document.getElementById('balanceSearchCat'); if (!e) return false; const o = [...e.options].filter((x) => x.value); if (!o.length) return 'no-category-options'; e.value = o[0].value; e.dispatchEvent(new Event('change', { bubbles: true })); if (e._fancyRender) e._fancyRender(); return o.map((x) => x.textContent.trim()).slice(0, 8); });
  await p.waitForTimeout(700); fl.catRows = await p.evaluate(() => document.querySelectorAll('#search-result-body tr').length);
  await shot(p, 'filters', '03-filter-category');
  report.findings.searchFilter = fl; report.findings.jsErrors = errs;
  fs.writeFileSync(path.join(ROOT, 'docs/app-ui-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.findings, null, 1)); await b.close();
})().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
