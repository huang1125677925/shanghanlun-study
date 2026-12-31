#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
BT="${ANDROID_BUILD_TOOLS_DIR:-}"
AJ="${ANDROID_PLATFORM_JAR:-}"
if [[ -z "$BT" && -n "$SDK" ]]; then BT="$SDK/build-tools/34.0.0"; fi
if [[ -z "$AJ" && -n "$SDK" ]]; then AJ="$SDK/platforms/android-34/android.jar"; fi
if [[ -z "$BT" || ! -x "$BT/aapt2" ]]; then
  echo 'Set ANDROID_HOME or ANDROID_BUILD_TOOLS_DIR to a valid Android build-tools directory.' >&2
  exit 1
fi
if [[ -z "$AJ" || ! -f "$AJ" ]]; then
  echo 'Set ANDROID_HOME or ANDROID_PLATFORM_JAR to android-34/android.jar.' >&2
  exit 1
fi

JAVAC="${JAVAC:-javac}"
JAR="${JAR:-jar}"
WORK="$ROOT/build/apk_local"
DIST="$ROOT/dist"

cd "$ROOT"
python3 build/build_data.py
python3 build/build_jingluo.py
python3 build/build_jingluo_model.py
python3 build/build_pulse.py
python3 build/build_article_study.py
python3 build/build_widget_data.py
python3 build/build_mindmap.py
if command -v node >/dev/null 2>&1; then
  node --check app/www/app.js
  node --check app/www/article_study.js
  node --check app/www/clinical_evidence_data.js
  node --check app/www/diagnosis_data.js
  node --check app/www/diagnosis_engine.js
  node --check app/www/diagnosis_ui.js
  node --check app/www/jingluo_ui.js
  node --check app/www/pulse_ui.js
  node --check app/www/mindmap_data.js
  node --check app/www/mindmap_ui.js
  node scripts/test_diagnosis_engine.js
fi
cp app/www/index.html app/www/style.css app/www/app.js app/www/data.js \
   app/www/jingluo_data.js app/www/jingluo_model.js app/www/jingluo_ui.js \
   app/www/three.min.js app/www/GLTFLoader.js app/www/pulse_data.js app/www/pulse_ui.js \
   app/www/article_study_data.js app/www/article_study.js app/www/clinical_evidence_data.js \
   app/www/diagnosis_data.js app/www/diagnosis_engine.js app/www/diagnosis_ui.js \
   app/www/mindmap_data.js app/www/mindmap_ui.js android/assets/www/
python3 scripts/validate_data.py

rm -rf "$WORK"
mkdir -p "$WORK/gen" "$WORK/classes" "$WORK/dex" "$DIST"

"$BT/aapt2" compile --dir android/res -o "$WORK/res.zip"
"$BT/aapt2" link --auto-add-overlay \
  -o "$WORK/base.apk" -I "$AJ" \
  --manifest android/AndroidManifest.xml \
  --java "$WORK/gen" -R "$WORK/res.zip"

"$JAVAC" -encoding UTF-8 -source 1.8 -target 1.8 \
  -classpath "$AJ" -d "$WORK/classes" \
  android/src/com/chuangge/shanghanlun/*.java \
  "$WORK/gen/com/chuangge/shanghanlun/R.java"
"$JAR" cf "$WORK/classes.jar" -C "$WORK/classes" .
"$BT/d8" --lib "$AJ" --output "$WORK/dex" "$WORK/classes.jar"

cp "$WORK/base.apk" "$WORK/unsigned.apk"
cp -r android/assets "$WORK/assets"
cp "$WORK/dex/classes.dex" "$WORK/classes.dex"
(
  cd "$WORK"
  zip -q -r unsigned.apk assets classes.dex
  "$BT/zipalign" -f 4 unsigned.apk aligned.apk
)

VERSION="$(python3 -c "import re; print(re.search(r'android:versionName=\"([^\"]+)', open('android/AndroidManifest.xml').read()).group(1))")"
if [[ -n "${SHL_KEYSTORE:-}" ]]; then
  : "${SHL_STORE_PASS:?Set SHL_STORE_PASS when signing}"
  : "${SHL_KEY_PASS:?Set SHL_KEY_PASS when signing}"
  ALIAS="${SHL_KEY_ALIAS:-shl}"
  OUT="$DIST/shanghanlun-study-v$VERSION.apk"
  "$BT/apksigner" sign \
    --ks "$SHL_KEYSTORE" --ks-key-alias "$ALIAS" \
    --ks-pass env:SHL_STORE_PASS --key-pass env:SHL_KEY_PASS \
    --out "$OUT" "$WORK/aligned.apk"
  "$BT/apksigner" verify --print-certs "$OUT"
else
  OUT="$DIST/shanghanlun-study-v$VERSION-unsigned.apk"
  cp "$WORK/aligned.apk" "$OUT"
  echo 'No signing configuration supplied; generated an unsigned APK.'
fi

echo "APK: $OUT"
