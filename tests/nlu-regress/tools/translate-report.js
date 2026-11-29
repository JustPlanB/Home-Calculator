#!/usr/bin/env node
'use strict';
/* گزارش ترجمهٔ برچسب‌های v1 ← v2 برای ممیزی و تأیید کاربر (هیچ آزمونی اجرا نمی‌شود؛ هیچ فایل برچسبی نوشته نمی‌شود).
   اجرا: node tests/nlu-regress/tools/translate-report.js [خروجی.md] */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const T = require('../lib/label-v1-to-v2.js'), D = path.join(__dirname, '..');
const sets = { real: require(D + '/cases/real-35.js'), families: require(D + '/cases/families.js'), multiturn: require(D + '/cases/multiturn.js'), multiturn_c: require(D + '/cases/multiturn-c.js') };
const ind = (() => { const inb = JSON.parse(fs.readFileSync(D + '/independent/inbox.json', 'utf8')), lab = {}; JSON.parse(fs.readFileSync(D + '/independent/labels.json', 'utf8')).forEach((l) => { lab[l.id] = l; }); return inb.map((c) => ({ id: c.id, fam: 'independent', turns: c.turns.map((t, i) => Object.assign({ q: t.q }, lab[c.id].turns[i])) })); })();
const ho = JSON.parse(Buffer.from(fs.readFileSync(D + '/heldout/heldout.b64', 'utf8').trim(), 'base64').toString('utf8'));
const all = [].concat(...Object.keys(sets).map((k) => T.translateSet(k, sets[k])), T.translateSet('independent', ind));
const hid = T.translateSet('heldout', ho, { hidden: true });
const scored = all.filter((x) => x.v2), amb = scored.filter((x) => x.status === 'ambiguous'), cert = scored.filter((x) => x.status === 'certain');
const hs = hid.filter((x) => x.v2);
const L = [];
L.push('# ترجمهٔ برچسب‌های v1 ← v2 (مرحلهٔ E1) — برای ممیزی و تأیید', '');
L.push('تولید ماشینی با `tests/nlu-regress/tools/translate-report.js` از `lib/label-v1-to-v2.js`. **هیچ فایل برچسبی (قفل‌شده یا نه) تغییر نکرده؛** ترجمه فقط در حافظه است. اثر انگشت مبدل: `' + crypto.createHash('sha256').update(fs.readFileSync(D + '/lib/label-v1-to-v2.js')).digest('hex').slice(0, 16) + '`.', '');
L.push('| مجموعه | نوبت امتیازدار | قطعی | مبهم (نیازمند تأیید) |', '|---|---|---|---|');
Object.keys(sets).concat(['independent']).forEach((k) => { const a = scored.filter((x) => x.source.set === k); L.push('| ' + k + ' | ' + a.length + ' | ' + a.filter((x) => x.status === 'certain').length + ' | ' + a.filter((x) => x.status === 'ambiguous').length + ' |'); });
L.push('| held-out (متن پنهان؛ فقط آمار) | ' + hs.length + ' | ' + hs.filter((x) => x.status === 'certain').length + ' | ' + hs.filter((x) => x.status === 'ambiguous').length + ' |', '');
const rc = {}; scored.forEach((x) => x.rules.forEach((r) => { const id = r.split(' ')[0]; rc[id] = (rc[id] || 0) + 1; }));
L.push('## قاعده‌های ترجمه و تعداد کاربرد', '', Object.keys(rc).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1))).map((k) => '`' + k + '`×' + rc[k]).join('، '), '');
L.push('## موارد مبهم — نیازمند تصمیم شما (تا تأیید، هیچ آزمونی با این‌ها اجرا نمی‌شود)', '');
amb.forEach((x, i) => {
  L.push('### م' + (i + 1) + '. ' + x.source.set + ' / ' + x.source.case + ' / نوبت ' + x.source.turn + ': «' + x.q + '»');
  L.push('- برچسب اصلی v1: `' + JSON.stringify(x.v1) + '`');
  x.ambiguity.forEach((a) => { L.push('- علت: ' + a.reason); a.candidates.forEach((c, j) => L.push('  - گزینهٔ ' + (j + 1) + ': `' + JSON.stringify(c) + '`')); });
  L.push('- ترجمهٔ پیش‌فرض مبدل (گزینهٔ ۱): `' + JSON.stringify(x.v2) + '`', '');
});
L.push('## ترجمه‌های قطعی (قابل ردیابی به برچسب اصلی)', '', '| مجموعه/مورد/نوبت | پیام | v1 | v2 | قاعده‌ها |', '|---|---|---|---|---|');
cert.forEach((x) => L.push('| ' + x.source.set + '/' + x.source.case + '/' + x.source.turn + ' | ' + String(x.q).replace(/\|/g, '/') + ' | `' + JSON.stringify(x.v1).replace(/\|/g, '/') + '` | `' + JSON.stringify(x.v2).replace(/\|/g, '/') + '` | ' + x.rules.map((r) => r.split(' ')[0]).join(' ') + ' |'));
L.push('', '## held-out', '', 'متن‌ها پنهان‌اند؛ پس موارد مبهمِ آن (' + hs.filter((x) => x.status === 'ambiguous').length + ') نمی‌تواند بی نمایش متن تأیید شود. پیشنهاد: held-out در سنجش v2 فقط با ترجمه‌های قطعی‌اش اجرا شود و موارد مبهمش «سنجیده‌نشده» گزارش شوند؛ یا شما اجازهٔ نمایش همان چند مورد را بدهید.');
const OUT = process.argv[2] || path.join(D, '..', '..', 'docs', 'assistant-nlu', 'stage-E1-label-translation-fa.md');
fs.writeFileSync(OUT, L.join('\n') + '\n');
console.log(JSON.stringify({ scored: scored.length, certain: cert.length, ambiguous: amb.length, heldout: hs.length, heldout_ambiguous: hs.filter((x) => x.status === 'ambiguous').length }));
