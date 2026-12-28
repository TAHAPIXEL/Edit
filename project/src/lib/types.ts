export const PRAYER_KEYS = ["fajr", "zuhr", "asr", "maghrib", "isha"] as const;
export type PrayerKey = (typeof PRAYER_KEYS)[number];

export type PrayerEntry = {
  done: boolean; // فقط ثبت شده یا نه — ساعتِ لحظه‌ی ثبت نگه داشته/نمایش داده نمی‌شود
  planned?: boolean; // در حالت برنامه‌ریزی
};

export type DayRecord = {
  date: string; // YYYY-MM-DD محلی
  prayers: Record<PrayerKey, PrayerEntry>;
  note?: string;
  updatedAt: number;
};

/** نسخه‌ی جدول اوقات شرعی؛ با بالا رفتن آن، تنظیمات قدیمی به جدول جدید مهاجرت می‌کنند */
export const SCHEDULE_VERSION = 2;

export type Settings = {
  theme: "light" | "dark" | "system";
  dateStyle: "jalali" | "gregorian" | "both";
  planningMode: boolean;
  reminders: boolean;
  /** منطقه‌ی زمانی ساعت‌ها: شیراز (Asia/Tehran) یا زمان دستگاه */
  clockZone: "shiraz" | "device";
  /** ساعت اذان (آغاز وقت) هر نماز به وقت شیراز — جدول اوقات شرعی شیراز */
  prayerTimes: Record<PrayerKey, string>;
  /** پایان وقت شرعی هر نماز (لحظه‌ی گذشتن/باطل‌شدن وقت) به وقت شیراز */
  prayerEnds: Record<PrayerKey, string>;
  /** نسخه‌ی جدول اوقات ذخیره‌شده روی دستگاه */
  scheduleVersion: number;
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
  { key: "fajr", name: "نماز صبح", latin: "Fajr", hint: "تا طلوع آفتاب" },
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
  planningMode: false,
  reminders: false,
  clockZone: "shiraz",
  // جدول اوقات شرعی شیراز — اذان‌ها و پایان وقت هر نماز:
  // صبح ۰۵:۳۰ تا طلوع آفتاب ۰۶:۵۴ · ظهر ۱۲:۰۱ و عصر (فضیلت) ۱۴:۵۱، هر دو تا ۱۷:۰۹
  // مغرب ۱۷:۲۸ و عشا ۱۸:۱۵، هر دو تا ۲۳:۲۰
  prayerTimes: { fajr: "05:30", zuhr: "12:01", asr: "14:51", maghrib: "17:28", isha: "18:15" },
  prayerEnds: { fajr: "06:54", zuhr: "17:09", asr: "17:09", maghrib: "23:20", isha: "23:20" },
  scheduleVersion: SCHEDULE_VERSION,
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
