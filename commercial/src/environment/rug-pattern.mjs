// قالی «الهام‌گرفته از ساختار قالی پازیریک» (عکس مرجع مالک)، طراحی اصیل و کم‌چندضلعی:
// از بیرون به داخل: قاب مربع‌های ریز ← حاشیهٔ قرمز با سواران ← خط ← نوار ستاره‌های ماخراییِ ۸پر ← نوار سبز با گوزن‌ها ← مربع‌های ریز ← میدان قرمز با شبکهٔ ۴×۶ ستاره.
// قطعی (بدون تصادف). خروجی: رشتهٔ SVG یا <g>؛ در Three.js از روی بوم/Image به بافت تبدیل می‌شود. رنگ‌ها «برآورد چشمی» از عکس‌اند، اندازه‌گیری دقیق نیستند.
export const RUG = { w: 880, h: 960 };
export const PAL = { dark: '#1c1416', red: '#40307a', redD: '#291f5a', redL: '#5d46a0', green: '#3f8f9a', greenD: '#2c6b78', ochre: '#d9a441', cream: '#e8d5a8', navy: '#1a2158' };

const star8 = (cx, cy, r, a, b) => { // ستارهٔ ۸پر (صلیب + ضربدر) با دو مربع چرخیده
  const sq = (rot, rr, f) => `<rect x="${cx - rr}" y="${cy - rr}" width="${rr * 2}" height="${rr * 2}" fill="${f}" transform="rotate(${rot} ${cx} ${cy})"/>`;
  return sq(0, r * 0.62, a) + sq(45, r * 0.62, a) + sq(0, r * 0.28, b);
};
const cell = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PAL.redD}"/><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" fill="${PAL.red}"/>` + star8(x + w / 2, y + h / 2, Math.min(w, h) * 0.46, PAL.ochre, PAL.dark) + `<rect x="${x + w / 2 - 3}" y="${y + h / 2 - 3}" width="6" height="6" fill="${PAL.cream}"/>`;
const horse = (rider) => { // اسب بلوکی سبز + سوار (واحد ۶۰×۴۴، رو به راست)
  const g = PAL.green, d = PAL.greenD;
  return `<g><rect x="6" y="14" width="40" height="16" fill="${g}"/><polygon points="40,14 54,2 60,8 56,16 46,26" fill="${g}"/><rect x="52" y="0" width="9" height="6" fill="${d}"/>` +
    `<rect x="8" y="30" width="6" height="14" fill="${d}"/><rect x="18" y="30" width="6" height="14" fill="${d}"/><rect x="30" y="30" width="6" height="14" fill="${d}"/><rect x="40" y="30" width="6" height="14" fill="${d}"/><polygon points="6,14 0,22 6,24" fill="${d}"/>` +
    (rider ? `<rect x="22" y="-2" width="12" height="16" fill="${PAL.ochre}"/><rect x="24" y="-12" width="9" height="9" fill="${PAL.cream}"/><rect x="14" y="12" width="26" height="5" fill="${PAL.redD}"/>` : '') + `</g>`;
};
const deer = () => { const c = PAL.red, d = PAL.redD; // گوزن بلوکی قرمز (۵۶×۴۶، رو به راست)
  return `<g><rect x="6" y="16" width="34" height="14" fill="${c}"/><polygon points="36,16 46,4 52,8 50,18 42,22" fill="${c}"/><rect x="46" y="0" width="8" height="7" fill="${d}"/>` +
    `<path d="M44 2 L40 -8 M42 -2 L36 -6 M50 2 L54 -8 M52 -2 L58 -5" stroke="${d}" stroke-width="3" fill="none"/>` +
    `<rect x="8" y="30" width="5" height="14" fill="${d}"/><rect x="17" y="30" width="5" height="14" fill="${d}"/><rect x="28" y="30" width="5" height="14" fill="${d}"/><rect x="36" y="30" width="5" height="14" fill="${d}"/></g>`; };

// قرار دادن یک واحد تکرارشونده روی ضلع‌ها (ساعت‌گرد). band = {x,y,w,h} بیرونی؛ t = ضخامت؛ n = تعداد در ضلع افقی.
function unitsAlong(x, y, w, h, t, unit, uw, uh, gap) {
  // ضلع‌ها بدون گوشه (گوشه‌ها جدا با مربع ستاره پر می‌شوند)؛ ساعت‌گرد؛ پاهای واحد به سمت مرکز
  let s = ''; const place = (px, py, rot, len) => { const n = Math.max(1, Math.floor(len / (uw + gap))), step = len / n;
    for (let i = 0; i < n; i++) s += `<g transform="translate(${px} ${py}) rotate(${rot}) translate(${i * step + (step - uw) / 2} ${(t - uh) / 2})">${unit(i)}</g>`; };
  place(x + t, y, 0, w - 2 * t); place(x + w, y + t, 90, h - 2 * t); place(x + w - t, y + h, 180, w - 2 * t); place(x, y + h - t, 270, h - 2 * t);
  for (const [cx, cy] of [[x, y], [x + w - t, y], [x, y + h - t], [x + w - t, y + h - t]]) s += `<rect x="${cx}" y="${cy}" width="${t}" height="${t}" fill="${PAL.redD}"/>` + star8(cx + t / 2, cy + t / 2, t * 0.42, PAL.ochre, PAL.dark);
  return s;
}
export function rugGroup() {
  const { w, h } = RUG; let o = `<rect width="${w}" height="${h}" fill="${PAL.dark}"/>`;
  let i = 0; const band = (t, fill) => { o += `<rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" fill="${fill}"/>`; const rec = { x: i, y: i, w: w - 2 * i, h: h - 2 * i, t }; i += t; return rec; };
  const line = (t, f) => { o += `<rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" fill="${f}"/>`; i += t; };
  // ۱) قاب مربع‌های ریز
  let b = band(14, PAL.dark); o += unitsAlong(b.x, b.y, b.w - 0, b.h - 0, 14, () => `<rect width="9" height="9" fill="${PAL.redD}"/><rect x="2.5" y="2.5" width="4" height="4" fill="${PAL.ochre}"/>`, 9, 9, 5).replace(/translate\((\d+(?:\.\d+)?) (\d+(?:\.\d+)?)\) rotate/g, 'translate($1 $2) rotate');
  // ۲) حاشیهٔ قرمز با سواران
  b = band(72, PAL.red); o += unitsAlong(b.x, b.y, b.w, b.h, 72, (k) => horse(k % 2 === 0), 60, 46, 22);
  line(5, PAL.dark); line(4, PAL.cream);
  // ۳) نوار ستاره‌های ماخرایی
  b = band(42, PAL.ochre); o += unitsAlong(b.x, b.y, b.w, b.h, 42, () => star8(15, 15, 16, PAL.red, PAL.dark), 30, 30, 14);
  line(5, PAL.dark);
  // ۴) نوار سبز با گوزن‌ها
  b = band(64, PAL.green); o += unitsAlong(b.x, b.y, b.w, b.h, 64, () => deer(), 56, 46, 26);
  line(5, PAL.dark);
  // ۵) مربع‌های ریز
  b = band(24, PAL.redD); o += unitsAlong(b.x, b.y, b.w, b.h, 24, () => `<rect width="14" height="14" fill="${PAL.red}"/><rect x="4" y="4" width="6" height="6" fill="${PAL.cream}"/>`, 14, 14, 8);
  line(5, PAL.dark);
  // ۶) میدان: شبکهٔ ۴ ستون × ۶ ردیف
  const fx = i, fy = i, fw = w - 2 * i, fh = h - 2 * i; o += `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="${PAL.redD}"/>`;
  const cw = fw / 4, ch = fh / 6; for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) o += cell(fx + c * cw + 3, fy + r * ch + 3, cw - 6, ch - 6);
  return o;
}
export const rugSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${RUG.w} ${RUG.h}" width="${RUG.w}" height="${RUG.h}">${rugGroup()}</svg>`;
if (import.meta.url === `file://${process.argv[1]}`) { const fs = await import('node:fs'); fs.writeFileSync(new URL('../../docs/concept/rug-pazyryk-inspired.svg', import.meta.url), rugSvg()); console.log('rug svg written'); }
