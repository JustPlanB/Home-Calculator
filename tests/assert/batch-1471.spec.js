// ۱.۴.۶۷ — اسم تازه Qero در پوشهٔ پشتیبان، نام فایل‌ها و فایل نصب؛ پشتیبان‌های قدیمی (HesabKetab / hesab-*) همچنان خوانده می‌شوند
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let failed = 0, passed = 0;
function ok(c, m) { if (c) { passed++; console.log('  ✓ ' + m); } else { failed++; console.log('  ✗ ' + m); } }
const java = fs.readFileSync(path.join(ROOT, 'android-src', 'NativeFileExportPlugin.java'), 'utf8');
const upd = fs.readFileSync(path.join(ROOT, 'android-src', 'HkUpdaterPlugin.java'), 'utf8');
const js = fs.readFileSync(path.join(ROOT, 'src/js/03b-auto-enc-row-html.js'), 'utf8');
const pdf = fs.readFileSync(path.join(ROOT, 'src/js/04a-pdf.js'), 'utf8');
ok(/AUTO_DIR="Qero"/.test(java) && /LEGACY_DIR="HesabKetab"/.test(java), 'پوشهٔ پشتیبان خودکار Qero است و پوشهٔ قدیمی فقط برای خواندن نگه داشته شده');
ok(/RELATIVE_PATH,autoRel\(\)/.test(java) && !/RELATIVE_PATH,legacyRel\(\)/.test(java), 'نوشتن فقط در پوشهٔ تازه');
ok((java.match(/legacyRel\(\)/g) || []).length >= 5, 'فهرست، خواندن، پیدا کردن و حذف پوشهٔ قدیمی را هم می‌بینند');
ok(/\(hesab\|qero\)-\(auto\|safety\|latest\)/.test(java), 'نام فایل پشتیبان تازه (qero-) و قدیمی (hesab-) هر دو مجازند');
ok(/'qero-auto-'/.test(js) && /'qero-safety-'/.test(js) && /'qero-latest-'/.test(js) && /'qero-backup-'/.test(js), 'پشتیبان‌های تازه با نام qero- ساخته می‌شوند');
ok(/\(\?:hesab\|qero\)-auto-/.test(js) && /\(\?:hesab\|qero\)-latest-/.test(js), 'خواندن و هرس هر دو پیشوند را می‌شناسند');
ok(/'qero-' \+ currentYear/.test(pdf) && !/'hesab-' \+ currentYear/.test(pdf), 'نام خروجی PDF و اکسل Qero است');
ok(/"qero\.apk"/.test(upd) && !/hesab-ketab\.apk/.test(upd), 'فایل نصب دانلودشده qero.apk است');
ok(!/HesabKetab/.test(js.replace(/\/\*[\s\S]*?\*\//g, '')), 'در متن‌های نمایشی پشتیبان اسم قدیمی نیست');
console.log(passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0);
