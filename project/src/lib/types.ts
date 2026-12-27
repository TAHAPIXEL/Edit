export const PRAYER_KEYS = ["fajr", "zuhr", "asr", "maghrib", "isha"] as const;
export type PrayerKey = (typeof PRAYER_KEYS)[number];

export type PrayerEntry = {
  done: boolean;
  at?: number; // زمان ثبت (timestamp)
  planned?: boolean; // در حالت برنامه‌ریزی
};

export type DayRecord = {
  date: string; // YYYY-MM-DD محلی
  prayers: Record<PrayerKey, PrayerEntry>;
  note?: string;
  updatedAt: number;
};

export type Settings = {
  theme: "light" | "dark" | "system";
  dateStyle: "jalali" | "gregorian" | "both";
  showTimes: boolean;
  planningMode: boolean;
  reminders: boolean;
  /** منطقه‌ی زمانی ساعت‌ها: شیراز (Asia/Tehran) یا زمان دستگاه */
  clockZone: "shiraz" | "device";
  /** ساعت‌های پایه به وقت شیراز؛ عصر و عشا وصله هستند */
  prayerTimes: { fajr: string; zuhr: string; maghrib: string };
  /** فاصله‌ی دقیقه‌ای نماز عصر پس از ظهر (وصله) */
  asrOffset: number;
  /** فاصله‌ی دقیقه‌ای نماز عشا پس از مغرب (وصله) */
  ishaOffset: number;
  /** یادآوری برای کدام نمازها فعال باشد */
  reminderPrayers: Record<PrayerKey, boolean>;
  showPrayerClock: boolean;
};

export const PRAYERS: {
  key: PrayerKey;
  name: string;
  latin: string;
  hint: string;
  /** آیا وقتش مستقل است یا به نماز قبلی وصله */
  joined?: "zuhr" | "maghrib";
}[] = [
  { key: "fajr", name: "نماز صبح", latin: "Fajr", hint: "سپیده‌دم" },
  { key: "zuhr", name: "نماز ظهر", latin: "Zuhr", hint: "زوال آفتاب" },
  { key: "asr", name: "نماز عصر", latin: "Asr", hint: "وصله به ظهر", joined: "zuhr" },
  { key: "maghrib", name: "نماز مغرب", latin: "Maghrib", hint: "غروب آفتاب" },
  { key: "isha", name: "نماز عشا", latin: "Isha", hint: "وصله به مغرب", joined: "maghrib" },
];

export const PRAYER_LABEL: Record<PrayerKey, string> = {
  fajr: "صبح",
  zuhr: "ظهر",
  asr: "عصر",
  maghrib: "مغرب",
  isha: "عشا",
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  dateStyle: "both",
  showTimes: true,
  planningMode: false,
  reminders: false,
  clockZone: "shiraz",
  // ساعت‌های اعلامی برای شیراز
  prayerTimes: { fajr: "05:29", zuhr: "12:01", maghrib: "17:27" },
  asrOffset: 8,
  ishaOffset: 12,
  reminderPrayers: { fajr: true, zuhr: true, asr: true, maghrib: true, isha: true },
  showPrayerClock: true,
};

export function emptyDay(date: string): DayRecord {
  return {
    date,
    prayers: {
      fajr: { done: false },
      zuhr: { done: false },
      asr: { done: false },
      maghrib: { done: false },
      isha: { done: false },
    },
    updatedAt: Date.now(),
  };
}

export function dayCount(rec: DayRecord | undefined): number {
  if (!rec) return 0;
  return PRAYER_KEYS.reduce(
    (n, k) => n + (rec.prayers[k]?.done ? 1 : 0),
    0
  );
}

export function dayPlannedCount(rec: DayRecord | undefined): number {
  if (!rec) return 0;
  return PRAYER_KEYS.reduce((n, k) => n + (rec.prayers[k]?.planned ? 1 : 0), 0);
}

export function isComplete(rec: DayRecord | undefined): boolean {
  return dayCount(rec) === 5;
}

export type Backup = {
  app: "namaznegar";
  version: 1;
  exportedAt: string;
  days: Record<string, DayRecord>;
  settings?: Settings;
};
