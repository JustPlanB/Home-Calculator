// رندر سبک نماهای کانسپت (SVG→PNG) و ورق مرور؛ نه رندر سه‌بعدی. اجرا: NODE_PATH=$(npm root -g) node scripts/render-concept.mjs
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/concept/shots');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
const names = fs.readdirSync(D).filter((x) => x.endsWith('.svg')).sort();
for (const n of names) { await p.goto('file://' + path.join(D, n)); await p.screenshot({ path: path.join(D, n.replace('.svg', '.png')) }); }
const sheet = await b.newPage({ viewport: { width: 1620, height: 2880 } });
const html = path.join(D, '_sheet.html'); fs.writeFileSync(html, `<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(3,540px);gap:0">${names.map((n) => `<img src="file://${path.join(D, n.replace('.svg', '.png'))}" width="540" height="960">`).join('')}</body>`);
await sheet.goto('file://' + html); await sheet.waitForTimeout(500); await sheet.screenshot({ path: path.join(D, '_contact-sheet.png') });
await b.close(); fs.unlinkSync(html); console.log('✓', names.length, 'نما + _contact-sheet.png');
