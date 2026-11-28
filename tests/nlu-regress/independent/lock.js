#!/usr/bin/env node
'use strict';
/* قفل آزمون مستقل: پس از آنکه جمله‌های کاربر (inbox.json) و برچسب معنایی‌شان (labels.json) نوشته شد و پیش از هر اجرای موتور.
   اجرا: node tests/nlu-regress/independent/lock.js  ← LOCK.json (sha256 هر دو فایل). اگر first_run.json هست، قفل تازه ممنوع است. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), D = process.env.HK_INDEP_DIR ? path.resolve(process.env.HK_INDEP_DIR) : __dirname;   /* HK_INDEP_DIR فقط برای آزمودن خودِ این زیرساخت در پوشهٔ موقت */
if (fs.existsSync(path.join(D, 'first_run.json'))) { console.error('اجرای نخست ثبت شده؛ این مجموعه دیگر قفل‌شدنی نیست. برای جمله‌های تازه، دستهٔ تازه بساز.'); process.exit(1); }
const inbox = JSON.parse(fs.readFileSync(path.join(D, 'inbox.json'), 'utf8')), labels = JSON.parse(fs.readFileSync(path.join(D, 'labels.json'), 'utf8'));
const byId = {}; labels.forEach((l) => { byId[l.id] = l; });
const ACT = /^(query|chat|meta|refuse|ask)$/;
const miss = inbox.filter((c) => !byId[c.id] || byId[c.id].turns.length !== c.turns.length || byId[c.id].turns.some((t, i) => !(t.e === null && i < c.turns.length - 1) && !(t.e && ACT.test(t.e.act))) || c.turns.some((t) => !t.q));
if (!inbox.length || miss.length) { console.error(!inbox.length ? 'inbox خالی است.' : 'برچسب ناقص: ' + miss.map((c) => c.id).join('، ')); process.exit(1); }
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(D, f))).digest('hex');
fs.writeFileSync(path.join(D, 'LOCK.json'), JSON.stringify({ locked_at: new Date().toISOString(), cases: inbox.length, inbox_sha256: sha('inbox.json'), labels_sha256: sha('labels.json') }, null, 1) + '\n');
console.log('قفل شد: ' + inbox.length + ' مورد');
