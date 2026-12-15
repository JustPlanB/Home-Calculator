# طرح تبدیل fixture به دادهٔ اپ و قرارداد تقویم (فقط‌خواندنی؛ هیچ کد اپی اجرا نشد)

> مبنا: خواندن متن منبع نسخهٔ ۱.۴.۴۵. **هیچ رفتاری با اجرای زنده تأیید نشده است.** هر مورد «نیازمند تأیید جدا» صریحاً علامت خورده و بدون تأیید شما به‌عنوان حقیقت به‌کار نرود.

## ۱. ساختار داده (از منبع)
| عنصر | شاهد | شکل |
|---|---|---|
| `archive` | `01a-core.js:835` | شیء `{ 'سال-ماه': periodData }`؛ کلید با `periodKey(y,m)=y+'-'+m` (ماه بدون صفر پیشرو) |
| کلید معتبر | `09a-financial-context.js:562` (`hkNormPeriodKey`) | `^\d{3,4}-\d{1,2}$`، ماه ۱..۱۲، سال ۱۳۰۰..۱۵۰۰؛ وگرنه نادیده |
| `periodData` | `01a-core.js:271,840` | داده‌ٔ ماه **نمایش‌داده‌شده**: `{expense:{sections,nextId}, income:{...}, ledger:{...}, cardMeta:{}}` |
| پیمایش | `09a-financial-context.js:569` (`iterAllPeriodData`) | ابتدا `periodData` برای کلید `currentYear-currentMonth`، سپس کلیدهای `archive` (کانونی اول) |
| بخش | `hkAsstRows` (`18c:23+`) | `{id, title, rows[]}`؛ `section` در دستیار = `sec.title` |
| ردیف | `emptyRow` (`01a-core.js:262`) | `{id, day, desc, amount, status('paid'/'unpaid'), account, createdBy…, deletedAt}` + اختیاری: `p2p` (انتقال)، `cats`+`catKey`، `fromPlanId`، `financialContext` |
| فیلتر ردیف | `hkAsstRows` (`18c`) | ردیف با `deletedAt` یا کاملاً خالی (بی‌شرح، بی‌مبلغ، بی‌روز) حذف؛ `d=parseInt(day)||0`؛ `transfer=!!p2p`؛ `context` = `project` اگر `rowFinancialContext(r).accountType==='project'` |
| تنخواه | `09a:434` (`rowFinancialContext`) + `loadFinancialSubjects` (`09a:127`، کلید `hesabKetabFinancialSubjects`) | `subjectId/subjectName` از `financialContext`؛ فهرست تنخواه‌ها از `_financialSubjects`/localStorage |

## ۲. نگاشت پیشنهادی fixture ← اپ (طرح؛ ساخته نشده)
| فیلد fixture | فیلد اپ | وضعیت |
|---|---|---|
| `tab` | `periodData[tab]` (`expense`/`income`) | از کد روشن |
| `y,m` | کلید `archive['y-m']` (و `periodData` برای ماه جاری) | از کد روشن؛ تزریق به `periodData` در برابر `archive` برای ماه جاری **نیازمند تأیید** |
| `d` | `row.day` (رشته) | از کد روشن (`parseInt`) |
| `desc`, `amount`, `account`, `status` | هم‌نام | از کد روشن؛ `amount=0` ⇒ ناقص (`hkAsstStats`) |
| `section` | `sections[].title` (+`id`) | از کد روشن |
| `transfer` | `row.p2p=true` | از کد روشن؛ ردیف‌های p2p مقررات دیگر (دسته `p2p`، `hkCatStampRow` آن را رد می‌کند) |
| `project` | `row.financialContext{accountType:'project', subjectId, subjectName, classification}` + ثبت در فهرست تنخواه‌ها | **نیازمند تأیید جدا** (کدام فیلدها لازم است؛ آیا `classification:'third_party'` لازم است) |
| `cat` | `row.cats=[cat]` **و** `row.catKey = normalize(desc)` | **نیازمند تأیید جدا** — خطر مهم، بخش ۴-۱ |
| `id` | `row.id` یکتا | از کد روشن |

## ۳. تقویم و تاریخ مرجع (از منبع)
- «این ماه/ماه قبل» در دستیار از `hkAsstCY()/hkAsstCM()` می‌آید (`18g-assistant-insights.js:69–82`)، **نه** از ماه نمایش‌داده‌شده: `hkAsstReal()` با کش ۱۰ دقیقه‌ای (`Math.floor(Date.now()/600000)`)؛ اگر `Intl` با تقویم `fa-IR-u-ca-persian` کار کند (`hkAsstIntlOk`) از `getTodayPersian()` (`01a-core.js:1040`، `Intl.DateTimeFormat(...).formatToParts(new Date())`)؛ وگرنه از `currentYear/currentMonth` (پیش‌فرض ۱۴۰۵/۶).
- پس ثابت‌کردن تاریخ مرجع (۱۴۰۵/۰۹/۱۵) = ثابت‌کردن `Date` **پیش از اولین فراخوانی** و دورزدن/ریست کش ۱۰ دقیقه‌ای؛ و برای ماه جاری `periodData`/`currentYear-currentMonth` هم‌خوان.
- معادل میلادی (محاسبهٔ دستی، نه اجرای اپ): ۱۴۰۵/۰۹/۱۵ = **۲۰۲۶‑۱۲‑۰۶** با فرض ۱ فروردین ۱۴۰۵ = ۲۰۲۶‑۰۳‑۲۱ ⇒ **نیازمند تأیید** (رفتار `Intl` و مرز نیمه‌شب با `Asia/Tehran`).
- TTL زمینه: ثابت `900000ms` در `18i:125`، `18j:69`، `18m:307` (هم‌خوان با `harness/reference.json`).

## ۴. مواردی که فقط از کد قابل استنباط نیستند (تأیید جدا لازم)
1. **دستهٔ ذخیره‌شده:** `classify` (`06b:168–176`) فقط وقتی `row.cats` را می‌پذیرد که `row.catKey === normalize(desc)`؛ `hkCatStampRow` (`06b:271`) در غیر این صورت از دیکشنری حدس می‌زند و `cats` را بازنویسی/حذف می‌کند. اینکه ردیف تزریق‌شده بدون `catKey` در مسیر دستیار (`hkAsstRows` فقط `r.cats` را کپی می‌کند) یا با stamping عوض می‌شود، **بدون اجرا معلوم نیست**. اگر stamping اجرا شود، `cat` fixture (که عمداً از مترادف جداست) ممکن است زیر فرمول دیکشنری محصول گم شود.
2. **تنخواه/شخص:** ثبت `financialContext` و فهرست تنخواه‌ها برای `context=project` و `include_project`.
3. **Intl در محیط اجرا:** پشتیبانی `fa-IR-u-ca-persian`، منطقهٔ زمانی، و رفتار fallback.
4. **کش ۱۰ دقیقه‌ای `_hkAsstRealC`:** چگونه در sandbox ریست شود (متغیر سطح اسکریپت).
5. **نمایش `card`** (`hkAsstCardInfo` در ۱۸c): فقط ماه نمایش‌داده‌شده و بدون فیلتر؛ ممکن است عدد کارت را وارد پاسخ کند (روی کانونی اثر ندارد).
6. **ترتیب/هم‌مبلغی** `max/min` و برش `limit` در خروجی ابزار.

## ۵. پیشنهاد گام بعد (پس از تأیید شما)
- تأیید معنایی بخش ۴-۱ با اجرای فقط‌خواندنی (تصمیم ۸) پیش از هر baseline.
- سپس نوشتن مبدل `fixture→archive` و ثبت آن در طرح runner (`harness/README-harness-fa.md`).
