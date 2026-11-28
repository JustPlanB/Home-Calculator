# پوشش قواعد: JSON Schema در برابر validator (v2.1، بازنگری ب)

`schema/sample.schema.json` (تولید `tools/build_schema.py`؛ ۱۰۱ قاعدهٔ `allOf`) و `tools/validate.py`. نوع/مقدار args از رفتار منبع محصول (`src/js/18c,18g,18h,18i`) و فهرست کلیدها از `schema/capabilities.snapshot.json` (برابر با `HK_ASST_TOOLS` هر ۳۰ ابزار).

## قابل‌بیان در JSON Schema (اجرا در validate.py با `jsonschema`)
- ساختار، enumها، الگوی شناسه/تاریخ/خوشه؛ `additionalProperties:false`.
- action ⇒ فیلدهای مجاز/ممنوع؛ ابزار ⇒ intent و **نوع و مقدار هر arg** (مثلاً `limit` ۱..۲۰۰، `target` صحیح ≥۱، `sort/by/tab/context` enum، `status` فقط `unpaid`، `cats` enum دسته‌ها، رشته‌های غیر-whitespace).
- آرگومان‌های الزامی: `reports.compare` (a،b)، `projects.summary` (project)، `transactions.get` (id)، `insights.goal` (target).
- `time.rel` ⇒ n/year/month؛ `explicit_range` ⇒ الگوی تاریخ معتبر؛ `amount` غیرخالی و ناسازگاری eq/min/max/gt/lt.
- `gaps ∋ future_period` ⇔ `time.rel=future` (هر دو جهت)؛ `contract_limitations ∋ status_paid_unsupported` ⇒ `action=ask` و `gaps ∋ arg_not_supported`.
- provenance/نویسنده، split ⇒ پیشوند id و fixture، typo، multi_turn ⇔ prior_turns.
- `slots.compare` ⇒ a،b با rel معتبر.

## نیازمند validator (قابل‌بیان نیست یا به fixture/چند رکورد نیاز دارد)
- args دقیقاً برابر با slots (`slots_to_args`) و برای compare برابر با `compare_args`.
- `date_from ≤ date_to` (مقایسهٔ مقدارِ دو فیلد؛ مستقیم رد می‌شود).
- `expected` برابر محاسبهٔ fixture؛ `contract_limitations` خودکار برابر محاسبه؛ افشا (`incomplete_rows`, `no_data_period`) و استثنای group.
- یکتایی id/متن، خوشه و گفتگو فقط در یک split، `turn_index` و `prior_turns` هم‌متن با نمونه‌های گفتگو، `source_text_id` موجود و هم‌خوشه.
- سهمیه‌ها، شمارش‌ها (رکورد/متن خام یکتا/متن نرمال‌شدهٔ یکتا)، primary_group، پرچم نشت.
- شباهت دوم و کیفیت typo: `tools/similarity.py`، `tools/typo_quality.py` (فقط هشدار).

## محدودیت‌های شناخته‌شده
- args زمان (`year/month/dateFrom`) در گولد نمی‌آیند (نسبی در slots)؛ ارزش آن‌ها فقط از راه `slots.time` سنجیده می‌شود.
- برای ۱۲۹ نمونهٔ `run_tool` غیرتراکنشی `expected` وجود ندارد (فقط ابزار+args سنجیده می‌شود)؛ فقط `insights.goal` و `reports.compare` اکنون args الزامی دارند.
- مقدار `insights.*` دیگر که محصول خودش بدون خطا می‌پذیرد (مثل `context`) فقط به‌صورت enum بررسی می‌شود.
