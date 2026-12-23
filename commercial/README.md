# فیلم تبلیغاتی سه‌بعدی «حساب‌کتاب»

فیلم عمودی ۹:۱۶، ۱۲۰ تا ۱۵۰ ثانیه، سه‌بعدی و کم‌چندضلعی، با دیالوگ فارسی؛ توسعه‌دهنده با Claude حرف می‌زند و حساب‌کتاب ساخته می‌شود.

> این پوشه کاملاً جدا از اپ است: هیچ فایلی بیرون از `commercial/` تغییر نمی‌کند و در ساخت APK/`index.html` نقشی ندارد.

## وضعیت
مرحلهٔ ۱ انجام شد؛ مرحلهٔ ۲ (فیلم‌نامه + پیشنهاد بصری) نوشته شد و **منتظر تأیید مالک** است. جزئیات: [PROGRESS.md](PROGRESS.md). هنوز هیچ ویدیویی رندر نشده و هیچ رندر ۳بعدی‌ای اجرا نشده است.

## فهرست مستندات
| فایل | محتوا |
|---|---|
| [PROJECT_PLAN.md](PROJECT_PLAN.md) | مراحل ۱۰‌گانه، معیار پذیرش، ریسک‌ها |
| [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) | معماری رندر قطعی، ماژول‌ها، لب‌سینک |
| [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md) | فیلم‌ها/اسکرین‌شات‌هایی که مالک باید بدهد |
| [COSTS_AND_DEPENDENCIES.md](COSTS_AND_DEPENDENCIES.md) | وابستگی‌ها، مجوزها، هزینه‌ها |
| [SCRIPT_FA.md](SCRIPT_FA.md) | فیلم‌نامهٔ فارسی (پیش‌نویس ۱) |
| [STORYBOARD.md](STORYBOARD.md) | ۴۹ شات، نواحی امن |
| [CHARACTER_DESIGN.md](CHARACTER_DESIGN.md) | شخصیت‌ها، محیط، نور، دوربین + [concept-board](docs/concept/concept-board.png) |
| [docs/MAC_LOCAL_RENDER.md](docs/MAC_LOCAL_RENDER.md) | آماده‌سازی رندر محلی روی مک |
| [docs/REPO_MIGRATION.md](docs/REPO_MIGRATION.md) | انتقال به ریپوی خصوصی مستقل |

## اجرا (محیط فعلی)
```
cd commercial
npm run env:check            # ابزارها + probe GPU (رندر نمی‌کند)
node scripts/script-stats.mjs   # تست منطق زمان‌بندی فیلم‌نامه
node scripts/build-script-md.mjs # بازسازی SCRIPT_FA.md
npm run audio                # صدای فارسی + زیرنویس + ویزم + موسیقی + میکس (≈۵۴ث، رایگان)
./scripts/mac-check.sh       # روی مک اینتل: بررسی GPU/WebGL
```
**رندر سه‌بعدی فقط روی GPU واقعی (مک)؛ هرگز در محیط ابری.**

## قواعد
- هیچ کلید/اطلاعات شخصی/دارایی بی‌مجوز در گیت نرود (`.env.example` و `.gitignore` موجود است).
- هیچ سرویس پولی بدون تأیید صریح مالک.
- اعداد و تراکنش‌های نمایش‌داده‌شده از اپ واقعی می‌آید، نه ساختگی.
