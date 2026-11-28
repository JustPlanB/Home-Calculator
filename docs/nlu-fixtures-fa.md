# معناشناسی fixture ارزیابی NLU v2 — مطابق قرارداد واقعی محصول

> آزمایشی (`exp/nlu-research`). مبنا: رفتار نسخهٔ منتشرشدهٔ ۱.۴.۴۵ (ساخت ۶۷۲)، نه تعریف ساده‌شده. `tools/fixture_lib.py` و `tools/compute_expected.py` به کد اپ وابسته نیستند و فقط `experiments/nlu/schema/product-contract.snapshot.json` را می‌خوانند؛ این عکس را `tools/build_product_contract.py` از منبع با SHA-256 فایل و شمارهٔ خط می‌سازد (هیچ کد اپ اجرا نمی‌شود).

## جدول قرارداد (محصول ← fixture)
| قاعده | رفتار محصول (شاهد در `src/js/…`) | پیاده‌سازی fixture | اثر بر دادهٔ فعلی |
|---|---|---|---|
| واژهٔ متنی | AND واژهٔ کامل با پسوندهای `ها/های/ا/ای` روی **شرح + بخش** ردیف؛ تبدیل آوایی `ث→س، ص→س، ذ/ض/ظ/ژ→ز، ط→ت…` (`hkAsstRowTokens`، `hkAsstKey`؛ ۱۸c:۴۷ و ۱۸f) | `row_tokens`، `key`، `has_word` | ۰ نمونه تغییر |
| استثنا (`exclude_terms`) | عبارت پشت‌سرهم (`hkAsstHasPhrase`) | `has_phrase` | ۰ |
| **دسته** | برچسب ذخیره‌شده **یا** مترادف دسته (زیررشتهٔ `key(شرح+بخش)`؛ فقط مترادف با key ≥ ۳ نویسه) — `hkAsstCatHit` + `HK_ASST_PHRASES` (۱۸c:۱۱۰، ۱۱۴) | `cat_hit` (مترادف‌ها از عکس قرارداد) | **۳۹ نمونه**؛ مثلاً «کافه[fun]» زیر خوراکی، «شارژ موبایل[tech]» زیر قبوض |
| **ردیف بی‌مبلغ** | با keepDrafts فقط شرط‌های مبلغ آن را رد می‌کنند: `min`>۰ و `gt`≥۰ رد می‌شوند، `max`/`lt`>۰ رد نمی‌شوند؛ ردیف صفرِ باقی‌مانده «ناقص» است (۱۸c:۶۹، ۸۱–۸۴، ۲۵۰) | `select` | **۶ نمونه** (`zero_amount`): با «کمتر از/تا X» ناقص شمرده می‌شود |
| وضعیت | فقط `unpaid` اعمال می‌شود؛ `paid` وجود ندارد و تحلیل‌گر آن را نمی‌سازد (۱۸c:۹۰، ۱۸d:۳۸۵) | `paid` ⇒ خطا؛ schema فقط `unpaid` را می‌پذیرد | **۸ نمونه** به `ask/capability_gap` + `gaps=arg_not_supported` + `contract_limitations=status_paid_unsupported` تبدیل شد |
| حساب | زیررشتهٔ `norm` (۱۸c:۱۰۳) | `norm(a) in norm(b)` | ۰ |
| انتقال | پیش‌فرض حذف؛ `transferOnly` بدون `includeTransfers` همه را حذف می‌کند، پس `only` هر دو پرچم را می‌سازد (۱۸c:۷۰، ۹۱؛ ۱۸d:۳۸۶) | `slots_to_args` | هیچ نمونهٔ `only` نیست |
| `unionCats` | فقط وقتی `textAny` هم هست اثر دارد | `select`، `slots_to_args` | هیچ نمونه‌ای نیست |
| **ابزار group** | با `keepDrafts` فیلتر نمی‌شود و ردیف ناقص را گزارش نمی‌کند (۱۸c:۲۶۲) | `expected.tool_reports_incomplete=false`؛ `incomplete_rows` برای group در `must_disclose` **نمی‌آید** | ۱۸ نمونه `contract_limitations=group_incomplete_not_reported` (مجموع ردیف ناقص ناگزارش‌شده در `validation-report.json`) |
| مبلغ | `gt/lt` ⇔ `min+1/max−1` (اعداد صحیح) | `canon_amount` | بدون تغییر |
| `by_tab` / جمع مخلوط | محصول درآمد و هزینه را جدا می‌گوید | `by_tab` وقتی `tab` تهی است | در ۰ نمونه به کار رفته (آزموده نمی‌شود) |
| تاریخ مرجع | محصول از `currentYear/currentMonth` زنده می‌گیرد؛ ۱۴۰۵/۰۹/۱۵ فقط تنظیم harness است | `harness/reference.json` | – |
| TTL زمینه | ۹۰۰۰۰۰ms = ۱۵ دقیقه در محصول (۱۸i:۱۲۵، ۱۸j:۶۹، ۱۸m:۳۰۷) | `context_ttl_minutes=15` | همان ثابت محصول؛ با تغییر آن باید هم‌گام شود |

## محدودیت‌هایی که هنوز تصمیم انسانی می‌خواهند
1. **group و ردیف ناقص:** ابزار خام group گزارش نمی‌کند، اما در مسیر زنجیره‌ای (`18l:117` انتخاب با keepDrafts، `18m:248` یادداشت «ردیف ناقص» عمومی) پاسخ نهایی برای همهٔ عملیات ازجمله group آن را می‌گوید. در گولد فقط محدودیت قابل‌اندازه‌گیری ثبت شده؛ افشا نه الزامی است نه ممنوع.
2. **دسته در برابر ردیف:** ۵ نمونه (`ad2-0026..0028`، `ad2-0102`، `ad2-0103`) پس از قرارداد مترادف، خوانش «ردیف» و «دسته» دقیقاً یک مجموعه ردیف می‌دهند (`category_vs_row_alt_equals_primary`)؛ trap و `must_disclose=category_vs_row` آن‌ها ممکن است بی‌اثر باشد.
3. `paid`: نمایش «ask» انتخاب قراردادی است (مثل قاعدهٔ `18k:191/209`)؛ جایگزین: اجرای ناقص با `must_disclose=capability_gap`.

## ردیابی
هر تغییر گولد: `reports/b1-change-ledger.json` (شناسه، دلیل، قبل/بعد، ردیف‌های افزوده/برداشته‌شده با مترادف منطبق، هشدار بازبینی). فهرست ۶۸ نمونهٔ ممیزی: `reports/audit-b1-ids.json`. دستور: `tools/migrate_b1.py` (idempotent). تولید مجدد داده با `authoring/build_all.py` پس از این اصلاح ممنوع است مگر با `--force-regenerate`.
