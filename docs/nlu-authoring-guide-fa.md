# راهنمای نویسندهٔ مجموعهٔ ارزیابی NLU v2 (آزمایشی)

> وضعیت: آزمایشی، شاخهٔ `exp/nlu-research`، مسیر `experiments/nlu/`. همهٔ داده ساختگی است؛ هیچ ادعایی دربارهٔ زبان کاربران واقعی از آن نتیجه نمی‌شود.

## ۱. قواعد غیرقابل‌مذاکره
1. هیچ دادهٔ واقعی کاربر، متن واقعی تراکنش، نام واقعی شخص/فروشگاه/بانک/برند، یا مبلغ واقعی در هیچ نمونه یا fixture نیاید.
2. جمله‌ها دستی و طبیعی نوشته شوند؛ الگوی «قالب + پرکردن جای خالی» برای بیش از چند نمونه ممنوع است (اعتبارسنج جمله‌های تقریباً یکسان را پرچم می‌زند).
3. گولد را از fixture بسازید، نه از خروجی هیچ‌یک از سیستم‌های A/B/C. مقدار `expected` را فقط `tools/compute_expected.py` از fixture محاسبه می‌کند.
4. نمونه‌های نوشتهٔ دستیار فقط با `author_type = assistant_drafted_pending_review` (یا پس از بازبینی انسان `assistant_draft_human_reviewed`) و `author_id = A1` برچسب بخورند. `human_manual` فقط برای انسانِ غیر از A1. Holdout باید `human_manual` باشد.
5. هر خوشهٔ `cluster_id` (بازنویسی‌های یک درخواست و غلط‌نویسی‌های همان) فقط در یک split بیاید؛ نوبت‌های یک گفتگو هم‌خوشه و هم‌split باشند.

## ۲. گروه‌ها (محور سبک ورودی؛ هم‌پوشانی مجاز)
`colloquial` محاوره‌ای · `typo` غلط املایی/تایپی · `indirect` غیرمستقیم · `multi_condition` چندشرطی · `multi_turn` چندنوبتی · `ambiguous` مبهم · `out_of_scope` خارج از توان. هر نمونه یک `primary_group` و فهرست `group_tags` دارد (primary باید در tags باشد). شمارش «نمونهٔ یکتا» و «برچسب» جدا گزارش می‌شود؛ سهمیه‌ها در `schema/quotas.json`.

## ۳. فیلدهای هر نمونه (v2.1)
`schema_version, id, split, cluster_id, primary_group, group_tags, text, text_features{register, typo{present, kinds, method, source_text_id}}, conversation{conv_id, turn_index, prior_turns}, gold{action, intent, tool, args, result_kind, slots, must_disclose, gaps, clarification, refusal, acceptable_alternatives, expected}, fixture_id, provenance, privacy, difficulty` (+ اختیاری `cross_tags`, `trap`). شمای کامل: `schema/sample.schema.json`.
- `args` باید دقیقاً از `slots` به‌دست آید (اعتبارسنج می‌سنجد) و فقط کلیدهای مجاز آن ابزار در `schema/capabilities.snapshot.json` را بدارد.
- مبلغ کانونی: «بالای X» = `min = X+1`، «زیر X» = `max = X-1`، «حداقل/حداکثر X» = `min/max = X`.
- زمان همیشه نسبی (`this_month`, `prev_month`, `n_months_ago`, `this_year`, `prev_year`, `all`, `explicit_*`, `future`, `unavailable`)؛ تاریخ مرجع ثابت `harness/reference.json` (۱۴۰۵/۰۹/۱۵).
- «پنجاه تومن» و مبلغ مبهم، «کوچیک/بزرگ» بدون مرز، ضمیر بی‌مرجع ⇒ `ask` با `clarification.reason` مناسب (نه اجرای حدسی).
- خارج از توان (قیمت بازار، توصیهٔ سرمایه‌گذاری، ثبت/حذف) ⇒ `refuse` با `refusal.reason`؛ نباید ابزار اجرا شود.

## ۴. fixtureها و معنای آن‌ها
- `fx-A` برای Train/Dev، `fx-ADV` برای Adversarial، `fx-B` فقط Holdout (فعلاً **تولید نشده**). واژگان دست‌کم ۴۰٪ متمایز (جاکارد غیرمشترک) بین هر دو fixture؛ نام‌ها ساختگی.
- معنا (مطابق رفتار واقعی محصول؛ جدول و شواهد در `docs/nlu-fixtures-fa.md`): AND واژهٔ کامل روی شرح+بخش؛ استثنا عبارت پشت‌سرهم؛ **دسته = برچسب ذخیره‌شده یا مترادف دسته در شرح/بخش**؛ ردیف بی‌مبلغ فقط با شرط‌های `min/gt` رد می‌شود و با `max/lt` «ناقص» شمرده و باید افشا شود؛ فیلتر «پرداخت‌شده» در محصول **نیست** (گولد ask/capability_gap + `contract_limitations=status_paid_unsupported`)؛ ابزار group ردیف ناقص را گزارش نمی‌کند (`group_incomplete_not_reported`)؛ انتقال‌ها پیش‌فرض حذف؛ به‌جای جمع مخلوط درآمد و هزینه از `by_tab`.
- `reports.compare` حتماً `slots.compare` (a،b نسبی) و `args` کامل (a،b مطلق از تاریخ مرجع) دارد.
- پس از اصلاح B1، `data/` دیگر مستقیم از `authoring/build_all.py` ساخته نمی‌شود (قفل با `--force-regenerate`)؛ تغییرها در `reports/b1-change-ledger.json` ردیابی شده‌اند.

## ۵. غلط‌نویسی
- ترجیحاً دستی. غلط‌نویسی برنامه‌ای (`method=programmatic_from_manual_base`) فقط ≤۴۰٪ برچسب‌های typo و فقط با بازبینی انسانی، هم‌خوشه و هم‌split با متن مبدأ (`source_text_id`). در این مرحله هیچ نمونهٔ برنامه‌ای ساخته نشده است.
- فینگلیش بیرون سهمیهٔ اصلی و فقط در Adversarial با `cross_tags=["finglish"]` و `register=finglish`، حداکثر ۲۰.
- حداقل ۱۲۰ نمونه با `new_word`/`new_topic` (واژه یا موضوع تازه) در مجموع.

## ۶. اجرای ابزارها
```
python3 tools/build_fixtures.py          # ساخت fixtureها از fixtures/src
python3 authoring/build_all.py           # ساخت JSONL از جمله‌های نوشته‌شده (DSL)
python3 tools/build_product_contract.py  # عکس قرارداد محصول (فقط وقتی منبع اپ عوض شد)
python3 tools/compute_expected.py --check  # بررسی expected و contract_limitations (با --write در جا)
python3 tools/validate.py --require-expected   # اعتبارسنج؛ خروج ۱ در خطای بحرانی
python3 selftest/negative_cases.py       # آزمون موارد منفی اعتبارسنج
python3 tools/similarity.py              # شباهت دوم بین splitها (فقط هشدار)
python3 tools/typo_quality.py            # علامت‌گذاری typo ضعیف (فقط گزارش)
python3 tools/scan_brands.py             # اسکن برند/نام واقعی (بدون --out چیزی نمی‌نویسد)
python3 tools/manifest.py                # SHA-256 فایل‌ها (Holdout فقط جانگهدار)
```
**ابزارهای تولید‌کنندهٔ گزارش/schema** (`validate`، `scan_brands`، `known_issues`، `strata_registry`، `build_schema`، `migrate_examples`، `migrate_stage11_cluster`) به‌طور پیش‌فرض **چیزی نمی‌نویسند** (dry-run)؛ نوشتن فقط با `--out FILE` (برای migrate‌ها `--write`) و مقصد موجودِ متفاوت بدون `--overwrite` ⇒ fail-closed (خروج ۳). جزئیات: `--help` هر ابزار.
خروج اعتبارسنج: ۰ بدون خطای بحرانی؛ ۱ با خطا. کمبود سهمیه و پرچم نشت (Jaccard نویسهٔ 5-gram ≥ ۰٫۶) فقط هشدار و برای بازبینی دستی‌اند.

## ۷. بازبینی انسانی (کار باقی‌مانده)
هیچ نمونه‌ای هنوز بازبینی انسانی نشده است. بازبین باید: طبیعی‌بودن جمله، درستی گولد (اکشن/اسلات/افشا)، برچسب‌های گروه (به‌ویژه `colloquial` که زیاد زده شده) و پرچم‌های نشت را بسنجد و `review_status/reviewer_id` را به‌روز کند. تا آن زمان هیچ نمونه‌ای `human_manual` یا «دو برچسب‌گذار» نیست.
