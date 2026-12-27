#!/usr/bin/env node
/**
 * آماده‌سازی محتوای آفلاینِ برنامه‌ی اندروید از خروجی سایت.
 *
 * کاری که انجام می‌دهد:
 *   ۱. خروجی project/dist را می‌خواند (اگر وجود نداشت، ابتدا سایت را می‌سازد).
 *   ۲. بلوک‌های علامت‌گذاری‌شده با APP-STRIP (لینک فونت گوگل و ثبت سرویس‌ورکر)
 *       را از index.html حذف می‌کند — چون در برنامه همه‌چیز داخل APK است.
 *   ۳. قواعد @font-face را برای فونت‌های محلی Vazirmatn تزریق می‌کند.
 *   ۴. فونت‌ها، آیکون‌ها، manifest و سایر فایل‌های استاتیک را کپی می‌کند.
 *
 * خروجی: android/app/src/main/assets/
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "project", "dist");
const outDir = join(root, "android", "app", "src", "main", "assets");
const fontsDir = join(root, "tools", "vendor", "vazirmatn", "package", "fonts", "webfonts");

/** وزن‌های فونتی که سایت استفاده می‌کند (Vazirmatn). */
const FONT_WEIGHTS = [
  [300, "Light"],
  [400, "Regular"],
  [500, "Medium"],
  [600, "SemiBold"],
  [700, "Bold"],
  [800, "ExtraBold"],
  [900, "Black"],
];

function buildSite() {
  console.log("→ ساخت سایت با Vite …");
  execSync("npm ci", { cwd: join(root, "project"), stdio: "inherit" });
  execSync("npm run build", { cwd: join(root, "project"), stdio: "inherit" });
}

if (!existsSync(join(distDir, "index.html"))) {
  buildSite();
}

if (!existsSync(fontsDir)) {
  throw new Error(
    "فونت Vazirmatn در tools/vendor/vazirmatn پیدا نشد. لطفاً ابتدا tools/setup-toolchain.sh را اجرا کنید."
  );
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, "fonts"), { recursive: true });
mkdirSync(join(outDir, "icons"), { recursive: true });

/* ---------- ۱. اصلاح index.html ---------- */
let html = readFileSync(join(distDir, "index.html"), "utf8");

// حذف بلوک‌های APP-STRIP (لینک فونت گوگل و ثبت سرویس‌ورکر).
// بلوک‌ها یا به‌شکل کامنت HTML هستند یا به‌شکل کامنت JS داخل یک <script>.
const before = html.length;
html = html.replace(/<!--\s*APP-STRIP:([\w-]+)-START[\s\S]*?<!--\s*APP-STRIP:\1-END\s*-->/g, "");
html = html.replace(/\n?\s*\/\/\s*APP-STRIP:([\w-]+)-START[\s\S]*?\/\/\s*APP-STRIP:\1-END/g, "\n");
if (html.length === before) {
  console.warn("⚠ هیچ بلوک APP-STRIPی در index.html پیدا نشد؛ احتمالاً سایت باید دوباره ساخته شود.");
}

if (html.includes("fonts.googleapis.com") || html.includes("fonts.gstatic.com")) {
  throw new Error("لینک فونت گوگل هنوز در index.html باقی است؛ بررسی کنید.");
}

const faceCss = FONT_WEIGHTS.map(
  ([weight, name]) =>
    `@font-face{font-family:'Vazirmatn';font-style:normal;font-weight:${weight};` +
    `font-display:swap;src:url('fonts/Vazirmatn-${name}.woff2') format('woff2')}`
).join("\n");

if (!html.includes("</head>")) throw new Error("index.html بدون </head> است؟");
html = html.replace("</head>", `<style>\n/* فونت وزیرمتن — داخل برنامه جاسازی شده، بدون نیاز به اینترنت */\n${faceCss}\n</style>\n    </head>`);

writeFileSync(join(outDir, "index.html"), html, "utf8");

/* ---------- ۲. کپی فونت‌ها و آیکون‌ها ---------- */
for (const [, name] of FONT_WEIGHTS) {
  const src = join(fontsDir, `Vazirmatn-${name}.woff2`);
  if (!existsSync(src)) throw new Error(`فونت پیدا نشد: ${src}`);
  copyFileSync(src, join(outDir, "fonts", `Vazirmatn-${name}.woff2`));
}

const distIcons = join(distDir, "icons");
if (existsSync(distIcons)) {
  for (const f of readdirSync(distIcons)) {
    if (f.endsWith(".png")) copyFileSync(join(distIcons, f), join(outDir, "icons", f));
  }
}

/* ---------- ۳. سایر فایل‌های استاتیک سایت ---------- */
for (const f of ["manifest.webmanifest", "sw.js"]) {
  const src = join(distDir, f);
  if (existsSync(src)) copyFileSync(src, join(outDir, f));
}

/* ---------- گزارش ---------- */
const files = readdirSync(outDir, { withFileTypes: true })
  .map((e) => e.name)
  .sort();
console.log("✓ محتوای آفلاین برنامه آماده شد:", join("android", "app", "src", "main", "assets"));
for (const f of files) console.log("   -", f);
