# رندر محلی روی مک اینتل (آماده‌سازی)

> **فعلاً هیچ رندری اجرا نکنید و از من هم نخواهید.** این صفحه فقط آماده‌سازی و بررسی است. رندر پس از تأیید مالک و پس از موفقیت بررسی زیر.

## ۱. پیش‌نیازها (نصب یک‌بار)
```
brew install node ffmpeg        # Node 22+ (Skill از fetch/WebSocket سراسری استفاده می‌کند)
# Google Chrome یا Microsoft Edge نصب باشد
git clone <ریپوی خصوصی مستقل پروژه> && cd <پوشه>
```
## ۲. بررسی (فقط می‌خواند)
```
./scripts/mac-check.sh
```
خروجی: مدل macOS/CPU/GPU/VRAM/RAM/دیسک؛ Node/ffmpeg/libx264؛ و **probe WebGL با Chrome + ANGLE/Metal**. اگر `renderer` شامل SwiftShader/software بود، اسکریپت با کد ۲ خارج می‌شود: **رندر ممنوع**.
اگر Chrome در مسیر دیگری است: `CHROME_PATH="/path/to/Chrome" ./scripts/mac-check.sh`.

## ۳. نکات مک اینتل
- GPU مجتمع Intel UHD/Iris یا Radeon: از Metal از طریق ANGLE استفاده می‌شود؛ `HalfFloat` render target و MSAA×۴ باید در probe `true` گزارش شوند (`halfFloatRT`, `samples`).
- اگر بوم ۱۰۸۰×۱۹۲۰ با MSAA×۴ کند یا حافظهٔ GPU کم بود، ابتدا پیش‌نمایش ½ اندازه (`--scale 0.5`) و سپس کامل.
- دما/پنکه: رندر با اولویت پایین؛ لپ‌تاپ را به برق بزنید، حالت «خواب» را خاموش کنید.
- فضای دیسک: ۴۵۰۰ فریم JPEG ≈ ۱–۲ گیگ.

## ۴. ترتیب پس از تأیید
`mac-check` ✔ → کنتاکت‌شیت stills → `check.mjs` تمیز → رندر قطعه‌به‌قطعه (foreground) → mux → اعتبارسنجی → تحویل.
