# روان استودیو (Ravan Studio)

یک اپ تدوین آفلاین اندروید با رابط فارسی/RTL، ساخته‌شده با Kotlin و Jetpack Compose. پروژه‌ها و برش‌های تایم‌لاین به‌صورت محلی با Room نگه‌داری می‌شوند و رسانه از Storage Access Framework انتخاب می‌شود؛ هیچ حساب، backend یا ارسال خودکار رسانه‌ای وجود ندارد.

> **وضعیت صادقانه:** این مخزن یک نسخه‌ی اولیه‌ی قابل‌اجرا برای جریان اصلیِ واردکردن ویدئو، پیش‌نمایش، برش، حذف، جابه‌جایی انتخاب، undo/redo، ذخیره‌ی خودکار و رندرِ کلیپ انتخاب‌شده است. این محصول هنوز تدوینگر کاملِ هم‌سطح Premiere/CapCut نیست. خروجی فعلی فقط کلیپ انتخاب‌شده را به MP4 (با encoder سازگار دستگاه) رندر می‌کند؛ چندترک واقعیِ compositing، رندر کل توالی پروژه، تصویر ثابت، متن، صداگذاری، افکت‌ها، AI، LUT، زیرنویس، proxy، backup/import و تنظیمات کامل خروجی پیاده نشده‌اند. APK خط CI با امضای debug است و برای انتشار تجاری/Play Store مناسب نیست. امضای production به کلید امن مالک پروژه نیاز دارد.

## اجرای توسعه

- Android Studio با JDK 17 و Android SDK Platform 35
- Gradle 8.9، Kotlin 2.0.21، AGP 8.7.3
- بازکردن ریشه‌ی مخزن در Android Studio و اجرای پیکربندی `app`
- تست‌های منطق تایم‌لاین: `./gradlew testDebugUnitTest`
- ساخت APK توسعه: `./gradlew assembleDebug`

CI در GitHub روی push و pull request تست واحد و ساخت debug/release را اجرا می‌کند؛ APK توسعه به‌عنوان artifact موقت نگه‌داری می‌شود.

## ساختار

- `editor/Timeline.kt`: مدل immutable تایم‌لاین، برش فریم‌دقیق در میکروثانیه، حذف/جابجایی و تاریخچه‌ی undo/redo محدودشده
- `editor/StudioViewModel.kt`: پروژه‌ی فعال، درج ویدئو از URI و ذخیره‌ی خودکار
- `data/ProjectDatabase.kt`: Room محلی برای پروژه‌ها و قطعه‌های ویدئو
- `MainActivity.kt`: رابط Compose فارسی، پخش Media3 و خروجی MP4 با Transformer

## فونت

فونت متغیر **Vazirmatn** از پوشه‌ی `ofl/vazirmatn` مخزن Google Fonts دریافت شده و در `app/src/main/res/font/vazirmatn.ttf` قرار دارد. مجوز SIL Open Font License 1.1 همراه فونت در `app/src/main/res/font/OFL-Vazirmatn.txt` درج شده است. این خانواده در Google Fonts با نام Vazirmatn عرضه می‌شود (پیش‌تر با نام Vazir شناخته می‌شد).
