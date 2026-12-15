'use strict';
/* دادهٔ ساختگی fx-R1 برای آزمون رگرسیون فهم زبان دستیار (مرحلهٔ A بازطراحی).
   هم‌شکل با ساختار دادهٔ واقعیِ گزارش‌شده (۱.۴.۵۱): دو بخش، دو تنخواه، دفتر قرض، دو حساب، دستهٔ ساخت کاربر،
   ردیف‌های بی‌مبلغ، و ماه‌های قدیمی‌تر با ردیف‌های بی‌دسته (سایر) زیاد. هیچ عدد یا نام واقعی کاربر در آن نیست.
   تولید قطعی است (مولد شبه‌تصادفی با بذر ثابت)؛ هر اجرا همان داده را می‌سازد.
   زمان: امروز ۱۴۰۵/۰۹/۰۷ (۲۰۲۶-۱۱-۲۸، شنبه)، ماه باز نرم‌افزار ۱۴۰۵/۰۸ (آبان). */

const TODAY = { y: 1405, m: 9, d: 7, iso: '2026-11-28T19:30:00+03:30', weekday: 'شنبه', greg: { y: 2026, m: 11, d: 28 } };
const OPEN = { y: 1405, m: 8 };
const SECTIONS = ['آرش', 'خانواده'];
const PROJECTS = ['ققنوس', 'البرز'];
const ACCOUNTS = ['ملت ۴۴۱۷', 'ملی ۷۲۰۵'];
/* دسته‌های ساخت کاربر (در localStorage با کلید _catCustom) */
const CUSTOM_CATS = [{ id: 'u_rx7club01', label: 'باشگاه' }, { id: 'u_rx7loan02', label: 'قرض' }];
/* دفتر قرض: debtor به creditor بدهکار است */
const LEDGER = [{ debtor: 'دایی حمید', creditor: 'مینا', amount: 5183000 }, { debtor: 'آرش', creditor: 'بابا', amount: 315650000 }];

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* واژه‌های هر دسته (دستهٔ «درست»، دست‌نویس؛ مرجع مستقل از دسته‌بند نرم‌افزار) */
const POOL = {
  food: ['نان', 'میوه', 'مرغ', 'گوشت', 'لبنیات', 'برنج', 'سبزی', 'رستوران', 'کافه', 'شیرینی'],
  transport: ['اسنپ', 'تپسی', 'کارواش', 'تعویض روغن', 'عوارض'],
  bills: ['قبض برق', 'قبض آب', 'قبض گاز', 'شارژ ایرانسل', 'اینترنت'],
  home: ['مواد شوینده', 'لامپ', 'حوله'],
  health: ['دارو', 'ویزیت دکتر', 'ماسک'],
  clothing: ['کفش', 'پیراهن'],
  fun: ['سینما', 'سفر کیش'],
  gift: ['هدیه عروسی'],
  debt: ['قسط وام']
};
/* شرح‌هایی که در دسته‌بندی نیستند (سایرِ واقعی) */
const OTHER = ['برخط', 'صورت وضعیت', 'کرمی', 'هزینه کارگاه', 'واریز امانی', 'خرید متفرقه', 'دستمزد', 'هزینه جانبی'];

function build() {
  const R = rng(1405087), rows = []; let n = 0;
  const id = () => 'x' + String(++n).padStart(4, '0');
  const pick = (a) => a[Math.floor(R() * a.length)];
  const amt = (lo, hi) => Math.round((lo + R() * (hi - lo)) / 1000) * 1000;
  const add = (o) => { const r = Object.assign({ id: id(), section: SECTIONS[0], status: 'paid', account: ACCOUNTS[n % 2], cat: null, project: null, transfer: false }, o); rows.push(r); return r; };

  /* ماه‌های تیر تا مهر و آبان و آذر ۱۴۰۵، و اسفند ۱۴۰۴ */
  const months = [[1404, 12, 18], [1405, 4, 40], [1405, 5, 40], [1405, 6, 40], [1405, 7, 45], [1405, 8, 50], [1405, 9, 12]];
  months.forEach(([y, m, cnt]) => {
    const old = y < 1405 || m <= 6;
    for (let i = 0; i < cnt; i++) {
      const d = 1 + Math.floor(R() * (m === 9 ? 6 : 29));
      const isOther = old ? R() < 0.7 : R() < 0.08;
      if (isOther) { add({ y, m, d, tab: 'expense', desc: pick(OTHER), amount: amt(50000, 9000000), cat: 'other' }); continue; }
      const c = pick(Object.keys(POOL));
      add({ y, m, d, tab: 'expense', desc: pick(POOL[c]), amount: amt(20000, 4000000), cat: c });
    }
    /* ردیف بی‌مبلغ (ناقص) */
    for (let i = 0; i < (old ? 4 : 2); i++) add({ y, m, d: 1 + Math.floor(R() * 25), tab: 'expense', desc: pick(POOL.food), amount: 0, cat: 'food' });
    /* درآمد */
    if (!(y === 1405 && m === 9)) {
      add({ y, m, d: 1, tab: 'income', desc: 'حقوق', amount: 120000000 + amt(0, 20000000), cat: 'salary' });
      if (R() < 0.6) add({ y, m, d: 12, tab: 'income', section: SECTIONS[1], desc: 'اجاره', amount: 18000000, cat: 'rent' });
    }
  });

  /* لنگرهای سناریوی گفتگو (مقدارها ساختگی‌اند) */
  [[8, 3, 49730], [8, 11, 120000], [8, 22, 228000], [8, 28, 306000], [7, 9, 182000], [7, 25, 236900]].forEach(([m, d, a]) => add({ y: 1405, m, d, tab: 'expense', desc: 'بنزین', amount: a, cat: 'transport' }));
  [[7, 4, 1003200], [7, 13, 1132000], [7, 27, 3064000]].forEach(([m, d, a]) => add({ y: 1405, m, d, tab: 'expense', desc: 'پیتزا', amount: a, cat: 'food' }));
  /* هم‌نام در دو نوع (مرحلهٔ C): «پیتزا» و «اجاره» هم هزینه دارند هم درآمد؛ تا تصمیم نوع تراکنش در آزمون اثر واقعی داشته باشد */
  add({ y: 1405, m: 8, d: 18, tab: 'income', section: SECTIONS[1], desc: 'پیتزا', amount: 2400000, cat: null });
  add({ y: 1405, m: 7, d: 21, tab: 'income', section: SECTIONS[1], desc: 'پیتزا', amount: 1800000, cat: null });
  add({ y: 1405, m: 8, d: 3, tab: 'expense', desc: 'اجاره', amount: 25000000, cat: 'other' });
  add({ y: 1405, m: 8, d: 12, tab: 'income', section: SECTIONS[1], desc: 'اجاره', amount: 18000000, cat: 'rent' });
  add({ y: 1405, m: 8, d: 29, tab: 'expense', desc: 'عسل و زعفران', amount: 15006000, cat: 'food' });
  add({ y: 1405, m: 8, d: 20, tab: 'expense', desc: 'تعمیر کولر', amount: 20300000, cat: 'home' });
  add({ y: 1405, m: 8, d: 15, tab: 'expense', desc: 'نان', amount: 61000, cat: 'food' });
  add({ y: 1405, m: 8, d: 16, tab: 'expense', desc: 'دارو', amount: 410000, cat: 'health' });
  add({ y: 1405, m: 8, d: 17, tab: 'expense', desc: 'اسنپ', amount: 132000, cat: 'transport' });
  add({ y: 1405, m: 9, d: 4, tab: 'expense', desc: 'خرید ست قابلمه استیل', amount: 168000000, cat: 'home' });
  add({ y: 1405, m: 8, d: 9, tab: 'expense', desc: 'شهریه باشگاه', amount: 6500000, cat: 'u_rx7club01' });
  add({ y: 1405, m: 7, d: 19, tab: 'expense', desc: 'شهریه باشگاه', amount: 6500000, cat: 'u_rx7club01' });
  add({ y: 1405, m: 9, d: 5, tab: 'expense', desc: 'دایی حمید', amount: 3001800, cat: 'u_rx7loan02' });
  /* جیب‌به‌جیب (در جمع‌ها شمرده نمی‌شود) */
  add({ y: 1405, m: 8, d: 6, tab: 'expense', desc: 'انتقال به ملی', amount: 10000000, cat: null, transfer: true });
  /* تنخواه‌ها */
  for (let i = 0; i < 12; i++) add({ y: 1405, m: 6 + (i % 3), d: 2 + i, tab: 'expense', desc: pick(['برخط', 'صورت وضعیت شرکت', 'مصالح']), amount: amt(300000, 12000000), cat: 'other', project: PROJECTS[0] });
  add({ y: 1405, m: 8, d: 26, tab: 'income', desc: 'دریافتی ققنوس', amount: 30000000, cat: null, project: PROJECTS[0] });
  add({ y: 1405, m: 7, d: 14, tab: 'expense', desc: 'مصالح', amount: 5002500, cat: 'other', project: PROJECTS[1] });
  return rows;
}

const ROWS = build();
module.exports = { TODAY, OPEN, SECTIONS, PROJECTS, ACCOUNTS, CUSTOM_CATS, LEDGER, ROWS };
