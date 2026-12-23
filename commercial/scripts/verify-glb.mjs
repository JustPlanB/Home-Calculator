// بررسی بارگذاری GLBها در Three.js (پیش‌نمایش نرم‌افزاری). خروجی: docs/models3d-blender/glb-threejs.png
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const ROOT = path.resolve(import.meta.dirname, '..');
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } const t = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary' }[path.extname(p)] || 'application/octet-stream'; s.writeHead(200, { 'content-type': t }); fs.createReadStream(p).pipe(s); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${srv.address().port}/preview3d/glb.html`); await p.waitForFunction('window.__ready===true', null, { timeout: 60000 }).catch(() => {});
console.log('meshes', await p.evaluate('window.__info'), 'errors', errs);
await p.screenshot({ path: path.join(ROOT, 'docs/models3d-blender/glb-threejs.png') }); await b.close(); srv.close();
