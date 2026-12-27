#!/usr/bin/env bash
#
# نصب ابزارهای لازم برای ساخت APK در پوشه‌ی tools/vendor
# (بدون Android Studio، بدون Gradle، بدون Android SDK)
#
# منابع:
#   • JDK ............ پکیج pypi به‌نام jdk4py
#   • aapt2 .......... پکیج npm به‌نام aaptjs3 (باینری پیش‌ساخته‌ی لینوکس x64)
#   • ecj / d8 / apksigner / android.jar ... پکیج npm به‌نام @drxiaozhi/minapk
#   • فونت وزیرمتن ... پکیج npm به‌نام vazirmatn
#
# پیش‌نیازها: python3 + pip، node + npm
#
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
V="$ROOT/tools/vendor"
mkdir -p "$V"

log()  { printf '\033[1;36m→\033[0m %s\n' "$*"; }
ok()   { printf '\033[1;32m✓\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31m✗\033[0m %s\n' "$*" >&2; exit 1; }

command -v python3 >/dev/null || die "python3 پیدا نشد."
command -v npm     >/dev/null || die "npm پیدا نشد."

# ---------------------------------------------------------------- JDK
if [ ! -x "$V/jdk/bin/java" ]; then
  log "نصب JDK (jdk4py)…"
  TMP="$(mktemp -d)"
  python3 -m pip install --quiet --target "$TMP/jdk4py" jdk4py >/dev/null 2>&1 \
    || python3 -m pip install --quiet --target "$TMP/jdk4py" --break-system-packages jdk4py >/dev/null 2>&1 \
    || die "نصب jdk4py ناموفق بود."
  mv "$TMP/jdk4py/jdk4py/java-runtime" "$V/jdk"
  rm -rf "$TMP"
fi
ok "JDK: $("$V/jdk/bin/java" -version 2>&1 | head -1)"

# ---------------------------------------------------------------- aapt2
if [ ! -x "$V/aapt2" ]; then
  log "نصب aapt2 (aaptjs3)…"
  (cd "$ROOT/tools" && npm install --no-save aaptjs3 >/dev/null 2>&1)
  SRC_BIN="$ROOT/tools/node_modules/aaptjs3/bin/x64/linux/aapt2"
  [ -f "$SRC_BIN" ] || die "باینری لینوکس aapt2 در پکیج aaptjs3 پیدا نشد."
  cp "$SRC_BIN" "$V/aapt2"
  chmod +x "$V/aapt2"
fi
ok "aapt2: $("$V/aapt2" version 2>&1)"

# ------------------------------------------------- ecj / d8 / apksigner / android.jar
if [ ! -f "$V/d8.jar" ] || [ ! -f "$V/android.jar" ]; then
  log "دریافت ecj / d8 / apksigner / android.jar (minapk)…"
  TMP="$(mktemp -d)"
  (cd "$TMP" && npm pack @drxiaozhi/minapk >/dev/null 2>&1)
  tar xzf "$TMP"/minapk-*.tgz -C "$TMP"
  for f in android.jar ecj-3.45.0.jar d8.jar apksigner.jar; do
    cp "$TMP/package/tools/$f" "$V/$f"
  done
  rm -rf "$TMP"
fi
ok "android.jar: $(du -h "$V/android.jar" | cut -f1) · d8.jar: $(du -h "$V/d8.jar" | cut -f1)"

# ---------------------------------------------------------------- فونت وزیرمتن
if [ ! -d "$V/vazirmatn/package/fonts/webfonts" ]; then
  log "دریافت فونت وزیرمتن (vazirmatn)…"
  TMP="$(mktemp -d)"
  (cd "$TMP" && npm pack vazirmatn >/dev/null 2>&1)
  mkdir -p "$V/vazirmatn"
  tar xzf "$TMP"/vazirmatn-*.tgz -C "$V/vazirmatn"
  rm -rf "$TMP"
fi
ok "فونت وزیرمتن: $(ls "$V/vazirmatn/package/fonts/webfonts" | wc -l) فایل"

echo
ok "ابزارها آماده است. حالا:"
echo "  ۱) node tools/prepare-assets.mjs   # ساخت محتوای آفلاین از روی سایت"
echo "  ۲) bash tools/build-apk.sh         # ساخت امضاشده‌ی namaznegar-1.0.0.apk"
