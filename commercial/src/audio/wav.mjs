import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
export const SR = 44100;
// نوشتن WAV اعشاری ۳۲بیتی (فرمت ۳)؛ ch کانال، data = Float32Array‌ها (هر کانال یکی)
export function writeWav(file, chans) {
  const n = chans[0].length, ch = chans.length, buf = Buffer.alloc(44 + n * ch * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * ch * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(3, 20); buf.writeUInt16LE(ch, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * ch * 4, 28); buf.writeUInt16LE(ch * 4, 32); buf.writeUInt16LE(32, 34); buf.write('data', 36); buf.writeUInt32LE(n * ch * 4, 40);
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) buf.writeFloatLE(chans[c][i], 44 + (i * ch + c) * 4);
  fs.writeFileSync(file, buf);
}
// خواندن هر فایل صوتی با ffmpeg به Float32 (ch کانال)
export function readAudio(file, ch = 1) {
  const raw = execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-i', file, '-f', 'f32le', '-ac', String(ch), '-ar', String(SR), '-'], { maxBuffer: 1 << 30 });
  const f = new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4)), n = Math.floor(f.length / ch), out = [];
  for (let c = 0; c < ch; c++) { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f[i * ch + c]; out.push(a); }
  return out;
}
export const dB = (x) => 20 * Math.log10(Math.max(x, 1e-9));
export const fromDb = (d) => Math.pow(10, d / 20);
