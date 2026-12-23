// بررسی محیط: نود، ffmpeg، کروم، GPU. هیچ رندر سه‌بعدی‌ای اجرا نمی‌کند و پرچم SwiftShader نمی‌دهد.
const { execSync } = require('child_process');
const os = require('os');
const sh = (c) => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return null; } };
const enc = sh('ffmpeg -hide_banner -encoders') || '';
const r = {
  node: process.version,
  nodeOk: +process.versions.node.split('.')[0] >= 22,
  ffmpeg: (sh('ffmpeg -version') || '').split('\n')[0] || null,
  ffprobe: !!sh('ffprobe -version'),
  x264: /libx264/.test(enc), aac: /\baac\b/.test(enc),
  chrome: process.env.CHROME_PATH || sh('command -v google-chrome || command -v chromium || command -v chromium-browser'),
  cpus: os.cpus().length, ramGB: +(os.totalmem() / 2 ** 30).toFixed(1),
  diskFree: (sh('df -h . | tail -1') || '').split(/\s+/)[3] || null,
};
import('./gpu-probe.mjs').then(async ({ probe }) => {
  r.gpu = await probe();
  console.log(JSON.stringify(r, null, 2));
  const tools = r.nodeOk && r.ffmpeg && r.ffprobe && r.x264 && r.aac && r.chrome;
  console.log(tools ? '✓ ابزارها آماده‌اند' : '✗ ابزار ناقص');
  console.log(r.gpu.ok ? '✓ GPU واقعی: رندر ممکن' : '✗ GPU واقعی نیست: فقط توسعه/تست سبک؛ رندر سه‌بعدی ممنوع');
});
