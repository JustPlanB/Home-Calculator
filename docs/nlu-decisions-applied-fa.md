# تصمیم‌های کاربر اعمال‌شده (گفت‌وگوی ۱ از ۴) — نحوهٔ اعمال و ردیابی

> ledger دقیق قبل/بعد: `experiments/nlu/reports/stage11-change-ledger.json`. هیچ تغییری در `main`، کد اپ، workflowها یا release. هیچ baseline/inference/runner/`hkAsstFilter` اجرا نشد؛ freeze و commit/push انجام نشد؛ Holdout/fx-B ساخته نشد؛ provenance انسانی جعل نشد.

| # | تصمیم | نحوهٔ اعمال | فایل |
|---|---|---|---|
| ۱ | group ناقص: limitation + معیار اطلاعاتی؛ فعلی/مطلوب جدا | gold از قبل `contract_limitations`دار بود (بدون تغییر)؛ ثبت جدای رفتار فعلی/مطلوب؛ scorer معیار اطلاعاتی را در `aggregate().informational` می‌شمارد (نه الزامی، نه در FER/UER) | `schema/behavior-contract.json`، `harness/scorer.py` |
| ۲ | paid: ask/capability_gap مطلوب؛ جدا از فعلی | gold همین بود (۸ نمونه)؛ رفتار فعلی فقط static_reading و «اجرانشده» ثبت شد | `schema/behavior-contract.json` |
| ۳ | `product_synonym_artifact` فقط گزارش/strata | عضویت ۷ نمونه در registry؛ gold/expected دست‌نخورده | `reports/strata-registry.json` |
| ۴ | ۵ دام و typo ضعیف فقط علامت | عضویت در registry (`trap_vacuous`، `trap_note_stale`، `typo_weak_kinds`، `typo_sibling_identical`)؛ هیچ بازنویسی | `reports/strata-registry.json` |
| ۵ | c0130: `tr2-0095/0096` خوشهٔ جدا | فقط `cluster_id` دو رکورد ← `c0252`؛ `tr2-0094/0461` در `c0130`؛ هر دو خوشه gold یکنواخت؛ validator بدون خطا | `tools/migrate_stage11_cluster.py`، ledger |
| ۶ | legacy برنددار: خارج از commit | `schema/legacy/` در `.gitignore`؛ فایل حذف/بازنویسی نشد؛ دو اسکریپت وابسته مسیر را از env/پیش‌فرض می‌گیرند و نبود فایل را رد می‌کنند؛ نام‌ها در گزارش ماسک شد | `experiments/nlu/.gitignore`، `tools/scan_brands.py` |
| ۷ | `primary_group` سه paid | **دست‌نخورده**؛ نیازمند بازبین انسانی | — |
| ۸ | `hkAsstFilter` فقط‌خواندنی، مرحلهٔ مستقل | اجرا نشد؛ در نقشهٔ راه (R2) | `docs/nlu-roadmap-to-baseline-fa.md` |
| ۹ | manifest v2/freeze پس از تکمیل | freeze نشد؛ `manifest.json` بدون تغییر (مغایرت مورد انتظار فقط `train.jsonl`)؛ فهرست پوشش `manifest_v2.py` به‌روز | `tools/manifest_v2.py` |
| ۱۰ | بازبین/نویسندهٔ مستقل/Holdout/fx-B/دستگاه | انجام/شبیه‌سازی نشد؛ مانع باقی | — |
| ۱۱ | chain برای ۲۶ نمونه فقط تشخیصی | adapter فقط `chain_match_status_diagnostic_only`؛ scorer هرگز استفاده نمی‌کند (آزموده)؛ stratum توصیفی `chain_delegated_candidates` | adapter، scorer، registry |
| ۱۲ | strata/core تأیید؛ معیارها روی همهٔ نمونه‌ها | `schema/strata-definitions.json` (تأییدشده)، `report_by_strata` (همهٔ نمونه‌ها اول)، registry | scorer، registry |
| A | نبود engine ≠ اثبات legacy؛ source_only جدا و بیرون از headline | `extras.evidence_level` (`source_only` برای legacy، `chain_marker` برای chain)؛ scorer headline بدون source_only و بلوک جدا؛ تغییر نام `non_chain_absent_engine` | adapter، scorer |
| B | زمان: مقایسهٔ معنایی True/False/None | `harness/timecmp.py` فعال در `request_match`؛ adapter بدون تغییر | scorer، timecmp |
| C | نرمال‌سازی طبق spec؛ بدون تبدیل آوایی | NFC، ي/ك، ZWNJ حذف، ارقام، lowercase، کشیدگی، پسوندهای `ها/های/ا/ای`؛ `project/account` بدون تغییر (spec ساکت) | scorer |
| D | S5 جدا؛ ۴ طبقه؛ unmapped reason ⇒ نامشخص؛ coverage و bounds | S5 خارج از FER؛ `classify_unmappable`؛ CCR/refusal سه‌ارزشی؛ هر معیار `{coverage, lower, upper, point_scorable_only, den_all, den_valid}`؛ `args=None` ⇒ نامشخص | scorer |
| E | A3–A6 پس از تثبیت A | A3 (reasonهای واگذارشده)، A4 (`intent=null`)، A5 (نام‌گذاری)، A6 (`tool≠cmd.tool`) با آزمون | adapter |

## نیازمند بازبین مستقل یا دسترسی به اپ
- **بازبین انسانی/نویسندهٔ مستقل:** `primary_group` سه paid؛ trap/typo علامت‌خورده؛ ۸۷۵ رکورد `pending_human_review`؛ Holdout و fx-B؛ تأیید tab استنباطی compare.
- **دسترسی به اپ (اجرای مستقل و تأییدشده):** `hkAsstFilter` روی fixture؛ `cats/catKey`، `financialContext`/تنخواه، Intl/تقویم و کش ۱۰ دقیقه‌ای؛ شکل واقعی `final_message` و رفتار legacy؛ تأیید اینکه ۲۶ نمونه واقعاً به legacy واگذار می‌شوند؛ رفتار فعلی paid و group.
