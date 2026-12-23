#!/usr/bin/env node
// بررسی WebGL و GPU واقعی (macOS / Windows / Linux). بدون وابستگی؛ Node 22+، Chrome یا Edge.
// فقط یک بوم WebGL می‌سازد و GPU را می‌خواند. هیچ صحنه‌ای رندر نمی‌کند.
// خروجی: کد ۰ فقط اگر GPU واقعی باشد؛ ۲ اگر رندر نرم‌افزاری (SwiftShader/…) باشد؛ ۱ برای خطای دیگر.
// طبق Skill: هرگز پرچم SwiftShader نمی‌دهیم و با رندر نرم‌افزاری رندر سه‌بعدی کامل شروع نمی‌کنیم.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const CHROME = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
].find((p) => fs.existsSync(p));
const ANGLE = process.platform === 'win32' ? 'd3d11' : process.platform === 'darwin' ? 'metal' : 'gl';
const SOFT = /swiftshader|software|basic render|llvmpipe|softpipe/i;

export async function probe({ port = 9460 } = {}) {
  if (!CHROME) return { ok: false, code: 1, reason: 'Chrome/Edge پیدا نشد (CHROME_PATH را بدهید).' };
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'hk-gpu-'));
  const proc = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, '--headless=new', '--no-first-run',
    '--disable-extensions', '--mute-audio', '--window-size=400,400', '--use-gl=angle', `--use-angle=${ANGLE}`,
    '--ignore-gpu-blocklist', '--enable-gpu', 'about:blank'], { stdio: 'ignore' });
  const done = () => { try { proc.kill(); } catch {} setTimeout(() => fs.rmSync(udd, { recursive: true, force: true }), 500); };
  try {
    let list;
    for (let i = 0; i < 100 && !list?.length; i++) {
      try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { await new Promise((r) => setTimeout(r, 150)); }
    }
    if (!list?.length) return { ok: false, code: 1, reason: 'مرورگر بالا نیامد.' };
    const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    const r = await new Promise((res) => {
      ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id === 1) res(m.result); };
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { returnByValue: true, expression: `(() => {
        const g = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
        if (!g) return null; const e = g.getExtension('WEBGL_debug_renderer_info');
        return { renderer: e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '', vendor: e ? g.getParameter(e.UNMASKED_VENDOR_WEBGL) : '',
          version: g.getParameter(g.VERSION), maxTex: g.getParameter(g.MAX_TEXTURE_SIZE),
          halfFloatRT: !!g.getExtension('EXT_color_buffer_half_float') || !!g.getExtension('EXT_color_buffer_float'), samples: g.getParameter(g.MAX_SAMPLES) };
      })()` } }));
    });
    ws.close();
    const v = r?.result?.value;
    if (!v) return { ok: false, code: 2, reason: 'WebGL بدون رندر نرم‌افزاری در دسترس نیست (GPU واقعی ندارد)؛ رندر سه‌بعدی روی این ماشین ممنوع.' };
    const soft = !v.renderer || SOFT.test(v.renderer);
    return { ok: !soft, code: soft ? 2 : 0, info: v, platform: `${process.platform}/${os.arch()}`, angle: ANGLE,
      reason: soft ? 'رندر نرم‌افزاری است؛ رندر سه‌بعدی کامل روی این ماشین ممنوع.' : 'GPU واقعی.' };
  } finally { done(); }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = await probe();
  console.log(JSON.stringify(r, null, 2));
  console.log(r.ok ? '✓ GPU واقعی — رندر محلی مجاز است (پس از تأیید مالک).' : `✗ ${r.reason}`);
  process.exit(r.code);
}
