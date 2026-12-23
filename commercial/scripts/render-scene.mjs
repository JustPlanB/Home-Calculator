// استیل‌های صحنهٔ اتاق → docs/scene/*.png (پیش‌نمایش نرم‌افزاری؛ نه رندر نهایی). اجرا: PW=… node scripts/render-scene.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'docs/scene');
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } const t = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary' }[path.extname(p)] || 'application/octet-stream'; s.writeHead(200, { 'content-type': t }); fs.createReadStream(p).pipe(s); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const s of (process.argv[2] || 'wide,human,claude,cat,top').split(',')) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/preview3d/scene.html?s=${s}${process.env.SUB && s === 'wide' ? '&sub=' + encodeURIComponent(process.env.SUB) : ''}`); await p.waitForFunction('window.__ready===true', null, { timeout: 120000 }).catch(() => {});
  await p.screenshot({ path: path.join(OUT, s + '.png') }); console.log(s, errs.slice(0, 2)); await p.close();
}
await b.close(); srv.close();
