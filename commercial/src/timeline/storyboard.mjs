// استوری‌بورد v3 (۸۸ ثانیه، ۹:۱۶، ۳۰fps، بدون صدا) — منبع حقیقت زمان‌بندی.
// مدل زمان هر خط: مکث قبل + خوانش طبیعی (کلمه/NAT) + مکث بعد + واکنش شخصیت؛ باقی‌ماندهٔ پنجرهٔ بخش بین خط‌ها پخش می‌شود.
// اگر مجموع نیاز از پنجره بیشتر باشد خطا می‌دهد (باید جمله کوتاه شود؛ سرعت گفتار بالا نمی‌رود).
// text = زیرنویس («کلاود»)؛ spoken = برای صدای آینده («کِلاد»). who: human | claude.
export const FPS = 30, W = 1080, H = 1920, NAT = 3.0, LEAD = 0.2, TAIL = 0.25, REACT = 0.15; // کلمه/ثانیه (گفتار طبیعی)، مکث قبل، مکث بعد، واکنش پیش‌فرض (ثانیه)
const sp = (t) => t.replace(/\|/g, ' ').replace(/کلاود/g, 'کِلاد');
const P = [
  { n: 1, name: 'قلاب و مشکل', t0: 0, t1: 12.6, lines: [
    { who: 'human', cam: 'huA', img: 'huA', text: 'کلاود، آخر ماه نمی‌دونم|پولام کجا میره!', act: 'فریم اول: آدم از نزدیک؛ دست‌ها بالا؛ ناامید' },
    { who: 'claude', cam: 'clA', img: 'clA', react: .5, text: 'یادداشتشون نمی‌کنی؟', act: 'کلاود خونسرد، سر کج' },
    { who: 'human', cam: 'huOTS', img: 'huOTS', react: .3, text: 'چرا! توی اکسل...|سه تا فایل، هفت تا شیت|آخرشم هیچی معلوم نیست!', act: 'آدم هیجان‌زده' },
    { who: 'claude', cam: 'twoA', img: 'twoA', text: 'پس اکسل رو ول کن.', act: 'نمای دونفره (معرفی اتاق)' } ] },
  { n: 2, name: 'ایدهٔ ساخت اپ', t0: 12.6, t1: 22.6, lines: [
    { who: 'human', cam: 'huA', img: 'huA', text: 'می‌خوام اپ خودم رو بسازم،|یه اپ که پیامک‌های بانکی رو|شناسایی و تحلیل کنه.', act: 'آدم قاطع و با شور' },
    { who: 'claude', cam: 'clOTS', img: 'clOTS', react: .3, text: 'پروژه کوچیکی نیست!', act: 'کلاود شوخ‌طبعانه' },
    { who: 'human', cam: 'twoA', img: 'twoA', text: 'نه، نیست.|بیا شروع کنیم.', act: 'آدم قاطع؛ بلافاصله تایم‌لپس شروع می‌شود' } ] },
  { n: 3, name: '۸۵۳ بروزرسانی', t0: 22.6, t1: 42.7, lead: { cam: 'pan', img: 'panB', d: 10.0, counter: [1, 852], counterStyle: 'flip', counterPos: 'پایین-راست', overlay: 'کد و اعداد دیجیتال کم‌رنگ', camPath: ['panA', 'panB', 'panC'], move: 'پن منحنی (کِرو) راست←چپ', act: 'تایم‌لپس سریع، ۱۲ ثانیه ≈ ۶ شبانه‌روز. دوربین یک دایرهٔ کامل ۳۶۰° دور کاراکترها می‌چرخد (از جلو-راست به چپ، پشت، راست و دوباره جلو). آدم کنار میز، روی صندلی، پا روی پا نشسته و فرمان می‌دهد (اشاره به کلاود، کف دست باز، دست زیر چانه، «ادامه بده»؛ پای بالایی آهسته تکان می‌خورد). کلاود پشت لپ‌تاپ نشسته و فرمان‌ها را تند تند به‌صورت کد تایپ می‌کند (بازوها روی کیبورد، بدنه به جلو خم). آدم تایپ نمی‌کند. صفحهٔ لپ‌تاپ رو به کلاود است؛ هنگام عبور دوربین از پشت، صفحه دیده می‌شود. گوشهٔ پایین-راست شمارندهٔ ورق‌زنی از 1 تا 852؛ روی تصویر کد و اعداد دیجیتال کم‌رنگ می‌آیند. گذر زمان: نور پشت پنجره شب←سپیده←روز←غروب←شب چند بار تند می‌گذرد و عقربه‌های ساعت می‌چرخند. گربه (طنز تضاد): همه‌چیز تند است ولی گربه فقط حرکت‌های خیلی کم و آهسته دارد (نفس عمیق، یک تکان کند دم، یک پلک‌زدن آهسته)' }, lines: [
    { who: 'human', cam: 'huB', img: 'huB', counter: [852, 852], text: 'این یکی آخریه،|قول می‌دم!', act: 'پس از تایم‌لپس' },
    { who: 'claude', cam: 'clB', img: 'clB', react: 1.2, text: 'این جمله رو ۸۵۲ بار شنیدم.', counter: [852, 852], act: 'اوج طنز؛ مکث روی صورت کلاود' },
    { who: 'human', cam: 'two', img: 'two', text: 'خب... واقعاً آخریه!', counter: [852, 852], act: 'آدم شرمنده' },
    { who: 'claude', cam: 'claude', img: 'claude', react: .4, text: 'نسخه ۸۵۳ آماده شد.', counter: [852, 853], act: 'شمارنده ۸۵۲ → ۸۵۳؛ برش درشت' } ] },
  { n: 4, name: 'نمایش محصول (UI واقعی)', t0: 42.7, t1: 75.1, lines: [
    { who: 'human', cam: 'ui', img: 'pending:device-notification', text: 'ببین! پیامک اومد،|خودش شناخت و تحلیلش کرد!', act: 'روی گوشی اندروید: پیامک بانک' },
    { who: 'claude', cam: 'ui', img: 'ref:docs/sms-flow-verification/01-form-after-receive.png', text: 'مبلغ و نوع تراکنش هم مشخص شد.', act: 'فرم «ثبت برداشت»' },
    { who: 'human', cam: 'ui', img: 'pending:device-write-purpose', text: 'من فقط می‌نویسم بابت چی بوده...|و تمام!', act: 'فقط «بابت چی بود؟»' },
    { who: 'claude', cam: 'ui', img: 'ui:video/search', text: 'جستجو و فیلتر دسته هم داره.|فقط تایپ کن!', act: 'جستجوی «تخم مرغ»' },
    { who: 'claude', cam: 'ui', img: 'montage', text: 'همهٔ این‌ها تو یه اپ!', act: 'مربع‌های سیاه‌وسفید منوها؛ همبرگری؛ درگ به ردیف‌ها', react: 8.0 },
    { who: 'human', cam: 'ui', img: 'ui:video/tour-home', text: 'روی موجودی بزنی،', act: 'زوم روی دایرهٔ موجودی' },
    { who: 'human', cam: 'ui', img: 'ui:video/tour-balance', text: 'مانده‌ی واقعی هر کارت|رو می‌بینی.', act: 'موجودی آنی', react: 2.0 },
    { who: 'claude', cam: 'clB', img: 'clB', text: 'بالاخره چیزی ساختیم|که خودت هم راضی‌ای!', act: 'نمای کلاود؛ رضایت' } ] },
  { n: 5, name: 'پایان: گربه', t0: 75.1, t1: 78.6, tail: [
    { cam: 'catEye', img: 'catEye', act: 'دوربین به گربه؛ دو چشم باز و یک پلک', d: 2, text: '' },
    { cam: 'logo', img: 'logo', act: 'لوگوی موقت؛ شعار موقت', d: 1.5, text: 'هر خرج، سر جای خودش.' } ] },
];
const words = (t) => t.replace(/\|/g, ' ').replace(/[.،؟!…]/g, ' ').split(/\s+/).filter(Boolean).length;
const r2 = (x) => Math.round(x * 100) / 100;
export const SHOTS = []; export const WARN = []; export const PART_INFO = [];
let k = 0; const id = () => 'S' + String(++k).padStart(2, '0');
for (const p of P) {
  let t = p.t0; const lead = p.lead ? p.lead.d : 0, tail = (p.tail || []).reduce((a, x) => a + x.d, 0), avail = p.t1 - p.t0 - lead - tail;
  if (p.lead) { SHOTS.push({ id: id(), part: p.n, t0: t, t1: r2(t + lead), cam: p.lead.cam, img: p.lead.img, act: p.lead.act, text: '', ...(p.lead.counter ? { counter: p.lead.counter } : {}), ...(p.lead.move ? { move: p.lead.move } : {}) }); t = r2(t + lead); }
  p.lines ??= [];
  const sp_ = p.lines.map((l) => words(l.text) / NAT), need = p.lines.map((l, i) => LEAD + sp_[i] + TAIL + (l.react ?? REACT)), tot = need.reduce((a, b) => a + b, 0), slack = avail - tot;
  PART_INFO.push({ n: p.n, need: r2(tot), avail: r2(avail), slack: r2(slack) });
  if (slack < -0.01 && !globalThis.__SB_SOFT) throw new Error(`بخش ${p.n}: جا نمی‌شود (نیاز ${tot.toFixed(1)} ث، پنجره ${avail.toFixed(1)} ث) — جمله‌ها را کوتاه کنید`);
  p.lines.forEach((l, i) => {
    const ex = Math.max(0, slack) * sp_[i] / sp_.reduce((a, b) => a + b, 0), pre = LEAD + ex * .35, post = TAIL + (l.react ?? REACT) + ex * .65, last = i === p.lines.length - 1;
    const t1 = last ? r2(p.t0 + lead + avail) : r2(t + pre + sp_[i] + post), ss = r2(t + pre), se = r2(ss + sp_[i]);
    SHOTS.push({ id: id(), part: p.n, t0: r2(t), t1, cam: l.cam, img: l.img, who: l.who, text: l.text, spoken: sp(l.text), act: l.act, words: words(l.text), speechStart: ss, speechEnd: se, pre: r2(ss - t), post: r2(t1 - se), react: l.react ?? REACT, ...(l.counter ? { counter: l.counter } : {}) });
    t = t1;
  });
  for (const x of p.tail || []) { SHOTS.push({ id: id(), part: p.n, t0: r2(t), t1: r2(t + x.d), cam: x.cam, img: x.img, act: x.act, text: x.text }); t = r2(t + x.d); }
}
export const TOTAL = SHOTS.at(-1).t1;
const bad = SHOTS.filter((s, i) => s.t1 <= s.t0 || (i && s.t0 !== SHOTS[i - 1].t1));
if (bad.length ) throw new Error('timeline broken: ' + bad.map((b) => b.id));
