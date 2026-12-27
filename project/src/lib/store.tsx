import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { DayRecord, PrayerKey, Settings, Backup } from "./types";
import { PRAYERS, emptyDay, dayCount } from "./types";
import * as db from "./db";
import { todayKey } from "./jalali";
import { buildDayClock, partsInZone, prayerTimes } from "./prayertimes";

export type Toast = {
  id: number;
  text: string;
  kind: "success" | "error" | "info";
};

type Ctx = {
  ready: boolean;
  days: Record<string, DayRecord>;
  settings: Settings;
  toasts: Toast[];
  toast: (text: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: number) => void;
  togglePrayer: (date: string, prayer: PrayerKey) => void;
  setDayAll: (date: string, done: boolean) => void;
  setNote: (date: string, note: string) => void;
  clearDay: (date: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setPrayerTime: (key: "fajr" | "zuhr" | "maghrib", value: string) => void;
  setPrayerOffset: (which: "asr" | "isha", minutes: number) => void;
  toggleReminderPrayer: (key: PrayerKey) => void;
  resetAll: () => Promise<void>;
  importBackup: (file: File) => Promise<void>;
  exportBackup: () => void;
};

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [days, setDays] = useState<Record<string, DayRecord>>({});
  const [settings, setSettings] = useState<Settings>(() => db.loadSettings());
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(1);
  const firedReminders = useRef<Set<string>>(new Set());

  /* ---------- بارگذاری اولیه ---------- */
  useEffect(() => {
    let alive = true;
    (async () => {
      const loaded = await db.loadDays();
      if (!alive) return;
      setDays(loaded);
      setReady(true);
      const n = Object.values(loaded).reduce((s, r) => s + dayCount(r), 0);
      if (n > 0) {
        pushToast(`خوش آمدید؛ ${n} نماز ثبت‌شده بازیابی شد.`, "success");
      } else {
        pushToast("دفتر شما آماده است؛ اولین نماز را ثبت کنید.", "info");
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- تم ---------- */
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark =
        settings.theme === "dark" ||
        (settings.theme === "system" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.classList.toggle("dark", dark);
      root.style.colorScheme = dark ? "dark" : "light";
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme]);

  const pushToast = useCallback((text: string, kind: Toast["kind"] = "success") => {
    const id = toastId.current++;
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  /* ---------- ثبت نماز ---------- */
  const persist = useCallback((rec: DayRecord) => {
    setDays((prev) => ({ ...prev, [rec.date]: rec }));
    void db.saveDay(rec);
  }, []);

  const togglePrayer = useCallback(
    (date: string, prayer: PrayerKey) => {
      const today = todayKey();
      const isFuture = date > today;
      const base = days[date] ?? emptyDay(date);
      const entry = base.prayers[prayer] ?? { done: false };
      const nextDone = !entry.done;

      if (isFuture && nextDone && !settings.planningMode) {
        pushToast("برای تاریخ آینده نمی‌توان نماز ثبت کرد. حالت برنامه‌ریزی را فعال کنید.", "error");
        return;
      }

      const rec: DayRecord = {
        ...base,
        date,
        prayers: {
          ...base.prayers,
          [prayer]: {
            done: nextDone,
            at: nextDone ? Date.now() : undefined,
            planned: nextDone && isFuture ? true : nextDone ? entry.planned : false,
          },
        },
        updatedAt: Date.now(),
      };
      persist(rec);
      const label = PRAYERS.find((p) => p.key === prayer)?.name ?? "";
      if (nextDone) {
        const total = dayCount(rec);
        pushToast(
          total === 5
            ? `ماشاءالله! ${label} ثبت شد و روز شما کامل شد (۵ از ۵).`
            : `${label} با موفقیت ثبت شد.`,
          "success"
        );
      } else {
        pushToast(`ثبت ${label} لغو شد.`, "info");
      }
    },
    [days, persist, pushToast, settings.planningMode]
  );

  const setDayAll = useCallback(
    (date: string, done: boolean) => {
      const today = todayKey();
      const isFuture = date > today;
      if (isFuture && done && !settings.planningMode) {
        pushToast("برای تاریخ آینده ثبت امکان‌پذیر نیست؛ حالت برنامه‌ریزی را فعال کنید.", "error");
        return;
      }
      const base = days[date] ?? emptyDay(date);
      const rec: DayRecord = {
        ...base,
        date,
        prayers: Object.fromEntries(
          PRAYERS.map((p) => [
            p.key,
            {
              done,
              at: done ? (base.prayers[p.key]?.at ?? Date.now()) : undefined,
              planned: done && isFuture ? true : false,
            },
          ])
        ) as DayRecord["prayers"],
        updatedAt: Date.now(),
      };
      persist(rec);
      pushToast(done ? "هر پنج نماز این روز ثبت شد." : "ثبت‌های این روز پاک شد.", done ? "success" : "info");
    },
    [days, persist, pushToast, settings.planningMode]
  );

  const setNote = useCallback(
    (date: string, note: string) => {
      const base = days[date] ?? emptyDay(date);
      persist({ ...base, date, note: note.trim() || undefined, updatedAt: Date.now() });
    },
    [days, persist]
  );

  const clearDay = useCallback(
    (date: string) => {
      const base = days[date] ?? emptyDay(date);
      const rec: DayRecord = {
        ...emptyDay(date),
        note: base.note,
        updatedAt: Date.now(),
      };
      persist(rec);
      pushToast("نمازهای این روز پاک شد (یادداشت حفظ شد).", "info");
    },
    [days, persist, pushToast]
  );

  /* ---------- تنظیمات ---------- */
  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      db.saveSettings(next);
      return next;
    });
  }, []);

  const setPrayerTime = useCallback((key: "fajr" | "zuhr" | "maghrib", value: string) => {
    setSettings((s) => {
      const next = { ...s, prayerTimes: { ...s.prayerTimes, [key]: value } };
      db.saveSettings(next);
      return next;
    });
  }, []);

  const setPrayerOffset = useCallback((which: "asr" | "isha", minutes: number) => {
    const v = Math.max(0, Math.min(90, Math.round(minutes || 0)));
    setSettings((s) => {
      const next = which === "asr" ? { ...s, asrOffset: v } : { ...s, ishaOffset: v };
      db.saveSettings(next);
      return next;
    });
  }, []);

  const toggleReminderPrayer = useCallback((key: PrayerKey) => {
    setSettings((s) => {
      const next = {
        ...s,
        reminderPrayers: { ...s.reminderPrayers, [key]: !s.reminderPrayers[key] },
      };
      db.saveSettings(next);
      return next;
    });
  }, []);

  /* ---------- یادآوری نمازها — به وقت شیراز ---------- */
  useEffect(() => {
    if (!settings.reminders) return;
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission();
    }
    const times = prayerTimes(settings);
    const tick = () => {
      const clock = buildDayClock(times, settings.clockZone);
      const p = partsInZone(settings.clockZone);
      const stamp = `${p.y}-${p.mo}-${p.d}`;
      for (const m of clock.moments) {
        if (!settings.reminderPrayers[m.key]) continue;
        const id = `${stamp}:${m.key}`;
        if (m.mins !== p.mins || firedReminders.current.has(id)) continue;
        if (days[todayKey()]?.prayers[m.key]?.done) continue;
        firedReminders.current.add(id);
        const label = PRAYERS.find((x) => x.key === m.key)?.name ?? "";
        const text = `اذان ${label} — ${m.time.slice(0, 2)}:${m.time.slice(3)} به وقت شیراز. وقت نماز است.`;
        pushToast(text, "info");
        try {
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            new Notification("نمازنگار", { body: text, tag: id });
          }
        } catch {
          /* ignore */
        }
      }
    };
    const t = window.setInterval(tick, 15000);
    tick();
    return () => window.clearInterval(t);
  }, [settings.reminders, settings.reminderPrayers, settings.clockZone, settings.prayerTimes, settings.asrOffset, settings.ishaOffset, days, pushToast]);

  /* ---------- پشتیبان / بازیابی / بازنشانی ---------- */
  const exportBackup = useCallback(() => {
    const backup: Backup = {
      app: "namaznegar",
      version: 1,
      exportedAt: new Date().toISOString(),
      days,
      settings,
    };
    db.downloadBackup(backup);
    pushToast("فایل پشتیبان ساخته و دانلود شد.", "success");
  }, [days, settings, pushToast]);

  const importBackup = useCallback(
    async (file: File) => {
      try {
        const data = await db.readBackupFile(file);
        const merged = { ...data.days };
        let added = 0;
        for (const [k, v] of Object.entries(merged)) {
          if (!days[k] || dayCount(days[k]) < dayCount(v)) added++;
        }
        await db.saveAllDays(merged);
        setDays((prev) => ({ ...prev, ...merged }));
        pushToast(`بازیابی انجام شد؛ ${Object.keys(merged).length} روز در دفتر شما موجود است.`, "success");
      } catch (e) {
        pushToast(e instanceof Error ? e.message : "بازیابی پشتیبان ناموفق بود.", "error");
      }
    },
    [days, pushToast]
  );

  const resetAll = useCallback(async () => {
    await db.clearAll();
    setDays({});
    pushToast("همه‌ی آمار بازنشانی شد.", "info");
  }, [pushToast]);

  /* ---------- همگام‌سازی بین تب‌ها ---------- */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "namaznegar:days" && e.newValue) {
        try {
          setDays(JSON.parse(e.newValue));
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      days,
      settings,
      toasts,
      toast: pushToast,
      dismissToast,
      togglePrayer,
      setDayAll,
      setNote,
      clearDay,
      updateSettings,
      setPrayerTime,
      setPrayerOffset,
      toggleReminderPrayer,
      resetAll,
      importBackup,
      exportBackup,
    }),
    [
      ready,
      days,
      settings,
      toasts,
      pushToast,
      dismissToast,
      togglePrayer,
      setDayAll,
      setNote,
      clearDay,
      updateSettings,
      setPrayerTime,
      setPrayerOffset,
      toggleReminderPrayer,
      resetAll,
      importBackup,
      exportBackup,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore باید داخل StoreProvider استفاده شود");
  return ctx;
}
