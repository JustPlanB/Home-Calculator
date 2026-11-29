// ۱.۴.۵۲-آزمایشی: «آزمایش موتور جدید دستیار» (src/js/18s-assistant-nlu-bridge.js) در خود برنامه.
// پیش‌فرض خاموش و بی اثر؛ با روشن کردن، پاسخ از موتور جدید ولی با همان ابزارها؛ بازگشت امن فقط پیش از اجرا؛ هیچ اجرای دوباره؛
// داده و تنظیم‌ها دست نمی‌خورند؛ زمینهٔ دو موتور قاطی نمی‌شود؛ بازخورد فقط محلی؛ حالت‌های فارسی خواسته‌شده.
const W = require('../lib/assistant-world.js');
let failed = 0, passed = 0;
function ok(c, m, extra) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m + (extra ? '  ← ' + JSON.stringify(extra).slice(0, 600) : '')); } }
(async () => {
  const w = await W.open(), pg = w.page;
  const net = []; pg.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) net.push(r.url()); });
  /* «پیتزا» هم خرج و هم درآمد (هم‌نام)؛ فقط در حافظهٔ صفحه */
  await pg.evaluate(() => {
    const k = periodKey(currentYear, currentMonth);
    const add = (pd, tab, desc, amount) => { pd[tab].sections[0].rows.push({ id: 'pz' + tab + amount, day: '3', desc, amount, status: 'paid', account: '', deletedAt: null, createdAt: 1, updatedAt: 1 }); };
    [periodData, archive[k]].forEach((pd) => { add(pd, 'expense', 'پیتزا', 120000); add(pd, 'income', 'پیتزا', 500000); });
    window.__ex = 0; const ex0 = hkAsstExec; hkAsstExec = function (n, a) { window.__ex++; return ex0(n, a); };
    window.__turn = 0; const t0 = HKNLU2.turn; HKNLU2.turn = function () { window.__turn++; return t0.apply(this, arguments); };
  });
  const ask = (qs, reset) => pg.evaluate(({ qs, reset }) => {
    if (reset) { hkNluReset(); hkNluOldCtxReset(); }
    return qs.map((q) => { window.__ex = 0; const r = hkAsstAsk(q); const d = r.data || {};
      return { q, kind: r.kind, engine: r.engine || '', tool: r.tool || '', args: (r.cmd && r.cmd.args) || null, text: String(r.text || ''), sug: r.suggestions || [], ex: window.__ex, nlu: r.nlu || null, total: d.total, count: d.count, groups: d.groups ? d.groups.length : null }; });
  }, { qs, reset });
  const snap = () => pg.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/_(asstNluExp|asstNluFb|asstFeedback|asstMissed)/.test(k)) o[k] = localStorage.getItem(k); } return JSON.stringify({ ls: o, archive, periodData, subj: _financialSubjects }); });

  console.log('— پیش‌فرض خاموش');
  const dataBefore = await snap();
  ok(await pg.evaluate(() => hkNluExpOn() === false && localStorage.getItem(STORAGE_KEY + '_asstNluExp') === null), 'پیش‌فرض: کلید وجود ندارد و موتور جدید خاموش است');
  const Q = ['خرج این ماه چقدر شد؟', 'به تفکیک دسته نشون بده', 'تراکنش‌های بنزین', 'سلام'];
  const off1 = await ask(Q, true);
  ok(await pg.evaluate(() => window.__turn) === 0 && off1.every((r) => r.engine !== 'nlu2'), 'خاموش: هیچ نوبتی به موتور جدید نمی‌رود (HKNLU2.turn صدا زده نشد)', off1.map((r) => r.engine));

  console.log('— روشن');
  ok(await pg.evaluate(() => hkNluExpSet(true)) === true, 'روشن کردن فوری است');
  const a = await ask(['خرج این ماه چقدر شد؟', 'به تفکیک دسته نشون بده'], true);
  const ref = W.ref(w.info, { tab: 'expense', ym: [W.ym(w.info, 0)] }).sum + 120000;
  ok(a[0].engine === 'nlu2' && a[0].tool === 'transactions.aggregate' && a[0].args.tab === 'expense' && a[0].args.month === w.info.cm && a[0].ex === 1, 'جمع خرج این ماه با موتور جدید و همان ابزار؛ یک اجرا', a[0]);
  ok(a[0].text.indexOf(W.fmt(ref)) >= 0 || a[0].text.indexOf(W.fmt(ref - 0)) >= 0, 'عدد پاسخ با مرجع مستقل یکی است (' + W.fmt(ref) + ')', a[0].text);
  ok(a[1].engine === 'nlu2' && a[1].tool === 'transactions.group' && a[1].args.by === 'category' && a[1].args.tab === 'expense' && a[1].args.month === w.info.cm && a[1].groups > 0, '«به تفکیک دسته نشون بده» پس از خرج: تفکیک دسته‌ای خرج، نوع و زمان از زمینه', a[1]);

  const p = await ask(['نمودار پیتزا این ماه', 'خرج'], true);
  ok(p[0].engine === 'nlu2' && p[0].kind === 'text' && !p[0].tool && p[0].ex === 0 && p[0].sug.join() === 'خرج,درآمد', '«نمودار پیتزا»ی هم‌نام: خرج فرض نمی‌شود؛ پرسش با دو گزینه، بی اجرا', p[0]);
  ok(!/[a-z_]{3,}/.test(p[0].text), 'متن پرسش بی اصطلاح فنی', p[0].text);
  ok(p[1].engine === 'nlu2' && p[1].tool === 'insights.chart' && p[1].total === 120000 && p[1].ex === 1, 'پاسخ «خرج»: نمودار خرجِ پیتزا (فقط همان فیلد کامل شد)', p[1]);

  const n = await ask(['تراکنش‌های پیتزا این ماه', 'فقط هزینه‌ها'], true);
  ok(n[0].tool === 'transactions.search' && !n[0].args.tab && n[0].count === 2, '«تراکنش‌های پیتزا»: هر دو نوع، فهرست (بی جمع مخلوط)', n[0]);
  ok(n[1].engine === 'nlu2' && n[1].tool === 'transactions.search' && n[1].args.tab === 'expense' && n[1].args.text === 'پیتزا' && n[1].count === 1, 'باریک کردن به «فقط هزینه‌ها»: بی پرسش، موضوع حفظ شد', n[1]);

  const t2 = await ask(['خرج بنزین این ماه', 'جدولش کن', 'نمودارش'], true);
  ok(t2[1].tool === 'transactions.search' && t2[1].args.text === 'بنزین' && t2[1].args.tab === 'expense', 'جدول همان پرسش: ردیف‌های بنزین (فیلترها حفظ شد)', t2[1]);
  ok(t2[2].tool === 'insights.chart' && t2[2].total === 100000, 'نمودار همان پرسش، بی از دست رفتن فیلتر', t2[2]);

  const u = await ask(['یه پروژه', 'فروختم'], true);
  ok(u[0].kind === 'text' && !u[0].tool && u[0].ex === 0 && u[0].engine === 'nlu2', '«یه پروژه» عدد نیست؛ پرسش «کدوم پروژه؟»، بی اجرا', u[0]);
  ok(u[1].kind === 'text' && !u[1].tool && u[1].ex === 0 && u[1].engine === 'nlu2', '«فروختم» تنها درخواست مالی نیست؛ بی اجرا', u[1]);

  console.log('— بازگشت امن و یک‌بار اجرا');
  const fb = await ask(['سلام', 'بازش کن'], true);
  ok(fb.every((r) => r.engine !== 'nlu2'), 'گپ و ناوبری به موتور فعلی برمی‌گردند', fb.map((r) => r.engine));
  const thr = await pg.evaluate(() => { const t0 = HKNLU2.turn; HKNLU2.turn = function () { throw new Error('آزمون'); }; window.__ex = 0; hkNluReset(); const r = hkAsstAsk('خرج این ماه چقدر شد؟'); HKNLU2.turn = t0; return { engine: r.engine || '', tool: r.tool, ex: window.__ex }; });
  ok(thr.engine !== 'nlu2' && thr.tool === 'transactions.aggregate' && thr.ex === 1, 'خطای موتور جدید پیش از اجرا: موتور فعلی جواب داد و ابزار فقط یک بار اجرا شد', thr);
  const aft = await pg.evaluate(() => { const s0 = hkAsstSummary; let once = true; hkAsstSummary = function () { if (once) { once = false; throw new Error('آزمون'); } return s0.apply(this, arguments); }; window.__ex = 0; hkNluReset(); const r = hkAsstAsk('خرج این ماه چقدر شد؟'); hkAsstSummary = s0; return { engine: r.engine || '', kind: r.kind, ex: window.__ex }; });
  ok(aft.engine === 'nlu2' && aft.kind === 'text' && aft.ex === 1, 'خطا پس از اجرا: پیام خطا، بی بازگشت و بی اجرای دوباره', aft);

  console.log('— جدایی زمینه و خاموش کردن');
  const mix = await pg.evaluate(() => { hkNluReset(); hkNluOldCtxReset(); hkAsstAsk('خرج بنزین این ماه'); const c1 = _hkAsstCtx; hkNluExpSet(false); const st = { ctxAfterNlu: c1, ctxAfterOff: _hkAsstCtx, nluS: _hkNlu.S }; const r = hkAsstAsk('فقط هزینه‌ها'); st.engine = r.engine || ''; return st; });
  ok(mix.ctxAfterNlu === null && mix.ctxAfterOff === null && mix.nluS === null && mix.engine !== 'nlu2', 'پاسخ موتور جدید زمینهٔ موتور فعلی را باطل می‌کند؛ خاموش کردن هر دو را پاک می‌کند و فوراً به موتور فعلی برمی‌گردد', mix);
  const off2 = await ask(Q, true);
  ok(JSON.stringify(off2.map((r) => [r.tool, r.args])) === JSON.stringify(off1.map((r) => [r.tool, r.args])), 'پس از روشن و خاموش کردن، رفتار موتور فعلی همان قبل است', [off1.map((r) => r.tool), off2.map((r) => r.tool)]);
  const dataAfter = await snap(), dA = JSON.parse(dataBefore), dB = JSON.parse(dataAfter);
  const diffs = Object.keys(dA.ls).concat(Object.keys(dB.ls)).filter((k, i, x) => x.indexOf(k) === i && dA.ls[k] !== dB.ls[k]).concat(['archive', 'periodData', 'subj'].filter((k) => JSON.stringify(dA[k]) !== JSON.stringify(dB[k])));
  ok(!diffs.length, 'هیچ دادهٔ مالی یا تنظیمی تغییر نکرد (localStorage، بایگانی، ماه باز، پروژه‌ها)', diffs);

  console.log('— بازخورد محلی و رابط');
  const fbk = await pg.evaluate(() => { hkNluExpSet(true); hkNluFbSave([]); const r = hkAsstAsk('خرج کارت ۶۰۳۷۹۹۱۲۳۴۵۶ این ماه'); hkNluFbLog('خرج کارت ۶۰۳۷۹۹۱۲۳۴۵۶ این ماه', r, false); const c = hkAsstAsk('نظر: عدد را اشتباه گفت'); return { list: hkNluFbList(), c: c.text, txt: hkNluFbText() }; });
  ok(fbk.list.length === 1 && fbk.list[0].verdict === 'نادرست' && fbk.list[0].comment === 'عدد را اشتباه گفت' && !/[0-9۰-۹]{4,}/.test(JSON.stringify(fbk.list.map((x) => Object.assign({}, x, { at: '' })))), 'بازخورد: درخواست، برداشت، پاسخ، درست/نادرست و نظر؛ عددهای بلند (کارت/مبلغ) پوشانده شد', fbk.list);
  ok(net.length === 0, 'هیچ درخواست شبکه‌ای از دستیار فرستاده نشد', net.slice(0, 3));
  const ui = await pg.evaluate(() => { hkNluExpSet(false); hkAsstOpen(); hkAsstMgrOpen(); const L = () => Array.from(document.querySelectorAll('.hk-asst-mgr-list .hk-asst-mrow')).map((x) => x.textContent);
    const r0 = L(); const btn = Array.from(document.querySelectorAll('.hk-asst-mgr-list button')).find((b) => b.textContent === 'روشن کن'); btn.click(); const r1 = L();
    hkAsstSetMode(); const title = document.querySelector('#hkAsstSheet > .hk-asst-head > .hk-asst-title').textContent; const on = hkNluExpOn();
    Array.from(document.querySelectorAll('.hk-asst-mgr-list button')).find((b) => b.textContent === 'خاموش کن').click(); hkAsstSetMode();
    return { r0, r1, title, on, off: hkNluExpOn(), title2: document.querySelector('#hkAsstSheet > .hk-asst-head > .hk-asst-title').textContent }; });
  ok(/آزمایش موتور جدید دستیار/.test(ui.r0[0]) && /خاموش/.test(ui.r0[0]) && !ui.r0.some((x) => /بازخورد موتور آزمایشی/.test(x)), 'رابط: ردیف «آزمایش موتور جدید دستیار» (خاموش)؛ بازخورد آزمایشی وقتی خاموش است دیده نمی‌شود', ui.r0);
  ok(ui.on && /روشن/.test(ui.r1[0]) && ui.r1.some((x) => /بازخورد موتور آزمایشی/.test(x)) && ui.title === 'دستیار (آزمایشی)', 'رابط: روشن کردن با یک لمس؛ وضعیت آزمایشی در عنوان و ردیف بازخورد', ui);
  ok(!ui.off && ui.title2 === 'دستیار', 'رابط: خاموش کردن فوری، عنوان به حالت قبل', ui);

  ok(w.errs.length === 0, 'بی خطای صفحه', w.errs);
  await w.close();
  console.log('assistant-nlu-exp: ' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
