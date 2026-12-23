// اجزای مشترک کانسپت (SVG دوبعدی، سبک کم‌چندوجهی). همهٔ نماها از همین اجزا ساخته می‌شوند تا یک‌دست بمانند.
// قواعد: رنگ‌های اپ ثابت (CLAUDE.md اپ)؛ Claude نارنجی؛ گربه سفید با چشم راست آبی/چپ زرد؛ انسان سر مربعی با کلاه‌موی چتری.
export const C = {
  skin: '#f0b48a', skinS: '#d9966c', skinH: '#ffd2a8', hair: '#2b2023', hairH: '#4a3b40',
  or: '#e5773f', orS: '#bf4f2a', orT: '#f2a37a', orD: '#9a3a1e',
  jacket: '#7a7e90', jacketS: '#5a5e72', jacketH: '#9a9eb2',
  blue: '#08b5f5', inc: '#9ee858', exp: '#ff6b4a', warn: '#ff9f0a',
};
export const f = (n) => +n.toFixed(1);
export const g = (x, y, s, inner, extra = '') => `<g transform="translate(${f(x)},${f(y)}) scale(${s})" ${extra}>${inner}</g>`;

export const defs = `<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#15162b"/><stop offset=".6" stop-color="#1c2040"/><stop offset="1" stop-color="#232853"/></linearGradient>
  <radialGradient id="warm" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffc58a" stop-opacity=".62"/><stop offset=".5" stop-color="#ff9f6a" stop-opacity=".2"/><stop offset="1" stop-color="#ff9f6a" stop-opacity="0"/></radialGradient>
  <radialGradient id="lap" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#08b5f5" stop-opacity=".45"/><stop offset="1" stop-color="#08b5f5" stop-opacity="0"/></radialGradient>
  <radialGradient id="vig" cx=".5" cy=".48" r=".78"><stop offset=".5" stop-color="#0a0820" stop-opacity="0"/><stop offset="1" stop-color="#0a0820" stop-opacity=".72"/></radialGradient>
  <filter id="b3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="b6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="b16" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="b40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
  <filter id="dof" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 0"/></filter>
  <filter id="sat" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="1.08"/></filter>
  <clipPath id="faceClip"><path d="M-76,-172 H76 V-24 H-76 Z"/></clipPath>
  <style>@font-face{font-family:"Vazirmatn";font-weight:600;src:url("../../../assets/fonts/app-vazirmatn-600.woff2") format("woff2");}</style>
</defs>`;

// ── پس‌زمینهٔ اتاق (شب نیلی، تیره و کم‌اشباع) ──
export function room({ clock = true, bokeh = true } = {}) {
  return `<rect width="1080" height="1920" fill="#14152a"/>
  <g filter="url(#dof)">
    <rect x="250" y="40" width="860" height="880" fill="url(#sky)"/>
    <rect x="640" y="40" width="40" height="880" fill="#2a2540"/><rect x="250" y="440" width="860" height="30" fill="#2a2540"/>
    <rect x="236" y="30" width="28" height="900" fill="#221d38"/><rect x="236" y="900" width="880" height="34" fill="#221d38"/>
    <rect x="0" y="0" width="250" height="1400" fill="#1a1930"/>
    ${clock ? `<circle cx="125" cy="400" r="74" fill="#b9a88f" stroke="#2f2540" stroke-width="12"/><path d="M125 400 L125 350" stroke="#241d38" stroke-width="8" stroke-linecap="round"/><path d="M125 400 L172 424" stroke="#241d38" stroke-width="6" stroke-linecap="round"/><circle cx="125" cy="400" r="6" fill="#241d38"/>` : ''}
    <rect x="0" y="900" width="1080" height="1100" fill="#16172d"/>
    <g fill="#ffd9a0" opacity=".7" filter="url(#b6)"><circle cx="340" cy="820" r="7"/><circle cx="420" cy="840" r="9"/><circle cx="560" cy="815" r="6"/><circle cx="780" cy="835" r="8"/><circle cx="930" cy="818" r="7"/></g>
  </g>
  ${bokeh ? `<g filter="url(#b16)" style="mix-blend-mode:screen">
    <circle cx="70" cy="130" r="58" fill="#ffd79a" opacity=".8"/><circle cx="215" cy="205" r="50" fill="#ffcf8a" opacity=".75"/><circle cx="360" cy="150" r="66" fill="#ffe6b8" opacity=".85"/>
    <circle cx="515" cy="235" r="46" fill="#ffcf8a" opacity=".7"/><circle cx="650" cy="150" r="64" fill="#ffd79a" opacity=".82"/><circle cx="800" cy="225" r="50" fill="#ffc783" opacity=".72"/>
    <circle cx="950" cy="140" r="70" fill="#ffe0aa" opacity=".85"/><circle cx="1050" cy="250" r="44" fill="#ffcf8a" opacity=".65"/></g>` : ''}`;
}
export const grade = `<rect width="1080" height="1920" fill="#222645" style="mix-blend-mode:multiply" opacity=".1"/>
  <rect width="1080" height="1920" fill="url(#vig)"/><rect width="1080" height="1920" filter="url(#grain)" opacity=".07"/>`;

// زیرنویس نمونه: عرض ≈ ۹۴۰ از ۱۰۸۰ (حاشیهٔ ۷۰)؛ خط‌شکنی طبق build-timeline (۳۸ نویسه در خط)
export function sub(lines, y = 650, size = 52) {
  return `<g text-anchor="middle" font-family="Vazirmatn, sans-serif" font-size="${size}" font-weight="600" fill="#f4f1ff" style="paint-order:stroke" stroke="#0a0820" stroke-opacity=".55" stroke-width="6">
    ${lines.map((t, i) => `<text x="540" y="${y + i * (size + 14)}">${t}</text>`).join('')}</g>`;
}
export const label = (t, y = 1860) => `<text x="540" y="${y}" text-anchor="middle" font-family="Vazirmatn, sans-serif" font-size="30" fill="#9aa0c8" opacity=".8">${t}</text>`;

// ── Claude: آجر نارنجی لگویی با استاد، چشم مستطیلی، دست‌های بلوکی، ۴ پا. مبدأ = گوشهٔ بالا-چپ نمای جلو ──
export function claude({ arm = 'wave', blink = 0 } = {}) {
  const { or, orS, orT, orD } = C;
  const stud = (u, v) => { const x = u * 390 + v * 60, y = -v * 48; return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="22" ry="9" fill="${orS}"/><rect x="${f(x - 22)}" y="${f(y - 14)}" width="44" height="14" fill="${or}"/><ellipse cx="${f(x)}" cy="${f(y - 14)}" rx="22" ry="9" fill="${orT}"/>`; };
  const studs = [0.3, 0.7].flatMap((v) => [0.14, 0.38, 0.62, 0.86].map((u) => stud(u, v))).join('');
  return `
  ${[36, 134, 232, 330].map((x, i) => `<rect x="${x}" y="218" width="66" height="60" fill="${i < 2 ? orS : or}"/><rect x="${x}" y="218" width="66" height="10" fill="${orT}"/>`).join('')}
  <polygon points="0,0 390,0 450,-48 60,-48" fill="${orT}"/>
  <polygon points="0,0 390,0 390,220 0,220" fill="${or}"/><polygon points="0,0 120,0 120,220 0,220" fill="${orS}"/>
  <polygon points="390,0 450,-48 450,172 390,220" fill="${orD}"/><polygon points="390,0 450,-48 450,-24 390,24" fill="#ffc08a"/>
  <rect x="64" y="55" width="30" height="${64 - blink * 56}" fill="#3a1a22"/><rect x="218" y="55" width="30" height="${64 - blink * 56}" fill="#3a1a22"/>
  ${arm === 'wave'
    ? `<polygon points="4,98 -70,80 -92,130 4,154" fill="${orS}"/><polygon points="4,98 -70,80 -64,68 4,84" fill="${orT}"/><polygon points="-140,68 -66,60 -60,136 -134,144" fill="${or}"/><polygon points="-140,68 -66,60 -64,76 -138,84" fill="${orT}"/><polygon points="-88,62 -60,136 -66,140 -94,66" fill="${orS}"/>`
    : `<rect x="-44" y="104" width="48" height="50" fill="${orS}"/><polygon points="-96,126 -30,122 -26,184 -92,190" fill="${or}"/><polygon points="-96,126 -30,122 -28,138 -94,142" fill="${orT}"/>`}
  <rect x="360" y="130" width="44" height="62" fill="${orS}"/><rect x="360" y="130" width="44" height="8" fill="${orT}"/>
  <polygon points="342,184 418,178 422,250 346,256" fill="${or}"/><polygon points="342,184 418,178 420,194 344,200" fill="${orT}"/><polygon points="398,179 422,250 410,252 388,180" fill="${orS}"/>`;
}

// ── گربهٔ پرشین سفید دراز کشیده روی بالشتک؛ چشم راست (چپِ بیننده) آبی، چشم چپ زرد ──
export function cushion() {
  const seg = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return `<line x1="0" y1="10" x2="${f(Math.cos(a) * 205)}" y2="${f(10 + Math.sin(a) * 50)}" stroke="#4d4486" stroke-width="2" opacity=".6"/>`; }).join('');
  return `<ellipse cx="0" cy="62" rx="232" ry="40" fill="#0a0b18" opacity=".55"/>
  <ellipse cx="0" cy="52" rx="214" ry="52" fill="#352e5e"/><rect x="-214" y="6" width="428" height="46" fill="#443b78"/><polygon points="-214,6 -150,6 -150,52 -214,52" fill="#3a3366"/><polygon points="150,6 214,6 214,52 150,52" fill="#5a4f94"/>
  <ellipse cx="0" cy="6" rx="214" ry="52" fill="#6a5fa5"/><ellipse cx="0" cy="10" rx="168" ry="36" fill="#5a508f"/>${seg}<ellipse cx="0" cy="6" rx="214" ry="52" fill="none" stroke="#8b80c4" stroke-width="3" opacity=".6"/>`;
}
export function cat({ blink = 0, tail = 0 } = {}) {
  const eyeY = -64, eh = 20 - blink * 16;
  return `${cushion()}
  <polygon points="-150,0 -176,-34 -150,-60 -80,-84 -20,-96 50,-96 120,-70 150,-30 140,10 120,24 -110,24" fill="#ecefF9"/>
  <polygon points="-150,0 -176,-34 -150,-60 -80,-84 -60,-20 -110,24" fill="#cfd3e6"/><polygon points="-20,-96 50,-96 120,-70 150,-30 40,-30" fill="#f9faff"/><polygon points="-60,-20 -80,-84 -20,-96 40,-30" fill="#e1e4f3"/>
  <polygon points="40,-30 150,-30 140,10 120,24 30,24" fill="#dde0f0"/>
  <path d="M-150,8 Q-210,${28 + tail} -190,52 Q-150,66 -106,34" stroke="#dfe2f0" stroke-width="30" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="0" y="6" width="46" height="26" rx="6" fill="#f4f5fc"/><rect x="0" y="6" width="14" height="26" fill="#cfd3e6"/><rect x="56" y="6" width="46" height="26" rx="6" fill="#ffffff"/><rect x="56" y="6" width="14" height="26" fill="#e1e4f3"/>
  <polygon points="2,-86 -2,-142 44,-104" fill="#e4e7f4"/><polygon points="6,-90 6,-128 34,-104" fill="#f2b8c6"/><polygon points="124,-86 128,-142 82,-104" fill="#f4f5fc"/><polygon points="120,-90 120,-128 92,-104" fill="#f5c3cf"/>
  <polygon points="-8,-60 6,-96 40,-112 86,-112 120,-96 134,-60 124,-14 90,2 36,2 2,-14" fill="#f4f5fc"/>
  <polygon points="63,-52 -8,-60 6,-96 40,-112" fill="#e1e4f3"/><polygon points="63,-52 40,-112 86,-112" fill="#fff"/><polygon points="63,-52 86,-112 120,-96 134,-60" fill="#fbfcff"/>
  <polygon points="63,-52 -8,-60 2,-14 36,2" fill="#cfd3e6"/><polygon points="63,-52 36,2 90,2" fill="#e9ebf6"/><polygon points="63,-52 90,2 124,-14 134,-60" fill="#eff1fa"/>
  <rect x="22" y="${eyeY}" width="26" height="${eh}" fill="#4aa8ff"/><rect x="78" y="${eyeY}" width="26" height="${eh}" fill="#f0b030"/>
  <rect x="31" y="${eyeY}" width="8" height="${eh}" fill="#12101e"/><rect x="87" y="${eyeY}" width="8" height="${eh}" fill="#12101e"/><rect x="24" y="${eyeY + 2}" width="6" height="6" fill="#fff"/><rect x="80" y="${eyeY + 2}" width="6" height="6" fill="#fff"/>
  <polygon points="52,-38 74,-38 63,-26" fill="#f0a3b4"/><path d="M63 -26 L63 -18 M50 -13 Q63 -8 63 -18 Q63 -8 76 -13" stroke="#a9a1c0" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M30,-30 L-14,-36 M30,-22 L-12,-18 M96,-30 L140,-36 M96,-22 L138,-18" stroke="#b9bed8" stroke-width="2" stroke-linecap="round"/>
  <polygon points="134,-60 156,-40 130,-28" fill="#f4f5fc"/><polygon points="-8,-60 -28,-40 -4,-26" fill="#d8dbed"/>
  <polygon points="124,-14 134,-60 120,-96 150,-30 140,10" fill="#ffd9b0" opacity=".25"/>`;
}

// ── لپ‌تاپ طوسی (پشت‌نما: درِ طوسی با لوگوی گرد) و تنظیمات میز شلوغ ──
export function laptop() {
  // مک‌بوک ۱۶:۱۰ از پشت: درِ نقره‌ای-طوسی با گوشهٔ گرد و لوگوی گرد؛ بدنهٔ نازک و پهن
  return `<rect x="0" y="0" width="320" height="200" rx="10" fill="#9aa0ac"/><rect x="0" y="0" width="320" height="22" rx="10" fill="#c4c9d3"/><rect x="0" y="0" width="46" height="200" rx="10" fill="#868c98"/><rect x="304" y="6" width="12" height="190" fill="#8a909c"/>
  <circle cx="160" cy="104" r="15" fill="#b4b9c4" stroke="#7a808c" stroke-width="3"/>
  <polygon points="-12,200 332,200 346,216 -26,216" fill="#b2b7c1"/><polygon points="-26,216 346,216 346,224 -26,224" fill="#6f7480"/><rect x="130" y="203" width="60" height="5" rx="2" fill="#8a909c"/>`;
}
export function deskProps() {
  const book = (x, y, w, h, c, d) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="5" fill="#ffffff" opacity=".25"/><rect x="${x + w - 8}" y="${y}" width="8" height="${h}" fill="${d}"/><rect x="${x + 8}" y="${y + h / 2 - 2}" width="${w - 26}" height="4" fill="#ffffff" opacity=".18"/>`;
  const receipt = (x, y, r) => `<g transform="translate(${x},${y}) rotate(${r})"><rect x="-26" y="-34" width="52" height="68" fill="#e8e2d8" stroke="#a89fb4" stroke-width="2"/><rect x="-16" y="-24" width="32" height="4" fill="#9a93aa"/><rect x="-16" y="-14" width="26" height="4" fill="#9a93aa"/><rect x="-16" y="-4" width="30" height="4" fill="#9a93aa"/></g>`;
  return `
  <!-- کتاب‌های روی هم -->
  ${book(20, 1186, 190, 30, '#7a4f78', '#5a3858')}${book(36, 1158, 166, 28, '#3f6f80', '#2c5260')}${book(26, 1132, 178, 26, '#c8a050', '#9a7a38')}
  <!-- کاکتوس/گلدان -->
  <rect x="236" y="1150" width="44" height="40" fill="#b8553a"/><rect x="236" y="1150" width="44" height="8" fill="#d9744f"/><rect x="246" y="1110" width="14" height="42" fill="#4f8a58"/><rect x="226" y="1124" width="14" height="10" fill="#4f8a58"/><rect x="226" y="1124" width="12" height="28" fill="#4f8a58"/><rect x="266" y="1118" width="14" height="34" fill="#4f8a58"/>
  <!-- ماشین‌حساب -->
  <polygon points="312,1170 410,1170 424,1226 298,1226" fill="#2c2f4a"/><polygon points="324,1180 400,1180 400,1198 324,1198" fill="#6fae6a"/><g fill="#6a6f9a"><rect x="322" y="1204" width="16" height="10"/><rect x="346" y="1204" width="16" height="10"/><rect x="370" y="1204" width="16" height="10"/></g>
  <!-- دفترچهٔ لکهٔ چای -->
  <polygon points="40,1226 210,1226 232,1250 18,1250" fill="#d8cdb8"/><ellipse cx="120" cy="1236" rx="26" ry="7" fill="#8a5a3a" opacity=".7"/>
  <!-- رسیدهای پراکنده -->
  ${receipt(470, 1210, -8)}${receipt(560, 1222, 14)}${receipt(1000, 1214, 6)}${receipt(1080, 1224, -18)}
  <!-- گوشی -->
  <rect x="640" y="1176" width="70" height="46" fill="#1b1c2c" stroke="#3b3e60" stroke-width="3"/><rect x="646" y="1182" width="58" height="34" fill="#233a5a"/><rect x="652" y="1190" width="34" height="5" fill="#08b5f5"/><rect x="652" y="1200" width="46" height="4" fill="#4a6a9a"/>
  <!-- هدفون -->
  <path d="M740 1226 Q744 1172 800 1170 Q856 1172 860 1226" stroke="#2c2f4a" stroke-width="10" fill="none"/><rect x="732" y="1206" width="22" height="34" fill="#3b3e60"/><rect x="846" y="1206" width="22" height="34" fill="#3b3e60"/>
  <!-- لیوان قهوه -->
  <polygon points="900,1150 960,1150 952,1220 908,1220" fill="#b8553a"/><polygon points="900,1150 960,1150 958,1165 902,1165" fill="#ffdca8"/><path d="M960 1166 Q986 1170 982 1192 Q978 1206 954 1204" stroke="#b8553a" stroke-width="8" fill="none"/>
  <!-- جامدادی + خودکار -->
  <rect x="1130" y="1160" width="44" height="60" fill="#3a3258"/><rect x="1136" y="1120" width="5" height="44" fill="#ff6b4a" transform="rotate(-10 1138 1160)"/><rect x="1150" y="1114" width="5" height="48" fill="#08b5f5"/><rect x="1162" y="1124" width="5" height="40" fill="#9ee858" transform="rotate(8 1164 1160)"/>
  <!-- چسب‌یادداشت -->
  <rect x="1190" y="1196" width="40" height="40" fill="#ffec0a" opacity=".9" transform="rotate(6 1210 1216)"/><rect x="1200" y="1208" width="22" height="3" fill="#a87a00" opacity=".7"/>`;
}
export const lampPost = `<ellipse cx="1180" cy="1130" rx="60" ry="14" fill="#2c2540"/><rect x="1172" y="900" width="16" height="230" fill="#3a3258"/>
  <polygon points="1120,870 1250,870 1230,930 1140,930" fill="#e7b25a"/><polygon points="1140,930 1230,930 1250,1000 1120,1000" fill="#ffd9a0" opacity=".55"/><ellipse cx="1180" cy="940" rx="320" ry="300" fill="url(#warm)"/>`;
export const desk = `<polygon points="-300,1130 1380,1130 1420,1250 -340,1250" fill="#6a4535"/><polygon points="-300,1130 1380,1130 1370,1148 -290,1148" fill="#8b5a3f"/><polygon points="-340,1250 1420,1250 1420,1335 -340,1335" fill="#4a2f2c"/>`;
export const wrap = (inner, { sat = true } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">${defs}<g ${sat ? 'filter="url(#sat)"' : ''}>${inner}</g></svg>`;

export { head, claw, limb, torso, human } from './person.mjs';
