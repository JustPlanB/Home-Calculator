// پیش‌نمایش ~۳۰ ثانیه (نرم‌افزاری/SwiftShader؛ فقط برای دیدن حرکت؛ رندر نهایی نیست). اجرا: PW=… node scripts/render-preview.mjs [--scale 540] [--from 0 --to N]
// فریم‌ها در renders/preview/frames، قابل ازسرگیری (فریم موجود دوباره ساخته نمی‌شود). سپس ffmpeg → renders/preview/preview.mp4
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const ROOT = path.resolve(import.meta.dirname, '..'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
import { SHOTS } from '../src/timeline/storyboard.mjs';
const W = arg('scale', 540), FPS = 30, TOT = SHOTS.at(-1).t1, P3 = SHOTS.find((x) => x.id === 'S14').t0, P3e = SHOTS.filter((x) => x.part === 3).at(-1).t1, P5 = SHOTS.find((x) => x.part === 5).t0, FULL = process.argv.includes('--full'), SEG = FULL ? [[0, TOT]] : [[P3, P3e], [P5, TOT]]; // بخش ۳ + پایان
const times = []; for (const [a, b] of SEG) for (let t = a; t < b - 1e-9; t += 1 / FPS) times.push(+t.toFixed(4));
const DIR = FULL ? 'renders/full' : 'renders/preview', OUT = path.join(ROOT, DIR, 'frames'); fs.mkdirSync(OUT, { recursive: true });
const from = arg('from', 0), to = Math.min(arg('to', times.length), times.length);
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p)) { s.writeHead(404); return s.end(); } const e = path.extname(p); s.writeHead(200, { 'content-type': { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' }[e] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.on('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: W, height: Math.round(W * 16 / 9) } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/preview3d/preview.html?w=${W}`); await p.waitForFunction('window.__ready', null, { timeout: 180000 });
let n = 0; const t0 = Date.now();
for (let i = from; i < to; i++) { const f = path.join(OUT, String(i).padStart(5, '0') + '.jpg'); if (fs.existsSync(f)) continue; await p.evaluate((t) => window.setT(t), times[i]); await p.screenshot({ path: f, type: 'jpeg', quality: 82 }); if (++n % 30 === 0) console.log(i, ((Date.now() - t0) / n / 1000).toFixed(2), 's/frame'); }
await b.close(); srv.close();
if (to === times.length && fs.readdirSync(OUT).length === times.length) { execFileSync('ffmpeg', ['-y', '-framerate', String(FPS), '-i', path.join(OUT, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', path.join(ROOT, DIR, FULL ? 'full_silent.mp4' : 'preview_silent.mp4')], { stdio: 'ignore' });
  const music = path.join(ROOT, 'assets/music/theme.m4a'), out = path.join(ROOT, DIR, FULL ? 'full.mp4' : 'preview.mp4'), sil = path.join(ROOT, DIR, FULL ? 'full_silent.mp4' : 'preview_silent.mp4');
  if (FULL && fs.existsSync(music)) execFileSync('ffmpeg', ['-y', '-i', sil, '-i', music, '-c:v', 'copy', '-c:a', 'aac', '-shortest', out], { stdio: 'ignore' }); else fs.copyFileSync(sil, out); console.log('MP4 OK', times.length, 'frames'); }
