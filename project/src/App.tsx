import { useEffect, useMemo, useState } from "react";
import { StoreProvider, useStore } from "./lib/store";
import { Dashboard } from "./components/Dashboard";
import { DayView } from "./components/DayView";
import { HistoryView } from "./components/HistoryView";
import { StatsView } from "./components/StatsView";
import { SettingsView } from "./components/SettingsView";
import { ToastHost } from "./components/ToastHost";
import { NextPrayerChip } from "./components/PrayerClock";
import {
  CalendarIcon,
  ChartIcon,
  CheckIcon,
  HistoryIcon,
  HomeIcon,
  MosqueIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
} from "./components/Icons";
import { cn } from "./utils/cn";
import { dateKey, faNum, formatJalali, startOfWeek, todayKey, todayNoon } from "./lib/jalali";
import { dayCount } from "./lib/types";

type View = "dashboard" | "day" | "history" | "stats" | "settings";

const NAV: { view: View; label: string; icon: typeof HomeIcon }[] = [
  { view: "dashboard", label: "داشبورد", icon: HomeIcon },
  { view: "day", label: "دفتر روز", icon: CalendarIcon },
  { view: "history", label: "تاریخچه", icon: HistoryIcon },
  { view: "stats", label: "آمار", icon: ChartIcon },
  { view: "settings", label: "تنظیمات", icon: SettingsIcon },
];

function Shell() {
  const { ready, days, settings, updateSettings } = useStore();
  const [view, setView] = useState<View>("dashboard");
  const [selected, setSelectedRaw] = useState(todayKey());
  const [weekAnchor, setWeekAnchor] = useState(todayNoon());

  const isDark = useMemo(
    () =>
      settings.theme === "dark" ||
      (settings.theme === "system" &&
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches),
    [settings.theme]
  );

  const setSelected = (key: string) => {
    setSelectedRaw(key);
    // همگام‌سازی هفته با روز انتخابی
    if (dateKey(startOfWeek(new Date(key + "T12:00:00"))) !== dateKey(startOfWeek(weekAnchor))) {
      setWeekAnchor(new Date(key + "T12:00:00"));
    }
  };

  useEffect(() => {
    document.title =
      view === "stats"
        ? "آمار و گزارش‌ها | نمازنگار"
        : view === "history"
          ? "تاریخچه نمازها | نمازنگار"
          : view === "settings"
            ? "تنظیمات | نمازنگار"
            : "نمازنگار | پیگیری نمازهای پنج‌گانه";
  }, [view]);

  const todayCount = dayCount(days[todayKey()]);

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream-100 dark:bg-sabz-950">
        <span className="grid size-16 animate-pop place-items-center rounded-3xl bg-sabz-800 text-cream-100">
          <MosqueIcon className="size-8" />
        </span>
        <p className="text-sm font-bold text-sabz-800 dark:text-cream-100/70">
          در حال بازگشایی دفتر شما…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 pb-24 text-sabz-900 sm:pb-8 dark:bg-sabz-950 dark:text-cream-100">
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-64 bg-gradient-to-b from-sabz-100/70 to-transparent dark:from-sabz-900/40"
        aria-hidden
      />

      {/* سربرگ */}
      <header className="sticky top-0 z-40 border-b border-sabz-900/8 bg-cream-100/85 backdrop-blur-lg dark:border-white/8 dark:bg-sabz-950/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-3 sm:px-5">
          <button
            onClick={() => setView("dashboard")}
            className="flex min-w-0 items-center gap-2.5 text-right"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-tl from-sabz-700 to-sabz-900 text-cream-100 shadow-soft">
              <MosqueIcon className="size-6" />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-extrabold leading-5">نمازنگار</span>
              <span className="tabular block truncate text-[10px] font-medium text-sabz-800/55 dark:text-cream-100/45">
                {formatJalali(todayKey(), { style: "full" })}
              </span>
            </span>
          </button>

          {/* ناوبری دسکتاپ */}
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => {
              const Icon = n.icon;
              return (
                <button
                  key={n.view}
                  onClick={() => setView(n.view)}
                  className={cn(
                    "flex items-center gap-2 rounded-2xl px-3.5 py-2 text-[13px] font-bold transition-all",
                    view === n.view
                      ? "bg-sabz-700 text-cream-50 shadow-soft"
                      : "text-sabz-800/65 hover:bg-sabz-100 dark:text-cream-100/60 dark:hover:bg-white/6"
                  )}
                >
                  <Icon className="size-4" />
                  {n.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <NextPrayerChip onClick={() => setView("dashboard")} className="hidden sm:flex" />
            <span
              className={cn(
                "flex items-center gap-1.5 rounded-2xl px-3 py-2 text-[11px] font-bold",
                todayCount === 5
                  ? "bg-gold-300/40 text-gold-600 dark:bg-gold-500/20 dark:text-gold-300"
                  : "bg-sabz-100 text-sabz-800 dark:bg-white/8 dark:text-cream-100/70"
              )}
              title="نمازهای امروز"
            >
              <CheckIcon className="size-3.5" />
              <span className="tabular">
                {faNum(todayCount)}/۵ امروز
              </span>
            </span>
            <button
              onClick={() => updateSettings({ theme: isDark ? "light" : "dark" })}
              className="grid size-10 place-items-center rounded-2xl bg-sabz-100 text-sabz-700 transition-colors hover:bg-sabz-200 dark:bg-white/8 dark:text-sabz-200"
              aria-label="تغییر حالت روشن/تاریک"
            >
              {isDark ? <SunIcon className="size-5" /> : <MoonIcon className="size-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* نوار باریک شمارش معکوس برای موبایل */}
      <div className="sticky top-[61px] z-30 border-b border-sabz-900/8 bg-cream-100/80 px-3 py-1.5 backdrop-blur md:hidden dark:border-white/8 dark:bg-sabz-950/80">
        <NextPrayerChip onClick={() => setView("dashboard")} className="w-full justify-center !py-1.5" />
      </div>

      <main className="relative mx-auto max-w-6xl px-3 py-4 sm:px-5 sm:py-6">
        {view === "dashboard" && (
          <Dashboard
            selected={selected}
            setSelected={setSelected}
            weekAnchor={weekAnchor}
            setWeekAnchor={setWeekAnchor}
            onNavigate={(v) => setView(v)}
          />
        )}
        {view === "day" && (
          <DayView
            selected={selected}
            setSelected={setSelected}
            weekAnchor={weekAnchor}
            setWeekAnchor={setWeekAnchor}
          />
        )}
        {view === "history" && <HistoryView selected={selected} setSelected={setSelected} />}
        {view === "stats" && <StatsView />}
        {view === "settings" && <SettingsView />}
      </main>

      <footer className="relative mx-auto max-w-6xl px-3 pb-6 text-center sm:px-5">
        <p className="text-[11px] leading-6 text-sabz-800/40 dark:text-cream-100/30">
          نمازنگار · دفتر دیجیتال پیگیری نمازهای پنج‌گانه — داده‌ها محلی و آفلاین ذخیره می‌شوند.
        </p>
      </footer>

      {/* ناوبری موبایل */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-sabz-900/8 bg-cream-50/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden dark:border-white/8 dark:bg-sabz-950/95">
        <div className="flex items-stretch justify-between">
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = view === n.view;
            return (
              <button
                key={n.view}
                onClick={() => setView(n.view)}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 py-2.5 transition-colors",
                  active ? "text-sabz-700 dark:text-sabz-300" : "text-sabz-800/45 dark:text-cream-100/35"
                )}
              >
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-2xl transition-all",
                    active
                      ? "bg-sabz-600 text-cream-50 shadow-soft"
                      : "bg-transparent"
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <span className="text-[10px] font-bold">{n.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ToastHost />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
