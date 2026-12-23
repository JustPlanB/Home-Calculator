// فونت دقیقِ اپلیکیشن (وزیرمتن، وزن‌های ۶۰۰ و ۷۰۰ که در CSS اپ جاسازی شده) را بدون تغییر بیرون می‌کشد.
// فقط خواندنِ src/css اپ؛ هیچ فایلی در اپ تغییر نمی‌کند. خروجی: assets/fonts/app-vazirmatn-<وزن>.woff2
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), APP = path.resolve(R, '..');
let n = 0;
for (const f of ['src/css/01b-font-vazir.css', 'src/css/01c-font-vazir.css']) {
  const css = fs.readFileSync(path.join(APP, f), 'utf8');
  for (const m of css.matchAll(/font-weight:\s*(\d+)[\s\S]*?base64,([A-Za-z0-9+/=]+)\)/g)) {
    const buf = Buffer.from(m[2], 'base64'); if (buf.slice(0, 4).toString() !== 'wOF2') throw new Error('woff2 نیست: ' + f);
    const out = path.join(R, `assets/fonts/app-vazirmatn-${m[1]}.woff2`); fs.writeFileSync(out, buf); n++; console.log('✓', path.relative(R, out), buf.length, 'bytes');
  }
}
if (!n) throw new Error('فونتی پیدا نشد');
