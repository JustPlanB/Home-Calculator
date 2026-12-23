// ساخت نماهای کانسپت (۱۰۸۰×۱۹۲۰) در docs/concept/shots/*.svg از اجزای مشترک. اجرا: node src/concept/shots.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as K from './components.mjs';
import { headSide, headBack, torsoBack, torsoSide } from './person.mjs';
const { torso, C, g, room, grade, sub, label, human, claude, cat, laptop, desk, deskProps, lampPost, wrap, head, claw } = K;
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../docs/concept/shots'); fs.mkdirSync(OUT, { recursive: true });
const shots = {};
const stars = `<g filter="url(#b6)" fill="#ffeacc"><circle cx="130" cy="290" r="12" opacity=".5"/><circle cx="450" cy="330" r="10" opacity=".45"/><circle cx="730" cy="310" r="14" opacity=".4"/><circle cx="880" cy="380" r="9" opacity=".45"/></g>`;
const holoCard = (x, y, w, h, c, rot, title) => `<g transform="translate(${x},${y}) rotate(${rot})"><rect x="0" y="0" width="${w}" height="${h}" rx="14" fill="#0f2a44" fill-opacity=".72" stroke="${C.blue}" stroke-width="3"/><rect x="18" y="18" width="${w * 0.45}" height="12" rx="6" fill="${c}"/><text x="${w - 18}" y="34" text-anchor="end" font-family="Vazirmatn" font-size="22" font-weight="600" fill="#bfe9ff">${title}</text>${[0.4, 0.65, 0.5, 0.8].map((k, i) => `<rect x="${18 + i * (w - 36) / 4}" y="${h - 22 - k * (h - 80)}" width="${(w - 36) / 4 - 10}" height="${k * (h - 80)}" fill="${[C.inc, C.exp, C.blue, C.warn][i]}" opacity=".9"/>`).join('')}</g>`;
const mug = (x, y, s = 1) => g(x, y, s, `<polygon points="0,0 70,0 62,84 8,84" fill="#b8553a"/><polygon points="0,0 70,0 68,18 2,18" fill="#ffdca8"/><path d="M70 22 Q104 28 98 58 Q92 76 62 72" stroke="#b8553a" stroke-width="10" fill="none"/><g filter="url(#b3)" stroke="#e8e8f8" stroke-width="5" fill="none" opacity=".55"><path d="M22 -10 Q10 -40 28 -62 Q40 -84 24 -104"/><path d="M48 -10 Q60 -38 44 -60 Q30 -80 46 -100"/></g>`);

// ۰۱ نمای باز: میز، آدم، Claude، گربه روی بالشتک
shots['01-wide-desk'] = wrap(`${room()}
  <g transform="translate(108,430) scale(.8)">
    <ellipse cx="520" cy="1010" rx="300" ry="230" fill="url(#lap)"/>
    <polygon points="-340,1335 1420,1335 1420,2200 -340,2200" fill="#15162b"/>
    ${g(320, 880, 1, human())}
    ${g(390, 920, .85, laptop())}${g(700, 870, 1, claude({ arm: 'wave' }))}
    ${desk.replace(/<polygon points="-300,1130/, '<polygon points="-300,1130')}
    ${deskProps()}
    ${lampPost}
    ${g(330, 1585, 1, cat())}
  </g>
  ${grade}${sub(['کلود، سه ساعته دنبال رسید قهوه‌م.'], 660)}`);
// دسک باید روی بدنهٔ آدم/لپ‌تاپ بیفتد؟ نه؛ میز پشت اشیا است. ترتیب بالا (بدن/لپ‌تاپ جلوتر از لبهٔ میز) را اصلاح می‌کنیم:
shots['01-wide-desk'] = wrap(`${room()}
  <g transform="translate(108,430) scale(.8)">
    <polygon points="-340,1335 1420,1335 1420,2200 -340,2200" fill="#15162b"/>
    ${g(300, 880, 1.12, human())}${g(740, 948, .7, claude({ arm: 'wave' }))}
    <ellipse cx="520" cy="1010" rx="300" ry="230" fill="url(#lap)"/>
    ${desk}${g(390, 920, .85, laptop())}
    ${deskProps()}${lampPost}
    ${g(330, 1620, .7, cat())}
  </g>
  ${grade}${sub(['کلود، سه ساعته دنبال رسید قهوه‌م.'], 660)}`);

// ۰۲ نمای نزدیک: توسعه‌دهنده پشت لپ‌تاپ، نور آبی روی صورت
shots['02-close-human'] = wrap(`${room({ clock: false })}
  <ellipse cx="540" cy="1250" rx="560" ry="460" fill="url(#lap)" filter="url(#b16)"/>
  ${g(540, 1180, 2.25, head({ look: -4, smile: 0.4 }))}
  ${g(540, 1180, 2.25, torso())}
  ${g(120, 1420, 2.75, laptop())}
  <rect x="0" y="1800" width="1080" height="120" fill="#4a2f2c"/>
  ${grade}${sub(['چرا یه اپ نمی‌سازی؟'], 560)}`);

// ۰۳ اینسرت ساعت ۲ بامداد
shots['03-insert-clock'] = wrap(`${room({ clock: false })}
  ${stars}
  <g filter="url(#dof)"><circle cx="540" cy="1000" r="330" fill="#b9a88f" stroke="#2f2540" stroke-width="26"/>
  ${Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return `<rect x="${540 + Math.sin(a) * 280 - 8}" y="${1000 - Math.cos(a) * 280 - 22}" width="16" height="44" fill="#241d38" transform="rotate(${i * 30} ${540 + Math.sin(a) * 280} ${1000 - Math.cos(a) * 280})"/>`; }).join('')}
  <path d="M540 1000 L540 730" stroke="#241d38" stroke-width="16" stroke-linecap="round"/><path d="M540 1000 L${540 + Math.sin(Math.PI / 3) * 190} ${1000 - Math.cos(Math.PI / 3) * 190}" stroke="#241d38" stroke-width="22" stroke-linecap="round"/><circle cx="540" cy="1000" r="16" fill="#241d38"/></g>
  <rect x="0" y="1560" width="1080" height="360" fill="#4a2f2c"/><polygon points="0,1560 1080,1560 1080,1590 0,1590" fill="#8b5a3f"/>
  ${mug(760, 1470, 1.5)}${g(190, 1640, 0.9, `<polygon points="0,0 50,-10 60,34 6,40" fill="#e8e2d8"/>`)}
  ${grade}${sub(['ساعت دوِ بامداده، می‌دونی؟'], 600)}`);

// ۰۴ اینسرت رسید: دست لگویی با رسید مچاله + دست بلوکی Claude
shots['04-insert-receipt'] = wrap(`${room({ clock: false, bokeh: true })}
  <rect x="0" y="1440" width="1080" height="480" fill="#4a2f2c"/><polygon points="0,1440 1080,1440 1080,1470 0,1470" fill="#8b5a3f"/>
  <ellipse cx="560" cy="1000" rx="520" ry="520" fill="url(#warm)" filter="url(#b16)"/>
  <g transform="translate(540,1010) rotate(-7)"><polygon points="-230,-330 210,-350 250,300 -200,340 -250,60" fill="#e8e2d8"/><polygon points="-230,-330 210,-350 214,-310 -222,-290" fill="#fff"/>
   ${[-250, -190, -130, -70, 0, 60, 120, 190].map((y, i) => `<rect x="-170" y="${y}" width="${[300, 200, 260, 160, 280, 220, 120, 240][i]}" height="14" fill="#9a93aa"/>`).join('')}
   <ellipse cx="90" cy="150" rx="88" ry="56" fill="#8a5a3a" opacity=".55"/><polygon points="-230,-330 -120,-120 -250,60" fill="#000" opacity=".06"/></g>
  ${claw(250, 1230, -30, 4.2)}${g(820, 1280, 1, `<polygon points="0,0 180,-30 200,120 20,150" fill="${C.or}"/><polygon points="0,0 180,-30 180,0 0,30" fill="${C.orT}"/><polygon points="120,-20 200,120 170,126 92,-14" fill="${C.orS}"/>`)}
  ${grade}${sub(['این یکی رسید کفشه.'], 600)}`);

// ۰۵ ساخت اپ: کارت‌های هولوگرامی بالای لپ‌تاپ، Claude و انسان تماشا می‌کنند
shots['05-building-holo'] = wrap(`${room()}
  <rect x="0" y="1470" width="1080" height="450" fill="#4a2f2c"/><polygon points="0,1470 1080,1470 1080,1500 0,1500" fill="#8b5a3f"/>
  <ellipse cx="540" cy="1250" rx="560" ry="500" fill="url(#lap)" filter="url(#b16)"/>
  ${holoCard(110, 800, 330, 250, C.inc, -6, 'درآمد')}${holoCard(620, 760, 330, 250, C.exp, 5, 'مخارج')}${holoCard(330, 1010, 420, 290, C.blue, 0, 'گزارش')}
  <g fill="${C.blue}" opacity=".8"><rect x="450" y="720" width="34" height="34" transform="rotate(20 467 737)"/><rect x="560" y="690" width="26" height="26" transform="rotate(-14 573 703)"/><rect x="700" y="1060" width="30" height="30" transform="rotate(32 715 1075)"/><rect x="250" y="1050" width="24" height="24" transform="rotate(-24 262 1062)"/></g>
  ${g(60, 1395, 0.65, claude({ arm: 'wave' }))}
  ${g(860, 1500, 1.0, human({ withLegs: true }))}
  ${g(380, 1500, 0.8, laptop())}
  ${grade}${sub(['بدون هیچ خطا. مشکوک‌ترین حالتِ ممکن.'], 560)}`);

// ۰۶ نمای نزدیک Claude
shots['06-close-claude'] = wrap(`${room({ clock: false })}
  <ellipse cx="900" cy="1100" rx="520" ry="520" fill="url(#warm)" filter="url(#b16)"/>
  <rect x="0" y="1560" width="1080" height="360" fill="#4a2f2c"/><polygon points="0,1560 1080,1560 1080,1595 0,1595" fill="#8b5a3f"/>
  ${g(210, 940, 1.55, claude({ arm: 'wave' }))}
  ${grade}${sub(['قهوه‌ت سرد شد، ولی ایده‌ت داغه.'], 580)}`);

// ۰۷ نمای نزدیک گربه
shots['07-close-cat'] = wrap(`${room({ clock: false })}
  <rect x="0" y="1480" width="1080" height="440" fill="#1b1a30"/>
  <ellipse cx="540" cy="1500" rx="500" ry="200" fill="url(#warm)" filter="url(#b16)" opacity=".5"/>
  ${g(540, 1330, 2.5, cat())}
  ${grade}${label('گربه — نگاه آرام، تکان دم و پلک؛ بدون زیرنویس', 1860)}`);

// ۰۸ نمای نمایش محصول: جای فیلم واقعی اپ + زیرنویس بالا
shots['08-showcase-slot'] = wrap(`${room({ clock: false })}
  <rect width="1080" height="1920" fill="#14152a" opacity=".55"/>
  <rect x="190" y="360" width="700" height="1500" rx="46" fill="#0b0c18" stroke="#2c3158" stroke-width="6"/>
  <rect x="212" y="382" width="656" height="1456" rx="32" fill="#10142a"/>
  <rect x="212" y="382" width="656" height="1456" rx="32" fill="none" stroke="${C.blue}" stroke-opacity=".5" stroke-width="2" stroke-dasharray="14 10"/>
  <ellipse cx="540" cy="1100" rx="420" ry="620" fill="url(#lap)" filter="url(#b40)" opacity=".5"/>
  <text x="540" y="1090" text-anchor="middle" font-family="Vazirmatn" font-size="44" font-weight="600" fill="#bcd2ff">جای فیلم واقعی اپ</text>
  <text x="540" y="1150" text-anchor="middle" font-family="Vazirmatn" font-size="30" fill="#8d96c4">هفت اسلات · پنجاه ثانیه · بدون تغییر رنگ</text>
  ${grade}${sub(['همه‌چی یه‌جا؛ هر خرج', 'سر جای خودش.'], 150, 50)}`, { sat: false });

// ۰۹ کارت پایانی

// ۱۰ شیت کارکتر: روبه‌رو (تمام‌قد)، سه‌چهارم چپ/راست، نیم‌رخ، پشت
{
  const lab = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Vazirmatn" font-size="34" font-weight="600" fill="#cfe3ff">${t}</text>`;
  const bust = (x, hd, tr, t) => `<g transform="translate(${x},1330)"><clipPath id="bc${x}"><rect x="-140" y="-230" width="280" height="420"/></clipPath><g clip-path="url(#bc${x})">${tr}${hd}</g></g>${lab(x, 1590, t)}`;
  shots['10-character-sheet'] = wrap(`<rect width="1080" height="1920" fill="#14152a"/><rect width="1080" height="1920" fill="url(#sky)" opacity=".5"/>
  ${g(540, 330, 1.35, human({ withLegs: true, receipt: false, armL: [-96, 210], armR: [96, 210] }))}${lab(540, 1040, 'روبه‌رو')}
  ${bust(150, head({ yaw: -1 }), `<g transform="scale(.9,1)">${torso()}</g>`, 'سه‌چهارم چپ')}
  ${bust(410, headSide(1), torsoSide(), 'نیم‌رخ')}
  ${bust(670, head({ yaw: 1 }), `<g transform="scale(.9,1)">${torso()}</g>`, 'سه‌چهارم راست')}
  ${bust(930, headBack(), torsoBack(), 'پشت')}
  ${grade}`);
}
shots['09-end-card'] = wrap(`${room({ clock: false })}
  <rect width="1080" height="1920" fill="#14152a" opacity=".5"/>
  <circle cx="540" cy="1000" r="170" fill="${C.blue}" opacity=".18" filter="url(#b40)"/>
  <rect x="400" y="860" width="280" height="280" rx="64" fill="#10142a" stroke="${C.blue}" stroke-width="8"/><text x="540" y="1030" text-anchor="middle" font-family="Vazirmatn" font-size="120" font-weight="600" fill="${C.blue}">ح‌ک</text>
  <text x="540" y="1240" text-anchor="middle" font-family="Vazirmatn" font-size="76" font-weight="600" fill="#f4f1ff">حساب‌کتاب</text>
  <text x="540" y="1320" text-anchor="middle" font-family="Vazirmatn" font-size="36" fill="#bcc4ee">هر خرج، سر جای خودش.</text>
  <text x="540" y="1380" text-anchor="middle" font-family="Vazirmatn" font-size="24" fill="#8d96c4">(لوگو و شعار موقت؛ منتظر تأیید مالک)</text>
  ${g(300, 1700, 0.62, cat({ blink: 1 }))}${mug(740, 1640, 0.9)}
  ${grade}${sub(['حالا یه قهوه بخور. ثبتش هم کن.'], 620)}`);

// ۱۱ مرجع محیط: اتاق، میز، لپ‌تاپ، آدم، Claude روبه‌رو، گربه با بالشتک روی زمین؛ زیرنویس بالا
shots['11-env-reference'] = shots['01-wide-desk'].replace(/<text[^>]*>[^<]*<\/text>\s*<\/svg>\s*$/, '</svg>');
shots['11-env-reference'] = wrap(`${room()}
  <g transform="translate(108,430) scale(.8)">
    <polygon points="-340,1335 1420,1335 1420,2200 -340,2200" fill="#15162b"/>
    ${g(300, 880, 1.12, human())}${g(740, 948, .7, claude({ arm: 'wave' }))}
    <ellipse cx="520" cy="1010" rx="300" ry="230" fill="url(#lap)"/>
    ${desk}${g(390, 920, .85, laptop())}
    ${deskProps()}${lampPost}
    ${g(330, 1620, .7, cat())}
  </g>
  ${grade}${sub(['زیرنویس موقت: حداکثر دو خط', 'بالای کادر، بدون پوشاندن چهره'], 250)}`);
// ۱۲ نقشهٔ جانمایی (نمای از بالا)
const pl = (x, y, w, h, c, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${c}" opacity=".9"/><text x="${x + w / 2}" y="${y + h / 2 + 10}" text-anchor="middle" font-family="Vazirmatn, sans-serif" font-size="30" fill="#fff">${t}</text>`;
shots['12-position-plan'] = wrap(`<rect width="1080" height="1920" fill="#15162b"/>
  <text x="540" y="150" text-anchor="middle" font-family="Vazirmatn, sans-serif" font-size="46" fill="#e8e9f7">نقشهٔ جانمایی (نمای از بالا)</text>
  <rect x="120" y="260" width="840" height="1350" rx="20" fill="#1e2040" stroke="#4a4f8a" stroke-width="4"/>
  <text x="540" y="320" text-anchor="middle" font-family="Vazirmatn, sans-serif" font-size="28" fill="#9aa0c8">دیوار پشتی (پنجره، قفسه)</text>
  ${pl(200, 700, 680, 170, '#6b4a2f', 'میز کار + لپ‌تاپ (نزدیک دوربین)')}
  ${pl(250, 440, 200, 160, '#e8441f', 'آدم (پشت میز)')}
  ${pl(640, 440, 200, 160, '#d0602a', 'کلود (روبه‌رو)')}
  ${pl(300, 1000, 300, 170, '#7a6bc4', 'گربه + بالشتک (کف)')}
  <path d="M540 1520 L540 1360" stroke="#08b5f5" stroke-width="8"/><polygon points="540,1330 510,1380 570,1380" fill="#08b5f5"/>
  <text x="540" y="1580" text-anchor="middle" font-family="Vazirmatn, sans-serif" font-size="30" fill="#08b5f5">دوربین اصلی (نمای باز)؛ نمای گربه: پایین‌تر و نزدیک‌تر</text>
  ${label('کلود نصف‌روبه‌روی آدم؛ گربه در تمام فیلم در کادر پایین', 1700)}`);

for (const [n, svg] of Object.entries(shots)) fs.writeFileSync(path.join(OUT, n + '.svg'), svg);
console.log('نماها:', Object.keys(shots).join(', '));
