// کارکتر آدم (بازطراحی از نو از روی عکس‌های مالک؛ عکس‌ها در ریپو ذخیره نمی‌شوند). فقط «حس چندوجهی» (low-poly) نگه داشته شده.
// ویژگی‌ها: مو کوتاه تیره با فرق کج و عقب‌نشینی شقیقه‌ها، ابروی پرپشت و صاف، چشم قهوه‌ای، بینی مستقیم و پهن‌نوک،
// سبیل + ته‌ریش (ریش بزی) و کمی نمک‌فلفلی، فک مربعی. لباس: کاپشن تیره با یقهٔ آبی. مبدأ = پایین گردن.
const f = (n) => +n.toFixed(1);
const gx = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
const hh = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const SKIN = [234, 188, 158];

// ارتفاع چهره (برای سایه‌زنی مثلث‌ها): ابرو، کاسهٔ چشم، بینی، گونه، سبیل، چانه، افت لبه‌ها
function Z(x, y) {
  const ax = Math.abs(x);
  const socket = -8 * gx(ax, 36, 22) * gx(y, -112, 16), nose = 22 * gx(x, 0, 14) * gx(y, -78, 16);
  const cheek = 30 * gx(ax, 56, 26) * gx(y, -82, 28), chin = 8 * gx(x, 0, 24) * gx(y, -30, 10), brow = 6 * gx(y, -146, 8);
  const edge = -30 * Math.max(0, (ax - 62) / 24) ** 2 - 6 * Math.max(0, (y + 50) / 32) ** 2;
  return socket + nose + cheek + chin + brow + edge + 34;
}
function faceMesh(tint = 1) {
  const NX = 9, NY = 10, X = Array.from({ length: NX }, (_, i) => -90 + (180 * i) / (NX - 1)), Y = Array.from({ length: NY }, (_, j) => -206 + (186 * j) / (NY - 1));
  const P = Y.map((y, j) => X.map((x, i) => { const jx = i > 0 && i < NX - 1 ? (hh(i, j) - .5) * 9 : 0, jy = j > 0 && j < NY - 1 ? (hh(j + 9, i) - .5) * 9 : 0; return [x + jx, y + jy, Z(x + jx, y + jy)]; }));
  const L = [0.55, -0.55, 0.63], ll = Math.hypot(...L);
  const col = (t) => {
    const [a, b, c] = t, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[2] < 0) n = n.map((q) => -q);
    const k = Math.max(-.12, Math.min(.13, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / (Math.hypot(...n) * ll) - 0.62));
    return `rgb(${SKIN.map((q, m) => Math.max(0, Math.min(255, Math.round(q * tint + k * [150, 230, 250][m])))).join(',')})`;
  };
  let o = '';
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i], d = P[j + 1][i + 1];
    ((i + j) % 2 ? [[a, b, c], [b, d, c]] : [[a, b, d], [a, d, c]]).forEach((t) => { const k = col(t); o += `<polygon points="${t.map((q) => q.slice(0, 2).map(f).join(',')).join(' ')}" fill="${k}" stroke="${k}" stroke-width=".7"/>`; });
  }
  return o;
}
const OUT = 'M-66,-204 L66,-204 L84,-152 L87,-110 L76,-62 L46,-28 L0,-19 L-46,-28 L-76,-62 L-87,-110 L-84,-152 Z';


// رنگ وجه بر اساس جای مثلث: نور از بالا-چپ؛ وجه‌های درشت و کنتراست بالا (مثل مرجع)
const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
function facets(tris, light, dark, seed = 0) {
  return tris.map((tr, k) => {
    const cx = (tr[0][0] + tr[1][0] + tr[2][0]) / 3, cy = (tr[0][1] + tr[1][1] + tr[2][1]) / 3;
    const t = Math.max(0, Math.min(1, 0.45 - cx / 130 + (cy + 90) / 190 + (hh(k, seed) - .5) * .5));
    return `<polygon points="${tr.map((u) => f(u[0]) + ',' + f(u[1])).join(' ')}" fill="rgb(${mixc(light, dark, t).join(',')})" stroke="rgb(${mixc(light, dark, Math.min(1, t + .25)).join(',')})" stroke-width=".4" stroke-opacity=".5" stroke-linejoin="round"/>`;
  }).join('');
}
const SK_L = [240, 200, 164], SK_D = [208, 156, 120];
const FP_ = { A: [-61, -100], B: [-30, -146], C: [30, -146], D: [61, -100], E: [58, -70], F: [36, -40], G: [0, -28], H: [-36, -40], I: [-58, -70], J: [0, -118], K: [-34, -104], L: [34, -104], M: [0, -66], O: [-44, -76], P: [44, -76], Q: [-20, -52], R: [20, -52], S: [0, -46] };
const FACE_TRIS = ['ABK', 'BJK', 'BCJ', 'CLJ', 'CDL', 'AKO', 'KJM', 'JLM', 'LDP', 'KOM', 'LPM', 'AOI', 'OQI', 'IQH', 'QGH', 'QSG', 'DEP', 'PRE', 'ERF', 'RGF', 'RSG', 'OMQ', 'MPR', 'MQS', 'MSR'].map((w) => [...w].map((c) => FP_[c]));
const faceFacets = () => facets(FACE_TRIS, SK_L, SK_D, 3) + `<polygon points="0,-100 -13,-70 0,-66" fill="rgb(${mixc(SK_L, SK_D, .38).join(',')})"/><polygon points="0,-100 13,-70 0,-66" fill="rgb(${mixc(SK_L, SK_D, .8).join(',')})"/><polygon points="-14,-70 14,-70 0,-62" fill="#6e3f2c" opacity=".75"/><polygon points="0,-66 14,-70 8,-62" fill="#4a2a1c" opacity=".5"/>`;
let _hid = 0;
export const OUTFIT = { v: 'climber' }; // 'climber' (کوهنورد، مرجع کاربر) | 'suit'

// سرِ عروسکی (مثل مرجع): بیضی صاف و کوچک‌تر از تن، موی کوتاه با برآمدگی بالا، چشم‌های سیاه بیضی؛
// روی همه‌اش مثلث‌های چندوجهی با شفافیت کم (فقط حس low-poly، نه شکل)
export function head({ look = 0, smile = 1, yaw = 0 } = {}) {
  const FT = `translate(${f(yaw * 17)},0) scale(${f(1 - .1 * Math.abs(yaw))},1)`;
  const id = 'hd' + (_hid++), cx = 0, cy = -92;
  const face = `<path d="M-61,-100 C-61,-142 -42,-152 0,-152 C42,-152 61,-142 61,-100 L58,-75 Q52,-53 36,-40 L19,-30 Q0,-26 -19,-30 L-36,-40 Q-52,-53 -58,-75 Z"/>`;
  const hair = '<path d="M-64,-92 C-70,-140 -50,-160 0,-160 C50,-160 70,-140 64,-92 L58,-116 L52,-109 L43,-119 L34,-111 L22,-121 L12,-112 L2,-122 L-9,-111 L-20,-120 L-31,-110 L-42,-119 L-51,-110 L-58,-116 Z"/><path d="M-63,-108 L-55,-114 L-57,-84 L-62,-88 Z M63,-108 L55,-114 L57,-84 L62,-88 Z"/>';
  let mesh = '';
  const xs = [], N = 7, M = 7;
  for (let j = 0; j <= M; j++) { xs[j] = []; for (let i = 0; i <= N; i++) xs[j][i] = [-78 + i * (156 / N) + (i && i < N ? (hh(i, j) - .5) * 14 : 0), -170 + j * (146 / M) + (j && j < M ? (hh(j, i + 9) - .5) * 14 : 0)]; }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const p = xs[j][i], q = xs[j][i + 1], r = xs[j + 1][i + 1], t = xs[j + 1][i];
    [[p, q, r], [p, r, t]].forEach((tri, k) => { const v = hh(i * 3 + k, j * 5 + 1), l = tri[0][0] + tri[0][1] * .4 > 0; mesh += `<polygon points="${tri.map((u) => f(u[0]) + ',' + f(u[1])).join(' ')}" fill="${v > .5 ? '#fff' : '#3a2418'}" opacity="${f(.025 + v * .05)}"/>`; });
  }
  const ex = look;
  return `<defs><clipPath id="${id}">${face}${hair}</clipPath><radialGradient id="${id}s" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#f6d3b6"/><stop offset="1" stop-color="#e2a982"/></radialGradient></defs>
  <g transform="translate(0,16) translate(0,-30) scale(.92,.82) translate(0,30)"><polygon points="-18,-34 18,-34 20,2 -20,2" fill="#d79c76"/>
  <ellipse cx="-61" cy="-90" rx="10" ry="14" fill="#e3ad88"/><ellipse cx="61" cy="-90" rx="10" ry="14" fill="#e3ad88"/>
  <g transform="${FT}">${faceFacets()}</g>
  <g fill="#3b2a24"><path d="M-64,-92 C-70,-140 -50,-160 0,-160 C50,-160 70,-140 64,-92 L58,-116 L52,-109 L43,-119 L34,-111 L22,-121 L12,-112 L2,-122 L-9,-111 L-20,-120 L-31,-110 L-42,-119 L-51,-110 L-58,-116 Z"/><path d="M-63,-108 L-55,-114 L-57,-84 L-62,-88 Z M63,-108 L55,-114 L57,-84 L62,-88 Z"/></g>
  <path d="M-52,-114 L-46,-150 M-40,-114 L-30,-156 M-26,-116 L-22,-160 M-10,-116 L-2,-158 M6,-118 L16,-160 M20,-114 L34,-154 M36,-114 L40,-148 M48,-112 L54,-140 M-56,-120 L-62,-104" stroke="#2a1b16" stroke-width="2.6" opacity=".75" stroke-linecap="round"/><path d="M-30,-156 L-36,-170 L-20,-160 Z M4,-158 L10,-172 L18,-158 Z M30,-154 L44,-164 L40,-148 Z" fill="#3b2a24"/><path d="M-40,-150 Q-10,-158 24,-154" stroke="#8a7468" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>
  
  <g transform="${FT}"><path d="M-42,-105 L-14,-105 M14,-105 L42,-105" stroke="#3b2a24" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <ellipse cx="${-25 + ex}" cy="-88" rx="7" ry="10" fill="#1c1c20"/><ellipse cx="${25 + ex}" cy="-88" rx="7" ry="10" fill="#1c1c20"/>
  <circle cx="${-27 + ex}" cy="-92" r="2.4" fill="#fff" opacity=".8"/><circle cx="${23 + ex}" cy="-92" r="2.4" fill="#fff" opacity=".8"/>
  <ellipse cx="-38" cy="-70" rx="11" ry="6" fill="#f0988a" opacity=".35"/><ellipse cx="38" cy="-70" rx="11" ry="6" fill="#f0988a" opacity=".35"/>
  <path d="M-14,-51 L14,-51" stroke="#c9644a" stroke-width="5.5" fill="none" stroke-linecap="round"/></g></g>`;
}

// کلاه مشکی کوهنوردی + عینک آینه‌ای (بی آرم)، با وجه‌های کم‌رنگ
function climberHead(id) {
  return `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9cc3de"/><stop offset=".55" stop-color="#4f7ea3"/><stop offset="1" stop-color="#27435c"/></linearGradient></defs>
  <g stroke="#0e0e12" stroke-width="3" stroke-linejoin="round"><path d="M-52,-106 Q-28,-110 -5,-106 L-7,-86 Q-12,-74 -27,-75 Q-46,-76 -52,-92 Z" fill="url(#${id}g)"/><path d="M52,-106 Q28,-110 5,-106 L7,-86 Q12,-74 27,-75 Q46,-76 52,-92 Z" fill="url(#${id}g)"/></g>
  <path d="M-46,-101 Q-30,-104 -14,-101" stroke="#fff" stroke-width="3" fill="none" opacity=".4" stroke-linecap="round"/><path d="M14,-101 Q30,-104 46,-101" stroke="#fff" stroke-width="3" fill="none" opacity=".4" stroke-linecap="round"/><path d="M-6,-100 L6,-100" stroke="#0e0e12" stroke-width="4"/>
  <path d="M-12,-66 Q0,-60 12,-66" stroke="#b9694f" stroke-width="3" fill="none" stroke-linecap="round" opacity=".0"/>`;
}

// دست چندوجهی (گوهٔ ساده مثل مرجع)، مبدأ مرکز دست، با چرخش
export const claw = (x, y, rot = 0, s = 1) => {
  const V = { a: [-26, -20], b: [-4, -32], c: [26, -14], d: [30, 14], e: [8, 30], f: [-22, 22], m: [2, 2], t1: [-30, -8], t2: [-14, -38], t3: [4, -30] };
  const T = ['abm', 'bcm', 'cdm', 'dem', 'efm', 'fam', 'a t2 b'.replace(/ /g, '')].filter((w) => w.length === 3).map((w) => [...w].map((c) => V[c]));
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${rot}) scale(${s})">${facets(T, [240, 196, 160], [176, 118, 86], 7)}<polygon points="-26,-20 -14,-38 4,-30 -4,-32" fill="rgb(248,208,176)"/><polygon points="-30,-8 -26,-20 -14,-38 -22,-14" fill="rgb(206,152,116)"/></g>`;
};
export function limb(x1, y1, x2, y2, w, color, dark) {
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2;
  return `<polygon points="${f(x1 + nx)},${f(y1 + ny)} ${f(x2 + nx)},${f(y2 + ny)} ${f(x2 - nx)},${f(y2 - ny)} ${f(x1 - nx)},${f(y1 - ny)}" fill="${color}"/><polygon points="${f(x1)},${f(y1)} ${f(x2)},${f(y2)} ${f(x2 - nx)},${f(y2 - ny)} ${f(x1 - nx)},${f(y1 - ny)}" fill="${dark}" opacity=".6"/>`;
}
export function torso(h = 250) {
  return OUTFIT.v === 'climber' ? `<g transform="scale(.8,1)">${torsoClimber(h)}</g>` : torsoSuit(h);
}
function torsoSuit(h) {
  // کت و شلوار تیره، پیراهن سفید و کراوات زرشکی (مثل مرجع)، با وجه‌های کم‌رنگ
  return `<polygon points="-100,0 100,0 114,${h} -114,${h}" fill="#34363f"/><polygon points="-100,0 -4,0 -4,${h} -114,${h}" fill="#2a2c34" opacity=".7"/><polygon points="50,0 100,0 114,${h} 80,${h}" fill="#4a4d58" opacity=".6"/>
  <polygon points="-30,0 30,0 18,${h} -18,${h}" fill="#f4f4f6"/><polygon points="-30,0 0,0 0,${h} -18,${h}" fill="#dcdce2" opacity=".6"/>
  <polygon points="-30,0 -8,0 -26,34" fill="#fff"/><polygon points="30,0 8,0 26,34" fill="#fff"/>
  <polygon points="-8,16 8,16 12,34 0,${h * .62} -12,34" fill="#8a1f3a"/><polygon points="-8,16 0,16 0,${h * .62} -12,34" fill="#6e1630" opacity=".7"/><polygon points="-9,12 9,12 6,22 -6,22" fill="#9a2a46"/>
  <polygon points="-30,0 -66,0 -46,${h * .6} -18,${h * .56} -20,60" fill="#262830"/><polygon points="30,0 66,0 46,${h * .6} 18,${h * .56} 20,60" fill="#3c3e48"/>
  <polygon points="-100,0 -66,0 -50,70 -92,50" fill="#3d404b" opacity=".6"/><polygon points="100,0 66,0 50,70 92,50" fill="#454855" opacity=".5"/>`;
}

// کاپشن پر کوهنوردی: یوکِ سرمه‌ای، تنهٔ نارنجی‌قرمز، جیب‌های سینه، خط‌های پف، کلاه‌کاپشن و دستمال گردن آبی (بی آرم)
function torsoClimber(h) {
  let baf = '';
  for (let y = 64; y < h; y += 46) baf += `<path d="M-108,${y} Q0,${y + 8} 108,${y}" stroke="#a82a12" stroke-width="3" fill="none" opacity=".55"/><path d="M-108,${y + 3} Q0,${y + 11} 108,${y + 3}" stroke="#ff8a60" stroke-width="2" fill="none" opacity=".35"/>`;
  let buff = '';
  for (let i = 0; i < 9; i++) buff += `<polygon points="${-58 + i * 14},-4 ${-44 + i * 14},${i % 2 ? 6 : 0} ${-51 + i * 14},12" fill="${i % 2 ? '#bfe6ff' : '#2f72c8'}" opacity=".4"/>`;
  return `<polygon points="-46,-14 46,-14 60,26 -60,26" fill="#d4361a"/><polygon points="-46,-14 0,-14 0,26 -60,26" fill="#a82a12"/>
  <path d="M-118,${h} L-106,30 Q-104,-2 -72,-2 L72,-2 Q104,-2 106,30 L118,${h} Z" fill="#e8441f"/><path d="M-118,${h} L-106,30 Q-104,-2 -72,-2 L-4,-2 L-4,${h} Z" fill="#cf3a18" opacity=".5"/><path d="M52,-2 L72,-2 Q104,-2 106,30 L118,${h} L84,${h} Z" fill="#ff6a3d" opacity=".4"/>
  <path d="M-100,54 L-106,30 Q-104,-2 -72,-2 L72,-2 Q104,-2 106,30 L100,54 Z" fill="#1f3558"/><path d="M-100,54 L-106,30 Q-104,-2 -72,-2 L-4,-2 L-6,54 Z" fill="#162844" opacity=".5"/><path d="M52,-2 L72,-2 Q104,-2 106,30 L100,54 L70,54 Z" fill="#2c4a78" opacity=".5"/>
  <polygon points="-118,${h - 52} -84,${h - 52} -84,${h} -118,${h}" fill="#1f3558"/><polygon points="118,${h - 52} 84,${h - 52} 84,${h} 118,${h}" fill="#1f3558"/>${baf}
  <polygon points="-62,66 -36,66 -36,170 -62,170" fill="#1a2c4c"/><polygon points="36,66 62,66 62,170 36,170" fill="#1a2c4c"/><path d="M-49,70 L-49,166 M49,70 L49,166" stroke="#ff7a4d" stroke-width="2.5"/>
  <path d="M0,22 L0,${h}" stroke="#a82a12" stroke-width="4"/>
  <path d="M-50,-4 Q-52,-14 -30,-16 Q0,-10 30,-16 Q52,-14 50,-4 L66,8 Q0,22 -66,8 Z" fill="#4a93dc"/><path d="M-50,-4 Q-52,-14 -30,-16 Q0,-10 30,-16 Q52,-14 50,-4 L56,2 Q0,12 -56,2 Z" fill="#6fb0ea" opacity=".55"/><path d="M-66,8 Q0,22 66,8" stroke="#2f6fb8" stroke-width="3" fill="none"/>${buff}`;
}
const sleeveSuit = (x1, y1, x2, y2) => { const t = 0.86, xm = x1 + (x2 - x1) * t, ym = y1 + (y2 - y1) * t; return limb(x1, y1, xm, ym, 56, '#34363f', '#22242b') + limb(xm, ym, x2, y2, 44, '#f4f4f6', '#d8d8de'); };
const sleeveClimber = (x1, y1, x2, y2) => { const P = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t], a = P(.42), b = P(.8); return limb(x1, y1, a[0], a[1], 60, '#1f3558', '#14233c') + limb(a[0], a[1], b[0], b[1], 58, '#e8441f', '#b8300f') + limb(b[0], b[1], x2, y2, 46, '#1a1a20', '#0e0e12'); };
const sleeve = (...a) => (OUTFIT.v === 'climber' ? sleeveClimber(...a) : sleeveSuit(...a));
const SH = { valueOf: () => (OUTFIT.v === 'climber' ? .8 : 1) };
// پاها: جعبه‌های وجه‌دار (شلوار لیمویی مثل عکس) و کفش مشکی؛ مبدأ = پایین تن
export function legs(h = 250) {
  const leg = (x, d) => `<polygon points="${x - 34},${h - 4} ${x + 34},${h - 4} ${x + 30},${h + 190} ${x - 30},${h + 190}" fill="#c3dc2a"/><polygon points="${x - 34},${h - 4} ${x},${h - 4} ${x},${h + 190} ${x - 30},${h + 190}" fill="#a3be1c" opacity=".7"/><polygon points="${x + 8},${h - 4} ${x + 34},${h - 4} ${x + 30},${h + 190} ${x + 6},${h + 190}" fill="#dff04a" opacity=".5"/><polygon points="${x - 32},${h + 190} ${x + 32},${h + 190} ${x + 44 * d},${h + 214} ${x + 40 * d},${h + 226} ${x - 32},${h + 226}" fill="#26262e"/><polygon points="${x - 32},${h + 190} ${x + 32},${h + 190} ${x + 44 * d},${h + 214} ${x},${h + 206}" fill="#3a3a44"/>`;
  return leg(-38, -1) + leg(38, 1);
}
export function human({ armL = [-92, 190], armR = [90, 260], receipt = true, withLegs = false } = {}) {
  return `${withLegs ? legs() : ''}${torso()}
  ${sleeve(-86 * SH, 26, armL[0] - 40, armL[1] - 30)}${receipt ? `<polygon points="${armL[0] - 24},${armL[1] - 78} ${armL[0] + 22},${armL[1] - 102} ${armL[0] + 54},${armL[1] - 58} ${armL[0] + 8},${armL[1] - 30}" fill="#f2ece0"/><polygon points="${armL[0] - 24},${armL[1] - 78} ${armL[0] + 22},${armL[1] - 102} ${armL[0] + 28},${armL[1] - 84} ${armL[0] - 16},${armL[1] - 60}" fill="#fff"/>` : ''}${claw(armL[0] - 40, armL[1] - 12, -20)}
  ${sleeve(86 * SH, 26, armR[0], armR[1] - 20)}${claw(armR[0] + 6, armR[1], 10)}
  ${head()}`;
}

// ---- زاویه‌های دیگر (برای شیت کارکتر) ----
const SKC = (t) => `rgb(${mixc(SK_L, SK_D, t).join(',')})`;
// نیم‌رخ رو به راست (dir=1) یا چپ (dir=-1)؛ مبدأ مثل head()
export function headSide(dir = 1) {
  const O = [[-46, -100], [-34, -138], [16, -146], [42, -118], [44, -96], [62, -74], [46, -68], [48, -56], [38, -40], [8, -30], [-24, -34], [-46, -62]];
  const C = [0, -90], tris = O.map((q, i) => [C, q, O[(i + 1) % O.length]]);
  const hair = '<path d="M-52,-64 L-56,-120 L-36,-152 L8,-160 L32,-146 L44,-122 L22,-126 L12,-112 L2,-124 L-10,-108 L-24,-104 L-34,-84 Z" fill="#3b2a24"/><path d="M-36,-154 L-44,-172 L-24,-158 Z M0,-160 L8,-176 L18,-156 Z M26,-148 L44,-158 L38,-140 Z" fill="#3b2a24"/><path d="M-44,-124 L-30,-100 M-30,-140 L-16,-112 M-14,-150 L-4,-118 M6,-150 L10,-124" stroke="#2a1b16" stroke-width="2.6" opacity=".75"/>';
  return `<g transform="translate(0,16) translate(0,-30) scale(${dir * .92},.82) translate(0,30)"><polygon points="-14,-34 16,-34 18,2 -16,2" fill="#d79c76"/>${facets(tris, SK_L, SK_D, 5)}<polygon points="44,-96 62,-74 46,-68" fill="${SKC(.8)}"/><polygon points="42,-92 62,-74 52,-70" fill="${SKC(.2)}" opacity=".6"/>${hair}<ellipse cx="-8" cy="-86" rx="10" ry="14" fill="${SKC(.35)}" stroke="#b97f5c" stroke-width="1.2"/><path d="M30,-108 L48,-110" stroke="#3b2a24" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="34" cy="-90" rx="6" ry="10" fill="#1c1c20"/><circle cx="32" cy="-94" r="2.2" fill="#fff" opacity=".8"/><path d="M34,-50 L48,-51" stroke="#c9644a" stroke-width="5.5" stroke-linecap="round"/></g>`;
}
// پشت سر: فقط مو و گوش‌ها
export function headBack() {
  return `<g transform="translate(0,16) translate(0,-30) scale(.92,.82) translate(0,30)"><polygon points="-18,-34 18,-34 20,2 -20,2" fill="#d79c76"/><ellipse cx="-61" cy="-90" rx="10" ry="14" fill="${SKC(.5)}"/><ellipse cx="61" cy="-90" rx="10" ry="14" fill="${SKC(.5)}"/><path d="M-64,-60 L-66,-110 C-70,-146 -48,-162 0,-162 C48,-162 70,-146 66,-110 L64,-60 L40,-42 L0,-36 L-40,-42 Z" fill="#3b2a24"/><path d="M-30,-156 L-36,-172 L-20,-160 Z M4,-158 L10,-174 L18,-158 Z M30,-154 L44,-166 L40,-148 Z" fill="#3b2a24"/><path d="M-50,-100 L-20,-150 M-30,-80 L6,-152 M-10,-70 L30,-150 M14,-72 L48,-136 M34,-82 L58,-110 M0,-150 L0,-44" stroke="#5a4038" stroke-width="2.6" opacity=".7"/><polygon points="-64,-60 -40,-42 -52,-110" fill="#2a1b16" opacity=".5"/></g>`;
}
export function torsoBack(h = 250) {
  return `<g transform="scale(.8,1)"><path d="M-118,${h} L-106,30 Q-104,-2 -72,-2 L72,-2 Q104,-2 106,30 L118,${h} Z" fill="#e8441f"/><path d="M-100,54 L-106,30 Q-104,-2 -72,-2 L72,-2 Q104,-2 106,30 L100,54 Z" fill="#1f3558"/><path d="M-46,-14 L46,-14 L60,26 L-60,26 Z" fill="#c8361a"/><path d="M-30,-10 Q0,-26 30,-10 L36,30 Q0,44 -36,30 Z" fill="#a82a12"/><path d="M-118,${h - 52} L-84,${h - 52} L-84,${h} L-118,${h} Z M118,${h - 52} L84,${h - 52} L84,${h} L118,${h} Z" fill="#1f3558"/><path d="M-108,90 Q0,98 108,90 M-110,140 Q0,148 110,140 M-112,190 Q0,198 112,190" stroke="#a82a12" stroke-width="3" fill="none" opacity=".6"/></g>`;
}
export function torsoSide(h = 250) {
  return `<g transform="scale(.5,1)"><path d="M-110,${h} L-100,30 Q-98,-2 -66,-2 L66,-2 Q98,-2 100,30 L110,${h} Z" fill="#e8441f"/><path d="M-96,54 L-100,30 Q-98,-2 -66,-2 L66,-2 Q98,-2 100,30 L96,54 Z" fill="#1f3558"/><path d="M-60,-8 Q0,-20 60,-8 L72,14 Q0,28 -72,14 Z" fill="#4a93dc"/></g>`;
}
