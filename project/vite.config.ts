import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  // سازگاری با WebViewهای قدیمی‌تر اندروید (از ES2020 به پایین تر):
  // عملگرهای ?. و ?? به معادل ES2017 تبدیل می‌شوند تا برنامه روی اندروید ۷.۱ به بعد هم کار کند.
  build: {
    target: "es2017",
  },
});
