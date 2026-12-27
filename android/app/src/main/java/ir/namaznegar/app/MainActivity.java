package ir.namaznegar.app;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.InputStream;
import java.util.Locale;

/**
 * نمازنگار — پوسته‌ی اندرویدی برنامه.
 *
 * کل سایت (HTML/CSS/JS/فونت/آیکون) داخل همین فایل APK و در پوشه‌ی assets قرار دارد،
 * بنابراین برنامه از همین اجرای اول کاملاً آفلاین کار می‌کند و هیچ درخواستی به شبکه
 * نمی‌فرستد (حتی مجوز INTERNET هم به برنامه داده نشده است).
 *
 * صفحه با آدرس داخلی https://appassets.local/ باز می‌شود و همه‌ی درخواست‌ها در
 * shouldInterceptRequest از طریق AssetManager به فایل‌های assets نگاشت می‌شوند.
 */
public class MainActivity extends Activity {

    /** مبدأ داخلی برنامه — به‌جای file:// از یک مبدأی https استفاده می‌کنیم تا حافظه‌ی محلی و کش درست کار کنند. */
    private static final String ORIGIN = "https://appassets.local/";

    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setStatusBarColor(Color.parseColor("#12462f"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#faf5ea"));
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        // حافظه‌ی محلی سایت (localStorage و IndexedDB) برای ذخیره‌ی رکورد نمازها
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        // دسترسی به فایل‌های دستگاه مسدود است
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return respondFromAssets(request.getUrl().toString());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // همه‌ی پیوندها داخل همین WebView باز شوند
                return false;
            }
        });

        if (savedInstanceState == null) {
            webView.loadUrl(ORIGIN + "index.html");
        }
    }

    /** نگاشت آدرس داخلی به فایل داخل assets و ساخت پاسخ. */
    private WebResourceResponse respondFromAssets(String url) {
        if (url == null || !url.startsWith(ORIGIN)) {
            return null;
        }
        try {
            String path = url.substring(ORIGIN.length());
            int hash = path.indexOf('#');
            if (hash >= 0) path = path.substring(0, hash);
            int query = path.indexOf('?');
            if (query >= 0) path = path.substring(0, query);
            while (path.length() > 1 && path.charAt(0) == '/') {
                path = path.substring(1);
            }
            if (path.isEmpty() || path.endsWith("/")) {
                path = path + "index.html";
            }

            AssetManager assets = getAssets();
            InputStream stream = assets.open(path);
            String mime = mimeFor(path);
            String encoding = isTextMime(mime) ? "utf-8" : null;
            return new WebResourceResponse(mime, encoding, stream);
        } catch (Exception e) {
            return null;
        }
    }

    private static Boolean isTextMime(String mime) {
        return mime.startsWith("text/")
                || "application/json".equals(mime)
                || "application/manifest+json".equals(mime)
                || "application/javascript".equals(mime);
    }

    private static String mimeFor(String path) {
        String lower = path.toLowerCase(Locale.US);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "text/javascript";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".webmanifest")) return "application/manifest+json";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".ttf")) return "font/ttf";
        return "application/octet-stream";
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
