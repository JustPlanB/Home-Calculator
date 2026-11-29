#!/usr/bin/env node
'use strict';
/* ۴.۱: بررسی «عدد در متن = oracle» برای دو نوع oracle که scorer زمان اجرا (lib/score.js) نمی‌شناسد و همیشه result=false می‌دهد
   (compare_by_tab و balance_all). scorer و برچسب‌ها و نتیجهٔ قبلی دست نمی‌خورد؛ این فقط یک سنجش جدا و فقط‌خواندنی روی خروجی run.js است.
   اجرا: node verify-unscored.js خروجی.json */
const fs = require('fs'), d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const fa = (s) => String(s).replace(/[0-9]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'[+c]), fm = (n) => fa(Math.abs(n).toLocaleString('en-US'));
let n = 0, ok = 0;
d.cases.forEach((c) => {
  const o = c.oracle; if (!o || !/^(compare_by_tab|balance_all)$/.test(o.kind)) return; n++;
  const t = String(c.text || '');
  let need = [];
  if (o.kind === 'compare_by_tab') need = [o.a.income, o.a.expense, o.b.income, o.b.expense]; else need = [o.value];
  const miss = need.filter((v) => t.indexOf(fm(v)) < 0), pass = !miss.length; if (pass) ok++;
  console.log((pass ? '✓ ' : '✗ ') + c.set + ' ' + c.case + '#' + c.turn + ' ' + o.kind + (pass ? '' : ' ناموجود: ' + miss.join(',')));
});
console.log('عدد متن = oracle: ' + ok + '/' + n);
process.exit(ok === n ? 0 : 1);
