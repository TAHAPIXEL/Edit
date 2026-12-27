import { PRAYER_KEYS, type DayRecord, type PrayerKey } from "./types";
import { dayCount } from "./types";
import {
  addDays,
  dateKey,
  jalaliMonthLength,
  jOf,
  keyToDate,
  keyAdd,
  startOfWeek,
  toGregorian,
  jMonthAdd,
  todayNoon,
  weekKeys,
} from "./jalali";

export type PrayerStat = {
  key: PrayerKey;
  done: number;
  missed: number;
  rate: number; // نسبت به روزهای سپری‌شده‌ای که قابل ثبت بوده
};

export type PeriodStat = {
  label: string;
  count: number;
  days: number; // روزهای سپری‌شده در بازه
  possible: number;
  rate: number;
};

function daysInRange(days: Record<string, DayRecord>, keys: string[]) {
  return keys.map((k) => ({ key: k, rec: days[k], count: dayCount(days[k]) }));
}

/** روزهای سپری‌شده (امروز و قبل‌تر) در یک بازه‌ی کلیدها */
function elapsed(keys: string[]): string[] {
  const today = dateKey(todayNoon());
  return keys.filter((k) => k <= today);
}

export function weekStats(days: Record<string, DayRecord>, anchor: Date): PeriodStat & {
  rows: { key: string; rec?: DayRecord; count: number }[];
} {
  const keys = weekKeys(anchor);
  const rows = daysInRange(days, keys).map((r) => ({ ...r }));
  const el = elapsed(keys);
  const count = keys.reduce((n, k) => n + dayCount(days[k]), 0);
  const possible = Math.max(el.length, 1) * 5;
  return {
    label: "هفته",
    count,
    days: el.length,
    possible: Math.max(count, 0),
    rate: Math.round((count / possible) * 100),
    rows,
  };
}

export function monthStats(
  days: Record<string, DayRecord>,
  jy: number,
  jm: number
): PeriodStat & { keys: string[] } {
  const first = toGregorian(jy, jm, 1);
  const startDate = new Date(first.gy, first.gm - 1, first.gd, 12);
  const len = jalaliMonthLength(jy, jm);
  const keys = Array.from({ length: len }, (_, i) => dateKey(addDays(startDate, i)));
  const el = elapsed(keys);
  const count = keys.reduce((n, k) => n + dayCount(days[k]), 0);
  const possible = Math.max(el.length, 1) * 5;
  return { label: "ماه", count, days: el.length, possible: count, rate: Math.round((count / possible) * 100), keys };
}

export function monthKeys(jy: number, jm: number): string[] {
  const first = toGregorian(jy, jm, 1);
  const startDate = new Date(first.gy, first.gm - 1, first.gd, 12);
  const len = jalaliMonthLength(jy, jm);
  return Array.from({ length: len }, (_, i) => dateKey(addDays(startDate, i)));
}

export function totalPrayers(days: Record<string, DayRecord>): number {
  return Object.values(days).reduce((n, r) => n + dayCount(r), 0);
}

export function activeDays(days: Record<string, DayRecord>): number {
  return Object.values(days).filter((r) => dayCount(r) > 0).length;
}

export function perfectDays(days: Record<string, DayRecord>): string[] {
  return Object.keys(days).filter((k) => dayCount(days[k]) === 5);
}

/** تفکیک آماری هر نماز بر اساس روزهای سپری‌شده از نخستین ثبت تا امروز */
export function prayerBreakdown(
  days: Record<string, DayRecord>
): { stats: PrayerStat[]; spanDays: number } {
  const keys = Object.keys(days).sort();
  let start = keys.length ? keys[0] : dateKey(todayNoon());
  const today = dateKey(todayNoon());
  if (start > today) start = today;
  const spanDays =
    Math.round((keyToDate(today).getTime() - keyToDate(start).getTime()) / 86400000) + 1;
  const stats = PRAYER_KEYS.map((key) => {
    const done = Object.values(days).filter((r) => r.prayers[key]?.done).length;
    return {
      key,
      done,
      missed: Math.max(spanDays - done, 0),
      rate: spanDays > 0 ? Math.round((done / spanDays) * 100) : 0,
    };
  });
  return { stats, spanDays };
}

/** رکورد پیوسته‌ی روزهای کامل (۵ از ۵) */
export function streaks(days: Record<string, DayRecord>): { current: number; best: number } {
  const perfect = new Set(perfectDays(days));
  const today = dateKey(todayNoon());
  const todayNoonDate = keyToDate(today);
  // جاری: از امروز (یا دیروز اگر امروز کامل نیست) به عقب
  let cursor = today;
  if (!perfect.has(today)) cursor = keyAdd(today, -1);
  let current = 0;
  while (perfect.has(cursor)) {
    current++;
    cursor = keyAdd(cursor, -1);
  }
  // بهترین رکورد تاریخی
  const sorted = [...perfect].sort();
  let best = 0;
  let run = 0;
  let prev = "";
  for (const k of sorted) {
    if (prev && keyAdd(prev, 1) === k) run++;
    else run = 1;
    best = Math.max(best, run);
    prev = k;
  }
  void todayNoonDate;
  return { current, best: Math.max(best, current) };
}

/** سری روزانه: N روز منتهی به امروز (یا بازه دلخواه) */
export function dailySeries(days: Record<string, DayRecord>, n: number) {
  const today = dateKey(todayNoon());
  return Array.from({ length: n }, (_, i) => {
    const key = keyAdd(today, -(n - 1 - i));
    return { key, count: dayCount(days[key]) };
  });
}

/** سری هفتگی: N هفته‌ی منتهی به این هفته */
export function weeklySeries(days: Record<string, DayRecord>, n: number) {
  const anchor = todayNoon();
  return Array.from({ length: n }, (_, i) => {
    const weekStart = addDays(startOfWeek(anchor), -(n - 1 - i) * 7);
    const keys = weekKeys(weekStart);
    const el = elapsed(keys);
    const count = keys.reduce((s, k) => s + dayCount(days[k]), 0);
    const rate = el.length ? Math.round((count / (el.length * 5)) * 100) : 0;
    return { start: dateKey(weekStart), count, rate, elapsed: el.length };
  });
}

/** سری ماهانه: N ماه شمسی منتهی به ماه جاری */
export function monthlySeries(days: Record<string, DayRecord>, n: number) {
  const t = jOf(dateKey(todayNoon()));
  return Array.from({ length: n }, (_, i) => {
    const { jy, jm } = jMonthAdd(t.jy, t.jm, -(n - 1 - i));
    const keys = monthKeys(jy, jm);
    const el = elapsed(keys);
    const count = keys.reduce((s, k) => s + dayCount(days[k]), 0);
    const rate = el.length ? Math.round((count / (el.length * 5)) * 100) : 0;
    return { jy, jm, count, rate, elapsed: el.length };
  });
}

/** بیشترین روزهای تکمیل‌شده (جدول برترین‌ها) */
export function bestDays(days: Record<string, DayRecord>, limit = 5) {
  return Object.keys(days)
    .map((k) => ({ key: k, count: dayCount(days[k]) }))
    .filter((d) => d.count === 5)
    .sort((a, b) => (a.key < b.key ? 1 : -1))
    .slice(0, limit);
}

/** روزهای بدون هیچ ثبت */
export function emptyDays(days: Record<string, DayRecord>, sinceKey: string): string[] {
  const today = dateKey(todayNoon());
  const out: string[] = [];
  let k = sinceKey;
  while (k <= today) {
    if (dayCount(days[k]) === 0) out.push(k);
    k = keyAdd(k, 1);
  }
  return out;
}
