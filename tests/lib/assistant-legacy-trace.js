// ۱.۴.۵۴: ثبت «ترتیب فراخوانی» توابع مهم Legacy برای هر گفتگوی battery؛ برای اثبات حفظ رفتار با کلید خاموش (فقط خروجی کافی نیست).
// توابع خالص بررسی کلید (hkNluExpOn، hkNluReady) عمداً ثبت نمی‌شوند: ساخت 1.4.52 هم آن‌ها را به شکل دیگری صدا می‌زد و اثر جانبی ندارند.
const B = require('./assistant-core-battery.js');
const NAMES = ['hkAsstGuideStep', 'hkAsstColloq', 'hkAsstSemantic', 'hkAsstCtxMerge', 'hkAsstAnalyze', 'hkAsstMatch', 'hkAsstAnswer', 'hkAsstAskChain', 'hkAsstAskLegacy', 'hkAsstFinish',
  'hkAsstExec', 'hkAsstNavGo', 'hkAsstOpenTarget', 'hkAsstSetTarget', 'hkAsstCtxSave', 'hkAsstMissedLog', 'hkAsstPendingRewrite', 'hkAsstAliasAdd', 'applyTheme'];
async function runTrace(h) {
  const out = [];
  for (const conv of B.BATTERY) {
    await h.load('A'); await h.resetNav();
    await h.page.evaluate((names) => { try { hkAsstAliasSave([]); } catch (e) {} window.__tr = []; window.__orig = window.__orig || {};
      names.forEach((n) => { if (typeof window[n] !== 'function') return; if (!window.__orig[n]) window.__orig[n] = window[n]; const o = window.__orig[n]; window[n] = function () { window.__tr.push(n + (n === 'hkAsstExec' ? ':' + arguments[0] : '')); return o.apply(this, arguments); }; }); }, NAMES);
    const seq = [];
    for (const q of conv) { await h.page.evaluate(() => { window.__tr = []; }); await h.ask([q]); seq.push({ q, calls: await h.page.evaluate(() => window.__tr.slice()) }); }
    out.push(seq);
  }
  await h.page.evaluate((names) => { names.forEach((n) => { if (window.__orig && window.__orig[n]) window[n] = window.__orig[n]; }); }, NAMES);
  return out;
}
module.exports = { runTrace, NAMES };
