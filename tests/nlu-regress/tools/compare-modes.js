#!/usr/bin/env node
'use strict';
/* ۱.۴.۵۴: مقایسهٔ نوبت‌به‌نوبت «کلید خاموش (Legacy)» و «کلید روشن (موتور جدید)» از دو خروجی run.js.
   اجرا: node compare-modes.js off.json on.json [--list-all]
   هر نوبت: هر دو درست | فقط Legacy درست | فقط موتور جدید درست | هر دو نادرست. نوبت‌های held-out فقط شمارش می‌شوند (متنشان چاپ نمی‌شود). */
const fs = require('fs');
const [offF, onF] = process.argv.slice(2), off = JSON.parse(fs.readFileSync(offF, 'utf8')), on = JSON.parse(fs.readFileSync(onF, 'utf8'));
const key = (c) => c.set + '|' + c.case + '|' + c.turn, idx = (r) => { const m = {}; (r.cases || []).forEach((c) => { m[key(c)] = c; }); return m; };
const A = idx(off), B = idx(on), sets = {}, rows = [];
Object.keys(A).forEach((k) => {
  const a = A[k], b = B[k]; if (!b) return;
  const cls = a.pass && b.pass ? 'both_ok' : a.pass ? 'legacy_only' : b.pass ? 'new_only' : 'both_bad';
  (sets[a.set] = sets[a.set] || { both_ok: 0, legacy_only: 0, new_only: 0, both_bad: 0, n: 0 })[cls]++; sets[a.set].n++;
  rows.push({ set: a.set, id: a.case + '#' + a.turn, cls, q: a.q, why_old: a.why, why_new: b.why });
});
console.log('| مجموعه | نوبت | هر دو درست | فقط Legacy درست | فقط موتور جدید درست | هر دو نادرست |\n|---|---|---|---|---|---|');
let T = { both_ok: 0, legacy_only: 0, new_only: 0, both_bad: 0, n: 0 };
Object.keys(sets).forEach((s) => { const v = sets[s]; Object.keys(T).forEach((k) => { T[k] += v[k]; }); console.log('| ' + s + ' | ' + v.n + ' | ' + v.both_ok + ' | ' + v.legacy_only + ' | ' + v.new_only + ' | ' + v.both_bad + ' |'); });
console.log('| **جمع** | ' + T.n + ' | ' + T.both_ok + ' | ' + T.legacy_only + ' | ' + T.new_only + ' | ' + T.both_bad + ' |');
console.log('\nخراب‌شده‌ها (فقط Legacy درست):');
rows.filter((r) => r.cls === 'legacy_only').forEach((r) => console.log('- ' + r.set + ' ' + r.id + (r.q ? ' «' + r.q + '»' : ' (متن پنهان)') + ' ← ' + (r.why_new || []).join('، ')));
if (process.argv.includes('--list-all')) { console.log('\nهمهٔ نوبت‌ها:'); rows.forEach((r) => console.log(r.cls + ' ' + r.set + ' ' + r.id + (r.q ? ' «' + r.q + '»' : ''))); }
