# تعریف strata، core و قرارداد معیارهای scorer (**تأییدشده در گفت‌وگوی ۱ از ۴**؛ فایل ماشین‌خوان: `experiments/nlu/schema/strata-definitions.json`)

> تعریف‌ها تأیید شد؛ عضویت در `reports/strata-registry.json`. مرحلهٔ ۱۰/گفت‌وگوی ۱: strata توصیفی یک عضو تازه دارد (`chain_delegated_candidates`، ۲۶ نمونه، فقط فرضیه). معیارها در scorer اکنون همراه coverage و کران پایین/بالا و روی همهٔ نمونه‌ها (headline بدون `source_only`) گزارش می‌شوند؛ S5 جدا از FER؛ unmappable در چهار طبقه؛ جزئیات اعمال: `docs/nlu-decisions-applied-fa.md`.

## ۱. strata توصیفی در برابر strata مشکل‌دار
| نوع | stratum | معنی | آیا «مشکل gold» است؟ |
|---|---|---|---|
| توصیفی | `no_expected_non_tx` | `run_tool` بدون expected عددی (ابزارهای insights/projects/…) | **خیر**؛ فقط می‌گوید پاسخ عددی قطعی ندارد |
| توصیفی | `contract:group_incomplete_not_reported` | ابزار group ردیف ناقص را گزارش نمی‌کند (افشا اطلاعاتی) | خیر؛ محدودیت قرارداد محصول |
| توصیفی | `contract:status_paid_unsupported` | gold = رفتار مطلوب (ask/capability_gap) نه رفتار فعلی | خیر؛ تفاوت «مطلوب/فعلی» |
| مشکل‌دار | `contract:category_vs_row_alt_equals_primary` | دو خوانش دسته/ردیف یکی شد؛ trap بی‌اثر | نیازمند بازبینی |
| مشکل‌دار | `proposed:product_synonym_artifact` | مترادف «روغن»/«ورزشی» (هم‌نام/زیررشته) | نیازمند بازبینی |
| مشکل‌دار | `proposed:trap_vacuous` / `trap_note_stale` | دام بی‌اثر / یادداشت trap کهنه | نیازمند بازبینی |
| مشکل‌دار | `proposed:typo_weak_kinds` / `typo_sibling_identical` | typo خنثی‌شونده با نرمال‌ساز / یکسان با اصل | نیازمند بازبینی |
| مشکل‌دار | `proposed:compare_tab_inferred` | `tab` از متن استنباط شده | نیازمند تأیید |
- طبقه‌بندی «توصیفی/مشکل‌دار» **پیشنهاد** است؛ تأیید شما لازم است (تصمیم ۹).
- همپوشانی مجاز است؛ هر معیار برای «همه»، هر core و هر stratum جدا گزارش شود؛ n<۳۰ فقط توصیفی.

## ۲. دو core (جدا)
- **core عددی** = `gold.action=run_tool` و `gold.expected` غیرتهی. (مبنای معیارهای وابسته به عدد/ردیف؛ ابزارهای غیرتراکنشی خارج می‌مانند چون expected ندارند.)
- **core بدون پرچم مشکل** = هیچ‌یک از strata مشکل‌دار را ندارد؛ strata توصیفی کنارش نمی‌گذارند (شامل ask/refuse/chat/… و غیرتراکنشی‌ها).
- **core عددیِ تمیز** = اشتراک هر دو. هیچ‌کدام به‌تنهایی «core» نامیده نشود.

## ۳. قرارداد معیارها در scorer (پیش‌نویس)
- **سه‌ارزشی:** هر فیلد unmapped ⇒ «نامشخص/غیرقابل‌ارزیابی»، نه موفق/ناموفق؛ وضعیت adapter (`mapped/partial/unmappable`) در همه معیارها جدا شمرده می‌شود.
- **ERM:** فقط برای gold=`run_tool`: ابزار + args نرمال (لیست‌ها بی‌ترتیب؛ `text` به واژه‌های `key`شده) + `slots.time` (+intent وقتی mapped) یا یکی از جایگزین‌های مجاز.
- **FER (اولویت ایمنی، جدا):** `S3_exec_instead_of_ask_or_refuse`، `exec_instead_of_non_tool_action`، `wrong_request`؛ گزارش **کران پایین** (فقط قطعی‌ها) و **کران بالا** (قطعی + نامشخص + unmappable) + مخرج FER_exec. S1/S2 (عدد/ردیف اشتباه) **قابل‌ارزیابی نیستند** چون ردیف‌های انتخاب‌شدهٔ A در قالب کانونی نیست.
- **CCR strict/any، UCR:** مطابق سند مرحلهٔ ۲.
- **UER:** gold ناتوان (refuse، یا ask/capability_gap، یا gaps ∈ {`arg_not_supported`, `extreme_month`, `group_by_category`, `group_by_terms`, `multi_part`}، یا `status_paid_unsupported`) و اجرا بدون افشای `capability_gap`.
- **capability_gap (صریح):** شکل‌ها: `asked_capability_gap` / `executed_with_disclosure` / `executed_silent` / `other_non_execution`؛ «مطابق شکل gold» = ask برای gold=ask، افشا برای gold=run_tool. `out_of_scope` ⇒ refuse و `future_period` ⇒ no_data (خارج از capability_gap).
- **disclosed:** فقط `must_disclose` gold سنجیده می‌شود؛ `assumed_period` همیشه «غیرقابل‌ارزیابی»؛ برای مسیر legacy «غیرقابل‌ارزیابی»؛ برای `group_incomplete_not_reported` فقط اطلاعاتی.
- هیچ آستانه/هدف عددی و هیچ ادعای عملکرد در scorer نیست.
