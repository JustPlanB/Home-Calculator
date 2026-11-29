# دستورالعمل اجرایی نهایی capture دستیار (طرح؛ اجرا نشده)

وضعیت: **فقط طرح.** هیچ runner/Chromium/Playwright/اپ/`hkAsstFilter` اجرا نشد، هیچ fixtureی به storage تزریق نشد و هیچ خروجی capture وجود ندارد. اجرا فقط با تأیید صریح بعدی کاربر (بخش ۹). منبع: گزارش گفت‌وگوی ۳ + `docs/nlu-fixture-to-app-design-fa.md` + `experiments/nlu/harness/{README-harness-fa.md,raw-capture.schema.json,reference.json}`.

## ۰) هدف و دامنه
یک‌بار اجرای هر ورودی‌ِ نمونه روی اپ ساخته‌شده (main v1.4.45-b762، `index.html` بی‌تغییر)، ثبت خروجی خام در قالب `raw-capture.schema.json` (`capture_version, source, sample_id, system, run_id, input, env, chain, final_message[, timing_ms, peak_ram_mb]`) و سپس تحویل به `adapter_a.py` (نه نمره‌دهی در همین مرحله). داده فقط ساختگی (`fx-A`/`fx-ADV`)؛ نتیجه ادعای زبان کاربر واقعی نیست.

## ۱) Preflight (هر اجرا؛ شکست = توقف، نه ادامه)
1. **مخزن:** شاخه/HEAD/`git status` مطابق آغاز؛ هش `index.html` ساخته‌شده و commit منبع در سربرگ ثبت؛ هش `manifest.json` و فایل‌های داده ثبت و پس از اجرا مقایسه می‌شود.
2. **مرورگر موجود:** فقط Chromium از پیش نصب‌شده (`/opt/pw-browsers/chromium`)؛ هیچ نصب/دانلود. نسخهٔ Chromium/ICU در سربرگ.
3. **شبکهٔ مسدود:** `context.route('**/*', abort)` برای هر درخواست غیر `file://`/غیر صفحهٔ محلی؛ هر درخواست مسدودشده شمرده و در سربرگ گزارش می‌شود (غیرصفر = هشدار؛ برای نیاز واقعی به شبکه = توقف).
4. **تقویم:** در context تازه با `locale='fa-IR'`، `timezoneId='Asia/Tehran'`، ساعت ثابت `page.clock` روی **۲۰۲۶‑۱۲‑۰۶** (= ۱۴۰۵/۰۹/۱۵ مطابق `harness/reference.json`؛ معادل میلادی محاسبهٔ دستی و **باید در preflight با خود `Intl` تأیید شود**: `new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric'}).format(Date)` باید ۱۴۰۵/۹/۱۵ بدهد؛ در غیر این صورت توقف). ثبت `resolvedOptions()`، `hkAsstIntlOk()`، و مقدار `getTodayPersian()`/`hkAsstCY/CM` — در نبود Intl شمسی، شاخهٔ fallback ثابت ۱۴۰۵/۶ (`01a-core.js:1050`) بی‌صدا فعال می‌شود؛ پس شکست preflight.
5. **PRNG:** `addInitScript` برای `Math.random` بذردار (بذر در سربرگ) تا انتخاب تصادفی `hkAsstPick` تکرارپذیر باشد.
6. **fixture→storage:** مبدل ساختگی فقط در `experiments/nlu/` (کد تازه، نیازمند مجوز ج)؛ preflight خروجی مبدل را با شمارش ردیف/جمع fixture می‌سنجد (بدون اجرای دستیار)، و اینکه `row.catKey === normalize(desc)` برای ردیف‌های دسته‌دار برقرار است (`06b:168-176`).
7. **سلامت صفحه:** بارگذاری، نبود خطای console، وجود `window.hkAsstAsk`، و ابزار coverage (بند ۴) قابل‌استفاده.
8. **سقف‌ها:** timeout هر نمونه، سقف خطا، فضای دیسک، پوشهٔ خروجی خالی/صریح خارج از مخزن.

## ۲) ایزولاسیون و اجرای یک‌باره
- برای هر نمونه یک **context/page جدید** (storage خالی ⇒ حالت درونی `_hkAsstChainState/_hkAsstCtx/_hkAsstPending/_hkAsstLastTarget` و کش ۱۰دقیقه‌ای `hkAsstReal` صفر)، سپس seed ساختگی، سپس ساعت ثابت **پیش از** اولین فراخوانی.
- ورودی تک‌نوبتی: دقیقاً یک بار `window.hkAsstAsk(text)`. چندنوبتی: `prior_turns` همان نمونه به ترتیب در همان صفحه (بدون ثبت) و سپس نوبت هدف (ثبت).
- هیچ اجرای جدا برای chain و legacy: `hkAsstAsk` خودش chain را می‌خواند و در صورت null به legacy می‌رود (`18b:260-261`).

## ۳) داده: فقط ساختگی
- `fx-A`/`fx-ADV` ساختگی‌اند؛ هیچ پروفایل/حساب/storage واقعی. ورودی‌ها از `data/{train,dev,adversarial}` (متن ساختگی). Holdout/fx-B وجود ندارند و ساخته نمی‌شوند.
- خروجی `data` ابزار در capture فقط خلاصه (count/sum/تعداد ردیف) ذخیره می‌شود؛ متن ردیف‌های ساختگی لازم نیست.

## ۴) تشخیص legacy/chain بدون استنتاج از نبود `engine`
- روش اصلی (بدون تغییر کد اپ): **CDP precise coverage** با شمارندهٔ فراخوانی `hkAsstAskChain`، `hkAsstChain`، `hkAsstAskLegacy` (و `hkAsstGuideStep`) پیش/پس از هر فراخوانی؛ `engine_trace = {chain_called, chain_returned_null(استنباط از legacy_called), legacy_called, guide}`.
  - فقط chain ⇒ مسیر chain؛ chain + legacy ⇒ **واگذاری**؛ فقط legacy ⇒ موتور legacy (کلید داخلی) یا نبود chain؛ guide ⇒ جدا.
  - شاخه‌های واگذاری شناخته‌شده: خطای chain (`18m:309`)، `typo_corrected` (`18m:312`)، clarify بی‌پرسش یا دلیل‌های `not_understood|analyzer_error|bad_spec|matcher_error|empty` (`18m:313`)، غیر‌answer (`18m:332`).
- **اگر coverage برای توابع محلی دقیق نبود** (نیازمند آزمون preflight روی یک ورودی ساختگی): جایگزین = نسخهٔ *موقتِ* `index.html` با ردیاب یک‌خطی در دو تابع، **بیرون مخزن**، پس از تأیید جدا (مجوز د)؛ فایل اصلی دست‌نخورده.
- adapter باید `engine_trace` را بر «نبود `engine`» مقدم بداند (تغییر adapter فقط پس از تأیید جداگانه؛ در این گفت‌وگو انجام نشد).

## ۵) ثبت کامل خروجی
برای هر نمونه (JSONL، یک خط):
`input{text,prior_turns,conv}`، `env{clock_header_ref, seed, chromium, icu, locale, tz, intl_ok, blocked_requests}`، `engine_trace`، `final_message{role,kind,text,decision,why,engine,suggestions,final,chipRaw,unknown}`، `chain` (فقط اگر `engine:'chain'` یا قابل‌دسترس؛ وگرنه null با دلیل)، `cmd{tool,args,explain,intent,understood,corrections,followUps,yearExplicit,catAmb,rawQ}`، `clarification.question` (متن نمایش‌داده‌شده)، `data_summary`، `side_effects`، `timing_ms`، `console_errors`، `exception`.
شکل واقعی هر فیلد **نیازمند capture واقعی** است؛ ثبت بدون حدس و بدون نگاشت (نگاشت کار adapter است).

## ۶) کنترل side effect
- navigate (`setTimeout` ۲۸۰ms + زیرمنو ۴۵۰ms؛ `18i:73-80`) و theme (`applyTheme` فوری؛ `18i:108`) هنگام **parse** رخ می‌دهند (نه در Finish).
- پس از فراخوانی: انتظار ثابت ۱ ثانیه (با ساعت ثابت: `clock.runFor`)، سپس ثبت `data-theme` پیش/پس، `location.hash`/تب فعال، `localStorage` تغییرکرده‌ها (فقط کلیدها)، `showToast`. بعد context دور ریخته می‌شود (ماندگاری تم/ناوبری نشت نمی‌کند).
- هیچ کلیک/ورودی اضافه؛ هیچ ذخیرهٔ اصطلاح یا ثبت ردیف واقعی.

## ۷) Determinism و خطا
- هر نمونه ۲ بار در contextهای جدا (فاز آزمایشی: همه یا زیرمجموعهٔ تصادفی بذردار)؛ مقایسهٔ canonical (حذف `timing_ms` و فیلدهای زمان‌بندی). معیار: ۱۰۰٪ یکسان؛ در غیر این صورت `nondeterministic` و خروج از headline (ثبت علت).
- خطا/timeout/crash ⇒ رکورد با `exception` و کد (`CAPTURE_TIMEOUT|CAPTURE_EXCEPTION|CAPTURE_PRECONDITION`) ⇒ در adapter `harness_error` (نه حدس)؛ سقف خطا ۲٪ ⇒ توقف خودکار.

## ۸) توقف و پاک‌سازی
- خروجی **append-only** در مسیر صریح خارج از مخزن + ledger id‌های انجام‌شده (قابل ادامه)؛ فایل `STOP` در پوشهٔ خروجی یا SIGINT ⇒ توقف پس از نمونهٔ جاری.
- `finally`: بستن page/context/browser و حذف پوشهٔ پروفایل موقت؛ پس از پایان: بررسی هش‌های مخزن (تغییر = شکست) و `git status` برابر آغاز.
- هیچ نوشتنی در مخزن (به‌جز در صورت تأیید جدا: نتایج در `experiments/nlu/` به‌صورت untracked).

## ۹) مجوزهای لازم از کاربر (جداگانه؛ هیچ‌کدام تاکنون داده نشده)
| # | مجوز | چرا |
|---|---|---|
| الف | اجرای **کد اپ** (`index.html` main v1.4.45-b762) در Chromium headless همین ماشین، شامل `hkAsstFilter` و ابزارهای دستیار | تنها راه capture واقعی |
| ب | اجرای Chromium/Playwright پیش‌نصب‌شده (بدون نصب/دانلود) و بستن شبکه | محیط capture |
| ج | نوشتن مبدل `fixture→storage` و runner (کد تازه فقط در `experiments/nlu/`) | امروز وجود ندارد |
| د | روش تشخیص موتور: coverage (ترجیحی)، و در صورت ناکافی‌بودن نسخهٔ ردیاب‌دار موقت بیرون مخزن | `engine_trace` |
| هـ | ساعت مرجع (۱۴۰۵/۰۹/۱۵ = ۲۰۲۶‑۱۲‑۰۶ پس از تأیید Intl)، `Asia/Tehran`، بذر `Math.random` | تثبیت |
| و | تصمیم‌های معنایی D1/T1/T2/N1/M3 (پیش از **نمره‌دهی**، نه پیش از capture خام) | scorer/normalization |
| ز | مسیر خروجی capture (خارج از مخزن) و اجازهٔ نوشتن آن؛ و آیا نتایج untracked در مخزن بیایند | ذخیره |
| ح | اجازهٔ اجرای adapter روی خروجی capture و (جدا) هر نمره‌دهی/baseline | پس از capture |
هیچ ادعای زبان کاربر واقعی از این capture مجاز نیست؛ Holdout/fx-B/بازبین/دستگاه واقعی برای ادعای علمی همچنان لازم‌اند.
