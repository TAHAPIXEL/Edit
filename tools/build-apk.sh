#!/usr/bin/env bash
#
# ساخت APK نمازنگار — بدون Android Studio، بدون Gradle، بدون اینترنت در دستگاه هدف.
#
# این اسکریپت همان کاری را می‌کند که Gradle در Android Studio انجام می‌دهد:
#   aapt2 (منابع) ← ecj (کامپایل جاوا) ← d8 (تبدیل به dex) ← بسته‌بندی و zipalign ← apksigner
#
# پیش‌نیازها: tools/setup-toolchain.sh اجرا شده باشد (ابزارها در tools/vendor).
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
V="$ROOT/tools/vendor"
SRC="$ROOT/android/app/src/main"
BUILD="$ROOT/android/app/build/manual"
OUT_DIR="$ROOT/android/app/build/outputs/apk/release"

PKG_NAME="ir.namaznegar.app"
VERSION_CODE=1
VERSION_NAME="1.0.0"
MIN_SDK=24
TARGET_SDK=34
APP_NAME="نمازنگار"

log()  { printf '\033[1;36m→\033[0m %s\n' "$*"; }
ok()   { printf '\033[1;32m✓\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31m✗\033[0m %s\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- ابزارها
JAVA="$V/jdk/bin/java"
[ -x "$JAVA" ] || JAVA="$(command -v java || true)"
[ -n "$JAVA" ] || die "java پیدا نشد. ابتدا tools/setup-toolchain.sh را اجرا کنید."

AAPT2="$V/aapt2"
ANDROID_JAR="$V/android.jar"
ECJ_JAR="$V/ecj-3.45.0.jar"
D8_JAR="$V/d8.jar"
APKSIGNER_JAR="$V/apksigner.jar"

for f in "$AAPT2" "$ANDROID_JAR" "$ECJ_JAR" "$D8_JAR" "$APKSIGNER_JAR"; do
  [ -f "$f" ] || die "ابزار پیدا نشد: $f — ابتدا tools/setup-toolchain.sh را اجرا کنید."
done
[ -f "$SRC/assets/index.html" ] || die "محتوای برنامه آماده نیست — ابتدا tools/prepare-assets.mjs را اجرا کنید."

# ---------------------------------------------------------------- آماده‌سازی
log "پاک‌سازی و ساخت پوشه‌های موقت"
rm -rf "$BUILD"
mkdir -p "$BUILD/res" "$BUILD/classes" "$BUILD/dex" "$BUILD/apk" "$OUT_DIR"

# مانیفست: aapt2 به خصوصیت package نیاز دارد. آن را فقط در نسخه‌ی موقت تزریق می‌کنیم
# تا مانیفست اصلی با namespace گرادل سازگار بماند.
MANIFEST="$BUILD/AndroidManifest.xml"
if grep -q 'package="' "$SRC/AndroidManifest.xml"; then
  cp "$SRC/AndroidManifest.xml" "$MANIFEST"
else
  sed "s/<manifest xmlns:android=/<manifest package=\"$PKG_NAME\" xmlns:android=/" \
    "$SRC/AndroidManifest.xml" > "$MANIFEST"
fi
grep -q "package=\"$PKG_NAME\"" "$MANIFEST" || die "تزریق package به مانیفست ناموفق بود."

# ---------------------------------------------------------------- ۱) منابع
log "گام ۱ از ۶ — کامپایل منابع با aapt2"
"$AAPT2" compile --dir "$SRC/res" -o "$BUILD/res/compiled.zip"

log "گام ۲ از ۶ — پیوند منابع و ساخت APK پایه (همراه با assets)"
"$AAPT2" link \
  -o "$BUILD/apk/resources.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$MANIFEST" \
  -A "$SRC/assets" \
  --min-sdk-version "$MIN_SDK" \
  --target-sdk-version "$TARGET_SDK" \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --auto-add-overlay \
  "$BUILD/res/compiled.zip"
ok "APK پایه ساخته شد"

# ---------------------------------------------------------------- ۲) جاوا ← class
log "گام ۳ از ۶ — کامپایل کد جاوا با ecj"
mapfile -t JAVA_FILES < <(find "$SRC/java" -name '*.java')
[ "${#JAVA_FILES[@]}" -gt 0 ] || die "هیچ فایل جاوایی پیدا نشد."
"$JAVA" -jar "$ECJ_JAR" -source 8 -target 8 -encoding UTF-8 \
  -bootclasspath "$ANDROID_JAR" \
  -classpath "$ANDROID_JAR" \
  -d "$BUILD/classes" \
  "${JAVA_FILES[@]}"

# ---------------------------------------------------------------- ۳) class ← dex
log "گام ۴ از ۶ — تبدیل به dex با d8"
mapfile -t CLASS_FILES < <(find "$BUILD/classes" -name '*.class')
"$JAVA" -cp "$D8_JAR" com.android.tools.r8.D8 \
  --min-api "$MIN_SDK" \
  --lib "$ANDROID_JAR" \
  --output "$BUILD/dex" \
  "${CLASS_FILES[@]}"
[ -f "$BUILD/dex/classes.dex" ] || die "فایل classes.dex ساخته نشد."

# ---------------------------------------------------------------- ۴) بسته‌بندی + zipalign
log "گام ۵ از ۶ — افزودن classes.dex و تراز کردن (zipalign)"
python3 "$ROOT/tools/package_apk.py" \
  "$BUILD/apk/resources.apk" "$BUILD/dex/classes.dex" "$BUILD/app-aligned.apk"

# ---------------------------------------------------------------- ۵) امضا
log "گام ۶ از ۶ — امضای APK"
KS="$V/namaznegar.keystore"
ALIAS="namaznegar"
PASS="namaznegar"
KEYTOOL="$V/jdk/bin/keytool"
[ -x "$KEYTOOL" ] || KEYTOOL="$(command -v keytool || true)"
if [ ! -f "$KS" ]; then
  log "ساخت keystore جدید (برای امضای آپدیت‌ها همین فایل را نگه دارید) …"
  [ -n "$KEYTOOL" ] || die "keytool پیدا نشد."
  "$KEYTOOL" -genkeypair -alias "$ALIAS" -keyalg RSA -keysize 2048 -sigalg SHA256withRSA \
    -validity 10000 -keystore "$KS" -storetype PKCS12 -storepass "$PASS" -keypass "$PASS" \
    -dname "CN=Namaznegar, OU=Namaznegar, O=Namaznegar, C=IR" >/dev/null 2>&1
fi
[ -f "$KS" ] || die "keystore پیدا نشد: $KS"

"$JAVA" -jar "$APKSIGNER_JAR" sign \
  --ks "$KS" \
  --ks-key-alias "$ALIAS" \
  --ks-pass "pass:$PASS" \
  --key-pass "pass:$PASS" \
  --v1-signing-enabled false \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --v4-signing-enabled false \
  --out "$OUT_DIR/namaznegar-$VERSION_NAME.apk" \
  "$BUILD/app-aligned.apk"

APK="$OUT_DIR/namaznegar-$VERSION_NAME.apk"
SIZE="$(wc -c < "$APK" | tr -d ' ')"

# کپی در پوشه‌ی dist تا به‌راحتی قابل دسترسی و دانلود باشد
mkdir -p "$ROOT/dist"
cp "$APK" "$ROOT/dist/namaznegar-$VERSION_NAME.apk"

echo
ok "APK آماده است: dist/namaznegar-$VERSION_NAME.apk ($SIZE بایت)"
echo
echo "  نصب با adb:   adb install dist/namaznegar-$VERSION_NAME.apk"
echo "  یا فایل را به گوشی ببرید و نصب کنید (نصب از منبع ناشناخته باید فعال باشد)."
