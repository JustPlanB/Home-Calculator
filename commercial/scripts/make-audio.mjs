// زنجیرهٔ صدا به ترتیب (هر تغییر در فیلم‌نامه ⇒ همه از نو؛ جلوگیری از stems کهنه):
// صدا ← زمان‌بندی ← ویزم ← موسیقی ← میکس. بدون سرویس پولی؛ فقط eSpeak-NG و ffmpeg.
import { execFileSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import os from 'node:os';
try { os.setPriority(os.constants.priority.PRIORITY_LOW); } catch {}
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const s of ['src/audio/tts-local.mjs', 'src/timeline/build-timeline.mjs', 'src/characters/visemes-fa.mjs', 'src/audio/music.mjs', 'src/audio/mix.mjs']) {
  console.log('▶', s); console.log(execFileSync('node', [path.join(R, s)], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim());
}
