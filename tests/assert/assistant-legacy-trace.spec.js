// ۱.۴.۵۴: اثبات حفظ Legacy با کلید خاموش در سطح «ترتیب فراخوانی» (نه فقط خروجی): ۳۱ گفتگو، توابع مهم، در برابر ردیابی طلایی ساخت 1.4.52/771.
const F = require('../lib/assistant-core-fx.js'), T = require('../lib/assistant-legacy-trace.js'), fs = require('fs'), path = require('path');
let passed = 0, failed = 0;
function ok(c, msg, extra) { if (c) passed++; else failed++; console.log('  ' + (c ? '✓' : '✗') + ' ' + msg + (c || extra === undefined ? '' : '  ← ' + JSON.stringify(extra).slice(0, 600))); }
(async () => {
  const h = await F.open(); await h.flag(false);
  const g = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'lib', 'assistant-legacy-trace-golden.json'), 'utf8')).traces;
  await h.page.evaluate(() => { window.__newcalls = 0; ['hkCoreAsk', 'hkConvGet', 'hkConvHydrate', 'hkExecGuardBegin', 'hkRoute', 'hkFbRecord'].forEach((n) => { const o = window[n]; window[n] = function () { window.__newcalls++; return o.apply(this, arguments); }; }); const t0 = HKNLU2.turn; HKNLU2.turn = function () { window.__newcalls++; return t0.apply(this, arguments); }; });
  const got = await T.runTrace(h), diffs = [];
  got.forEach((c, i) => c.forEach((x, j) => { if (JSON.stringify(x.calls) !== JSON.stringify(g[i][j].calls)) diffs.push({ q: x.q, got: x.calls, gold: g[i][j].calls }); }));
  const total = got.reduce((s, c) => s + c.length, 0), calls = got.reduce((s, c) => s + c.reduce((a, x) => a + x.calls.length, 0), 0);
  ok(diffs.length === 0, 'ترتیب فراخوانی ' + total + ' پیام (' + calls + ' فراخوانی) با ردیابی طلایی 1.4.52 یکی است (' + diffs.length + ' اختلاف)', diffs.slice(0, 2));
  const nc = await h.page.evaluate(() => window.__newcalls), st = await h.page.evaluate(() => ({ conv: HK_CONV && { turn: HK_CONV.turn, seq: HK_CONV.seq, last: HK_CONV.last }, tool: !!HK_ASST_TOOLS['projects.range'], keys: Object.keys(localStorage).filter((k) => /asstNlu|asstNluExp|NluFb/.test(k)) }));
  ok(nc === 0, 'هیچ تابع هستهٔ جدید (core/router/guard/V2/feedback) صدا زده نشد', nc);
  ok(!st.tool && st.keys.length === 0 && (!st.conv || (st.conv.turn === 0 && st.conv.last === null)), 'ابزار جدید ثبت نیست، کلید آزمایشی/بازخورد ساخته نشد، حافظهٔ مرجع دست نخورد', st);
  ok(h.net.length === 0 && h.errs.length === 0, 'بدون درخواست شبکه و بی خطای صفحه', [h.net.slice(0, 2), h.errs.slice(0, 2)]);
  console.log('\nassistant-legacy-trace: ' + passed + ' passed, ' + failed + ' failed'); await h.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
