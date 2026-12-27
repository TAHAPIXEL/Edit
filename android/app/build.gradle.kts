// ماژول برنامه — نمازنگار
//
// توجه: مسیر assets (index.html و فونت‌ها) همان خروجی سایت است که ابزار
// tools/prepare-assets.mjs از پوشه‌ی project تولید می‌کند.
plugins {
    id("com.android.application")
}

android {
    namespace = "ir.namaznegar.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "ir.namaznegar.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
