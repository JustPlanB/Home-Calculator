// تصویرهای ثابت پیش‌نمایش مدل‌های ۳بعدی (برای تأیید). ⚠️ فقط پیش‌نمایش با رندر نرم‌افزاری؛ نه رندر نهایی.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'docs/models3d'); fs.mkdirSync(OUT, { recursive: true });
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); const p = f.endsWith('/') ? f + 'index.html' : f; if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(fs.readFileSync(p)); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.on('listening', r)); const port = srv.address().port;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const views = [['lineup', '', 1080, 1920], ['human', '', 900, 1400], ['human-back', 'ry=3.4', 900, 1400], ['head', '', 1000, 1000], ['head-profile', 'ry=1.4', 1000, 1000], ['claude', '', 1000, 900], ['cat', '', 1000, 800]];
for (const [name, extra, w, h] of views) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${port}/preview3d/index.html?v=${name.split('-')[0]}&w=${w}&h=${h}&${extra}`); await p.waitForFunction('window.__ready===true', null, { timeout: 60000 }).catch(() => {});
  await p.screenshot({ path: path.join(OUT, name + '.png') }); console.log(name, errs.slice(0, 2)); await p.close();
}
await b.close(); srv.close();
