#!/usr/bin/env bash
# بررسی آمادگی مک اینتل برای رندر محلی. فقط می‌خواند؛ هیچ رندری انجام نمی‌دهد و چیزی نصب نمی‌کند.
set -u
cd "$(dirname "$0")/.."
ok=1; say() { printf '%s\n' "$*"; }
[ "$(uname -s)" = "Darwin" ] && say "✓ macOS $(sw_vers -productVersion) ($(uname -m))" || { say "✗ این اسکریپت برای macOS است"; ok=0; }
say "— سخت‌افزار —"
system_profiler SPDisplaysDataType 2>/dev/null | grep -E "Chipset Model|VRAM|Metal" | sed 's/^ */  /' || true
sysctl -n machdep.cpu.brand_string 2>/dev/null | sed 's/^/  CPU: /'
say "  RAM: $(( $(sysctl -n hw.memsize 2>/dev/null || echo 0) / 1073741824 )) GB"
say "  دیسک آزاد: $(df -h . | awk 'NR==2{print $4}')"
say "— ابزارها —"
for t in node ffmpeg ffprobe; do command -v $t >/dev/null && say "✓ $t: $($t -version 2>&1 | head -1 | cut -c1-60)" || { say "✗ $t نیست (نصب با brew: brew install node ffmpeg)"; ok=0; }; done
node -e 'process.exit(+process.versions.node.split(".")[0]>=22?0:1)' 2>/dev/null && say "✓ Node ≥ 22" || { say "✗ Node 22 یا بالاتر لازم است (Skill از fetch/WebSocket سراسری استفاده می‌کند)"; ok=0; }
ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libx264 && say "✓ libx264" || { say "✗ libx264 نیست"; ok=0; }
say "— WebGL / GPU (Chrome, ANGLE/Metal) —"
node scripts/gpu-probe.mjs; rc=$?
[ $rc -eq 0 ] || ok=0
say ""
[ $ok -eq 1 ] && say "همه‌چیز آماده است. هنوز رندری اجرا نشده؛ منتظر تأیید مالک." || say "مورد(های) ناقص بالا را برطرف کنید و دوباره اجرا کنید."
exit $((1-ok))
