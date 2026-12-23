# سیستم صحنه (برای پروژهٔ چندهفته‌ای و میزانسن‌های تازه)

## زنجیرهٔ تولید
Blender (پایتون) ← `blender/*.py` ← GLB در `assets/models/` ← Three.js (`src/scene/room.mjs`) ← عکس ثابت (`scripts/render-scene.mjs`) ← (بعد از تأیید) فریم‌ها.

## بازتولید مدل‌ها
1. Blender 4.2.9 LTS: از `download.blender.org/release/Blender4.2/blender-4.2.9-linux-x64.tar.xz` در `/tmp/blender` باز شود (ممکن است پاک شود؛ دوباره دانلود کنید).
2. `blender -b -P blender/export_glb.py` ← human, human_seated, claude, cat.
3. پیش‌نمایش مدل: `blender -b -P blender/render_human.py -- full|head`، `blender -b -P blender/claude_cat.py -- cat|lineup`.

## افزودن میزانسن (صحنهٔ) تازه
- هر میزانسن = یک تابع ساخت در `src/scene/` (مثلاً `office2.mjs`) که مثل `buildRoom()` یک Group برگرداند.
- مدل‌های تأییدشده (آدم، کلود، گربه) دست‌نخورده با `LAYOUT`/موقعیت تازه جایگذاری می‌شوند؛ حالت‌های تازه (ایستاده، نشسته) در `export_glb.py` اضافه می‌شوند.
- زاویه‌های دوربین در `SHOTS` نام‌گذاری شده‌اند؛ برای هر میزانسن مجموعهٔ SHOTS جدا بنویسید.
- نور پشت پنجره فقط با `addBokeh` (بوکهٔ داخل خانه حذف شد).

## فرمان‌ها
`SUB="متن" PW="$(npm root -g)/playwright" node scripts/render-scene.mjs [wide,human,claude,cat,top,statue]` ← `docs/scene/*.png`

## قیدها
بدون رندر نهایی با CPU؛ رندر نهایی فقط روی GPU واقعی. بدون صدا در این مرحله. رنگ‌های اپ ثابت. کامیت فقط با «انجام بده»/«بساز».
