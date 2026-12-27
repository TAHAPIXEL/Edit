# نمازنگار — برنامه‌ی اندروید (کاملاً آفلاین)

این مخزن علاوه بر متن اصلی سایت، یک **برنامه‌ی اندروید کاملاً آفلاین** از همان سایت دارد.
کل سایت (HTML/CSS/JS، فونت وزیرمتن، آیکون‌ها) داخل همین فایل APK جاسازی شده است؛ یعنی
برنامه از **همین اجرای اول** بدون هیچ اینترنتی کار می‌کند و هیچ درخواستی به شبکه نمی‌فرستد
(حتی مجوز `INTERNET` هم به برنامه داده نشده است).

به عبارت دیگر: سایت «از ابتدا» روی دستگاه ذخیره است، پس نیازی نیست که بار اول آنلاین باشید
تا حافظه‌ی کش پر شود — خودِ اجرای اول، کل برنامه روی گوشی آماده است.

داده‌های کاربر (رکورد نمازها و تنظیمات) با `localStorage` و `IndexedDB` در حافظه‌ی
خصوصی برنامه روی خود دستگاه ذخیره می‌شود و با بستنِ برنامه پاک نمی‌شود.

---

## 📱 نصب

فایل APK آماده در این مسیر است:

```
dist/namaznegar-1.0.0.apk
```

۱. فایل را به گوشی منتقل کنید (ایمیل، کابل USB، Google Drive و …).
۲. روی فایل بزنید و نصب کنید.
۳. اگر گوشی گفت «نصب از منبع ناشناخته»، در تنظیمات به آن برنامه/مرورگر اجازه‌ی نصب بدهید.

یا با adb:

```bash
adb install dist/namaznegar-1.0.0.apk
```

مشخصات: `minSdk 24` (اندروید ۷.۰ به بالا) · `targetSdk 34` · بدون هیچ مجوزی ·
امضا با طرح‌های v2 و v3.

> **نکته‌ی سازگاری:** متن سایت با Tailwind v4 و CSS مدرن (مانند `color-mix`) استایل شده،
> پس برای دیدن صحیح رنگ‌ها و چیدمان یک گوشی به‌نسبت جدید (اندروید ۹ به بعد با WebView
> به‌روز) توصیه می‌شود. خودِ داده‌ها و منطق برنامه روی نسخه‌های قدیمی‌تر هم اجرا می‌شوند.

---

## 🔨 ساخت مجدد APK

دو راه وجود دارد.

### راه ۱ — بدون Android Studio (اسکریپت)

پیش‌نیاز: `python3` با `pip` و `node` با `npm`.

```bash
bash tools/setup-toolchain.sh     # دریافت ابزارها (JDK، aapt2، ecj، d8، apksigner، فونت)
npm --prefix project ci           # نصب وابستگی‌های سایت
node tools/prepare-assets.mjs     # ساخت محتوای آفلاین از خروجی سایت
bash tools/build-apk.sh           # ساخت و امضای APK → dist/namaznegar-1.0.0.apk
```

ابزارها در `tools/vendor/` دانلود می‌شوند (این پوشه در گیت نیست).

### راه ۲ — Android Studio

پوشه‌ی `android/` یک پروژه‌ی استاندارد Gradle است. آن را در Android Studio باز کنید و
`Build > Build App Bundle(s) / APK(s) > Build APK(s)` را بزنید.

> نکته: اگر محتوای آفلاین را تغییر دادید، قبل از ساخت در استودیو دستور
> `node tools/prepare-assets.mjs` را اجرا کنید تا `android/app/src/main/assets/` به‌روز شود.

---

## 🧩 ساختار پروژه

```
project/                      ← متن اصلی سایت (React + Vite + Tailwind، نسخه‌ی PWA)
android/
  app/src/main/
    AndroidManifest.xml       ← مانیفست (بدون مجوز)
    java/ir/namaznegar/app/
      MainActivity.java       ← پوسته‌ی اندروید: WebView که سایت را از assets می‌خواند
    res/                      ← آیکون‌ها (mipmap)، رشته‌ها و تم برنامه
    assets/                   ← خروجی آفلاین سایت (index.html + fonts/ + icons/)
tools/
  setup-toolchain.sh          ← دریافت ابزارهای ساخت
  prepare-assets.mjs          ← ساخت محتوای آفلاین از سایت
  build-apk.sh                ← خط کامل ساخت APK
  package_apk.py              ← بسته‌بندی و zipalign
dist/                         ← فایل APK نهایی
```

---

## ⚙️ چطور کار می‌کند؟

* `MainActivity` یک `WebView` می‌سازد و صفحه را با آدرس داخلی
  `https://appassets.local/index.html` باز می‌کند.
* همه‌ی درخواست‌های این مبدأ در `shouldInterceptRequest` به فایل‌های `assets/` نگاشت
  می‌شوند؛ پس سایت مثل یک فایل محلی کار می‌کند و هیچ چیزی از شبکه خوانده نمی‌شود.
* لینک فونت گوگل و ثبت سرویس‌ورکر در نسخه‌ی برنامه حذف می‌شوند (چون سایت از قبل داخل
  برنامه است)؛ در نسخه‌ی وب همچنان PWA باقی می‌ماند.
* فونت‌های Vazirmatn (وزن‌های ۳۰۰ تا ۹۰۰) در `assets/fonts/` هستند.
* برای بازگشت از صفحه‌های داخلی سایت، دکمه‌ی بازگشت گوشی به تاریخچه‌ی WebView متصل است.

---

## ❕ نکات

* **امضای برنامه:** اگر APK را دوباره می‌سازید، با همان `keystore` امضا کنید تا بتوانید
  بدون حذف برنامه، نسخه‌ی جدید را روی همان گوشی نصب کنید. آدرس فایل: `tools/vendor/namaznegar.keystore`
  (Alias و رمز: `namaznegar`). این فایل در گیت نیست؛ آن را جایی امن نگه دارید.
* **آپدیت محتوا:** کافی است سایت را در `project/` تغییر دهید، بیلد کنید و
  `node tools/prepare-assets.mjs && bash tools/build-apk.sh` را اجرا کنید.
* **نام و آیکون:** نام برنامه در `android/app/src/main/res/values/strings.xml` و آیکون‌ها در
  `android/app/src/main/res/mipmap-*/` هستند. شناسه‌ی برنامه (`applicationId`) در
  `android/app/build.gradle.kts` و در اسکریپت ساخت (`PKG_NAME`) تعریف شده است.
* اگر بعداً خواستید برنامه به اینترنت دسترسی داشته باشد، خط `<uses-permission android:name="android.permission.INTERNET" />`
  را به `AndroidManifest.xml` اضافه کنید.
