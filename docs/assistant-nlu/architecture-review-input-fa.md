# ورودی بازبینی معماری موتور فهم زبان (فقط استخراج؛ بی تغییر)

منبع: کد `shadow/nlu/*.js`، بررسی‌شده با فهرست توابع و جست‌وجوی هدفمند. سند `docs/assistant-nlu/stage-E1-design-fa.md`. هیچ کد یا آزمونی اجرا یا تغییر داده نشد.

## ۱. `shadow/nlu/hk-nlu-v2.js` (۱۹۴ خط)

### وابستگی و خروجی
- **پیش‌نیاز:** `root.HKNLU` و `HKNLU.Context`. اگر نباشند خطا می‌دهد (خط ۱۲).
- **خروجی:** `root.HKNLU2 = { version: 2, parse, newState, resolve, gate, time, turn, commit }`.
- **ثابت‌ها:**
  - `STEMS`، `VERB_RE`: فعل اول‌شخص با ستاک‌های محدود.
  - `IMPER_RE`: فرمان.
  - `META_DIALOGUE_RE`: «سؤال/می‌پرسی».
  - `PRESENT_RE`: `(جدول|نمودار|چارت|گراف)(ش|شو|شون|شم)?`.
  - `ALL_GROUP`: الگوی «همه» برای تنخواه، شخص و حساب.
  - `EXPLICIT`: دلیل‌های ارجاع صریح.
  - `SUBJ`: `row_term` و `category`.
  - `STOCK`: `balance`، `debt`، `entity_list`.

### توابع
| تابع | ورودی ← خروجی | کار |
|---|---|---|
| `speechAct(R1, tags, text)` | ← `{ kind, verb?, evidence }` | ترتیب: `meta_dialogue` (پرسشی `why` + `META_DIALOGUE_RE`) > `social` (یعنی `R1.act` برابر `chat` است) > `question` (`؟`/`QW`/`MEAS`/`CHAND`) > `command` > `statement` (`VERB_RE`) > `noun_phrase` > `fragment` |
| `parse2(text, world)` | ← Request v2 | ابتدا `N.parse(text, world, {tags:true})` را صدا می‌زند، یعنی L0–L2 و L3 نسخهٔ ۱، و از خروجی و برچسب‌های آن قاب v2 را می‌سازد |
| `newState()` | ← `{ last, pending, turn }` | |
| `resolve2(R, S, world)` | ← Request حل‌شده و `provenance` | L4: ادغام فیلدبه‌فیلد |
| `answerPending(text, R, S)` | ← Request یا `null` | فقط برای `ambiguity.reason === 'tab_switch_subject'` |
| `gate2(req, S)` | ← `{ route, reason \| kind \| via }` | L6 |
| `time2(req, world)` | ← زمان حل‌شده | L5: `N.Context.timePolicy` را صدا می‌زند |
| `turn(text, world, S)` | ← `{ request, gate, time, state_turn }` | `parse2` ← `answerPending` یا `resolve2` ← `gate2` ← `time2` |
| `commit(S, t, result)` | | فقط با `route === 'execute'` و بی خطا، `S.last` می‌شود، همراه با `empty` و `mentions`. در `clarify`، فقط `S.pending` |

### Request v2 (فیلدهایی که `parse2` می‌سازد)
`v`، `text`، `tokens`، `speech_act`، `measure{op, compare, group_by[], limit, sort, idx}`، `presentation{kind, origin}`، `txn_type{value, origin}`، `subject[{type, scope, values, origin, evidence?}]`، `exclude` (همیشه `[]`)، `amount`، `time`، `dependency`، `correction`، `ambiguity[{field, reason, candidates, data_dependent, source, specificity, evidence?}]`، `meta`، `v1`، `v1act`، `v1_ambiguity_dropped?`، `evidence`، `unresolved`.

### روش تشخیص
- **نوع درخواست:** خروجی v1 (`R1.output`، `R1.measure`) به `measure.op` نگاشت می‌شود:
  - `list` ← `rows`
  - `ranking` ← `breakdown[category]`
  - `chart` ← `breakdown`، یا `op=null` وقتی نمودارِ وابسته باشد
  - `compare` ← `sum` به‌اضافهٔ `compare.axis=time`
  - بقیه هم‌نام
  
  به‌اضافه: `PROJW` + «همه» + `BAL/DEBT` یعنی `balance`. نمودار، جدول و `presentation` مستقل‌اند.
- **عدد:** v2 روش جدا ندارد. `amount` و `limit` از v1 (L2) می‌آیند.
- **زمان:** فقط وقتی منشأ v1 `explicit` یا `relative_to_open` باشد کپی می‌شود. در غیر این صورت `unspecified`، که `time2` با `timePolicy` حل می‌کند. آیتم‌های مقایسه هم از v1 می‌آیند.
- **موجودیت:** `R1.ents` بر اساس نوع گروه می‌شوند (`one` و `many`). `all` با الگوی `ALL_GROUP`، و `unknown` با «یه/یک + تنخواه».
- **نوع تراکنش:** از برچسب‌های `TAB` (دو نوع یعنی `both` و `group_by=txn_type`)، `TXN` (یعنی `both`)، دسته (یعنی `expense`)، وگرنه `unspecified`.
- **ابهام:** ابهام v1 به `specificity` ۰ یا ۲ تبدیل می‌شود. ابهام v2 (`statement_without_request`، `entity_unknown`) `specificity` ۳ دارد. ابهام v1 کنار می‌رود وقتی v2 برداشت دارد یا شاهدش را مصرف کرده است.
- **زمینه (`resolve2`):**
  - فیلدهای نامعلوم (`measure.op`، `presentation=default`، `txn_type=unspecified`، `time=unspecified`) از `S.last` می‌آیند.
  - `narrowed`: `both` ← یک نوع.
  - `switched`: درآمد ↔ هزینه. با `N.termInTab` اگر نام ردیف در هر دو نوع باشد، `ambiguity: tab_switch_subject` ساخته می‌شود.
  - نتیجهٔ صفر: `dropFilters`.
  - اعتراض، ترتیبی، و مقایسهٔ یک‌طرفه هم پوشش دارند.

### محدودیت‌ها (از کد)
- `exclude` همیشه خالی است.
- `STEMS` فقط ۱۹ ستاک دارد.
- `answerPending` فقط یک نوع ابهام را پوشش می‌دهد.
- بررسی داده‌محورِ هم‌نام فقط در `resolve2` (تعویض نوع) هست، نه در `gate2`.
- `speechAct` برای `question` به `؟` یا `QW` وابسته است.
- عدد، تاریخ و واژه‌نامه کاملاً به v1 وابسته‌اند.

## ۲. سند طراحی E1 (`stage-E1-design-fa.md`)
- **اصل:** «یک مفهوم، یک فیلد، با نامعلوم صریح». `null` هرگز دو معنا ندارد.
- **ساختار:** همان فیلدهای بخش ۱، به‌اضافهٔ `route` (که فقط L6 می‌نویسد) و `provenance`. مقادیر مجاز:
  - `txn_type`: `income | expense | both | unspecified`
  - `subject.scope`: `one | many | all | unknown`
  - `presentation.kind`: `default | text | table | list | chart`
  - `speech_act.kind`: ۸ حالت
- **مسئولیت لایه‌ها:**

| لایه | مسئولیت |
|---|---|
| L0 | `tokens` |
| L1 | برچسب، و رده‌های تازه: فعل، حرف ربط مرکب، فرا-گفتگو، گروه |
| L2 | عدد، بازه، پیوند ماه + سال |
| L3 | قاب، بی پیش‌فرض |
| L4 | ادغام فیلدبه‌فیلد |
| L5 | زمان |
| L6 | `route` و ابهام داده‌محور |

- **قرارداد:** هر لایه فقط فیلدهای خودش را می‌نویسد. فیلدی که منشأ `message` دارد، در لایهٔ بعد بازنویسی نمی‌شود.
- **فاصلهٔ سند با کد:**
  - رده‌های L1 و پیوند ماه + سال در L2 در سند آمده‌اند، ولی در کد v2 **پیاده نشده‌اند**. برای E2 مانده‌اند.
  - ابهام داده‌محور در L6 برای E3 مانده است.

## ۳. `shadow/nlu/hk-nlu.js` (موتور سایهٔ v1، ۴۲۲ خط)
- **توابع:** `normChar`، `tokenize`، `L` (ساخت `LEX`)، `stems`، `dist` (فاصلهٔ ویرایشی)، `buildEntityIndex`، `tagTokens`، `parse` (با `opts.tags`)، `parse1`، `finish`، `worldFromApp`، `termInTab`.
- **خروجی:** `root.HKNLU = { version, parse, tokenize, worldFromApp, termInTab, _key }`.
- **حفظ‌شده در v2:** v2 این‌ها را با فراخوانی v1 به کار می‌برد، نه با بازنویسی:
  - یکسان‌سازی (L0)
  - واژه‌نامه، ریخت‌شناسی پسوند و غلط‌یابی (L1)
  - نقش عدد و بازه (L2)
  - نمایهٔ موجودیت از world
  - تشخیص گپ، متا و خارج از دامنه
  - وابستگی (`dependency.reasons`)
  - `correction`
- **کنار گذاشته‌شده یا تغییرکرده در v2:**
  - `R1.output` و `R1.tab` به‌عنوان تصمیم نهایی کنار رفته‌اند و فقط به فیلدهای v2 نگاشت می‌شوند.
  - پیش‌فرض نوع «هزینه» برای نمودار و رتبه دیگر به `txn_type` منتقل نمی‌شود.
  - `R1.ask` عمومی دیگر قطعی نیست و fallback است.
  - L4، L5 و L6 نسخهٔ ۱ (`hk-nlu-context.js`: `resolve`، `plan`، `gate`) را v2 صدا نمی‌زند، **جز** `timePolicy`.
- **نامشخص:** اینکه آیا همهٔ قاعده‌های `parse1` در مسیر v2 اثر یکسان دارند یا نه، از کد به‌تنهایی قابل تأیید نیست.

## ۴. وضعیت اتصال
- **مستقل از runtime:**
  - `src/`، `index.html` و `scripts/` هیچ ارجاعی به `HKNLU`، `hk-nlu` یا `shadow/nlu` ندارند (جست‌وجو: ۰ نتیجه).
  - `src/parts.txt` هیچ مدخل `nlu` ندارد. پس در APK نمی‌آید.
- **استفاده‌کننده‌ها (فقط آزمون):**
  - `tests/nlu-regress/shadow.js`
  - `tests/nlu-regress/shadow-c.js`
  - `tests/nlu-regress/shadow-v2.js`
  - `tests/assert/nlu-shadow-zero.spec.js`
- **وابستگی‌ها برای استفاده در نرم‌افزار:** این‌ها فقط در `worldFromApp` در `hk-nlu.js` هستند و همه فقط خوانده می‌شوند:
  - `loadFinancialSubjects`
  - `ledgerPeopleList`
  - `iterAllPeriodData`
  - `selectedBankAccounts`
  - `HK_ASST_CAT_LABELS`
  - `localStorage[STORAGE_KEY + '_catCustom']`
  - `currentYear` و `currentMonth`
  - `getTodayPersian`

  ترتیب بارگذاری: `hk-nlu.js` ← `hk-nlu-context.js` ← `hk-nlu-v2.js`. هیچ ابزار مالی صدا زده نمی‌شود، چون L7 تا L9 نیستند.
- **فقط آزمایشی:**
  - کل `shadow/nlu/*`.
  - `QueryPlan` در `hk-nlu-context.js` (`plan`)، چون به ابزاری وصل نیست.
  - `commit` با `result.empty` که در آزمون‌ها با oracle شبیه‌سازی می‌شود.
  - `MSG` در `hk-nlu-context.js`: متن پرسش‌ها، که به کاربر نمایش داده نمی‌شود.
- **نامشخص:**
  - رفتار در WebView اندروید، چون آزموده نشده.
  - کارایی روی دادهٔ واقعی بزرگ، چون اندازه‌گیری نشده.
