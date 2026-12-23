// بررسی خودکار حرکت (طبق اسکیل dev-claude-reel §8.2): پرش، تکان ناگهانی، شناور شدن/فرو رفتن، NaN. بدون رندر.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright'); const ROOT = path.resolve(import.meta.dirname, '..'), mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port, br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage({ viewport: { width: 270, height: 480 } });
pg.on('pageerror', (e) => console.log('خطای صفحه:', e.message));
await pg.goto(`http://127.0.0.1:${port}/preview3d/preview.html`); await pg.waitForFunction('window.__pose && window.setT', null, { timeout: 120000 });
const END = +process.env.END || 123.3, DT = 0.1, rows = [];
for (let t = 0; t < END; t += DT) rows.push({ t, p: await pg.evaluate((x) => window.__pose(x), t) });
const issues = [], keys = ['hu', 'hs', 'cl']; let nan = 0, n = 0;
for (let i = 1; i < rows.length - 1; i++) { const a = rows[i - 1].p, b = rows[i].p, c = rows[i + 1].p; if (!a || !b || !c || a.shot !== b.shot || b.shot !== c.shot) continue; n++;
  for (const k of keys) for (const nm of Object.keys(b[k] || {})) { const A = a[k]?.[nm], B = b[k][nm], C = c[k]?.[nm]; if (!A || !C) continue; if (B.some((v) => !isFinite(v))) { nan++; continue; }
    const d1 = Math.hypot(...B.map((v, j) => v - A[j])), d2 = Math.hypot(...C.map((v, j) => v - B[j])); const tele = Math.max(d1, d2);
    if (tele > .45 && !(rows[i].p.cam === 'pan')) issues.push({ t: +rows[i].t.toFixed(1), shot: b.shot, part: k + '.' + nm, jump: +tele.toFixed(2) }); } }
// زمین: پایین‌ترین نقطهٔ آدم نشسته (صندلی/پا) نباید زیر کف برود
const under = rows.filter((r) => r.p?.huBox && r.p.huBox[0][1] < -0.03).map((r) => r.t.toFixed(1));
console.log(JSON.stringify({ نمونه: n, NaN: nan, پرش‌ها: issues.length, زیرکف: under.length }, null, 1)); console.log(issues.slice(0, 40).map((x) => `${x.t}s ${x.shot} ${x.part} جابه‌جایی ${x.jump}`).join('\n')); fs.writeFileSync(path.join(process.env.OUT || '.', 'motion-check.json'), JSON.stringify({ issues, under }, null, 1));
await br.close(); srv.close();
