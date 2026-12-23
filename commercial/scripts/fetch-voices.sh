#!/usr/bin/env bash
# دانلود مدل‌های صدای فارسی Piper (رایگان، محلی) از ریلیز عمومی k2-fsa/sherpa-onnx (قالب onnx + tokens + espeak-ng-data).
# مجوز: amir = CC0 (طبق MODEL_CARD)؛ gyro = «See URL» (مبهم؛ پیش از استفادهٔ تجاری باید روشن شود).
# پیش‌نیاز: python3 -m pip install onnxruntime numpy ؛ espeak-ng (برای واج‌ساز).
set -euo pipefail
cd "$(dirname "$0")/../assets/voices"; mkdir -p piper && cd piper
for n in amir gyro reza_ibrahim ganji ganji_adabi; do
  [ -f "$n/fa_IR-$n-medium.onnx" ] && { echo "✓ $n موجود"; continue; }
  tmp=$(mktemp -d); curl -fsSL -o "$tmp/$n.tar.bz2" "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-fa_IR-$n-medium.tar.bz2"
  mkdir -p "$n" && tar xjf "$tmp/$n.tar.bz2" -C "$n" --strip-components=1 && rm -rf "$tmp"
  echo "✓ $n دانلود شد"; sha256sum "$n/fa_IR-$n-medium.onnx"; head -12 "$n/MODEL_CARD" | grep -iE "license|dataset" || true
done
