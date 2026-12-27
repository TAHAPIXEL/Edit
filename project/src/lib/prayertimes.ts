import type { PrayerKey, Settings } from "./types";
import { faNum, pad2 } from "./jalali";

/**
 * ساعت نمازها به وقت شیراز (منطقه‌ی زمانی ایران — Asia/Tehran، یکسان با تهران)
 * صبح ۰۵:۲۹ · ظهر ۱۲:۰۱ · مغرب ۱۷:۲۷
 * عصر به ظهر و عشا به مغرب «وصله» است، پس با فاصله‌ی تنظیم‌شدنی محاسبه می‌شود.
 */

export const SHIRAZ_TZ = "Asia/Tehran";
export const SHIRAZ_LABEL = "شیراز";
export const CITY_ZONE_LABEL: Record<"shiraz" | "device", string> = {
  shiraz: "به وقت شیراز",
  device: "به وقت دستگاه",
};

export const BASE_TIMES: { key: "fajr" | "zuhr" | "maghrib"; time: string; note: string }[] = [
  { key: "fajr", time: "05:29", note: "اذان صبح — سپیده‌ی صادق" },
  { key: "zuhr", time: "12:01", note: "زوال آفتاب" },
  { key: "maghrib", time: "17:27", note: "غروب آفتاب" },
];

export function deviceZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "local";
  } catch {
    return "local";
  }
}

export function toMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(hhmm.trim());
  if (!m) return 0;
  return Math.min(23 * 60 + 59, Number(m[1]) * 60 + Number(m[2]));
}

export function toHHMM(mins: number): string {
  const m = ((mins % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
}

/** پنج نماز با ساعت کامل: عصر = ظهر + فاصله، عشا = مغرب + فاصله */
export function prayerTimes(s: Settings): Record<PrayerKey, string> {
  const zuhr = toMinutes(s.prayerTimes.fajr && s.prayerTimes.zuhr ? s.prayerTimes.zuhr : "12:01");
  const maghrib = toMinutes(s.prayerTimes.maghrib || "17:27");
  return {
    fajr: s.prayerTimes.fajr || "05:29",
    zuhr: s.prayerTimes.zuhr || "12:01",
    asr: toHHMM(zuhr + Math.max(0, s.asrOffset)),
    maghrib: s.prayerTimes.maghrib || "17:27",
    isha: toHHMM(maghrib + Math.max(0, s.ishaOffset)),
  };
}

export type TimeParts = {
  h: number;
  m: number;
  s: number;
  mins: number; // دقیقه‌ی روز
  y: number;
  mo: number;
  d: number;
  key: string; // YYYY-MM-DD در همان منطقه
};

const cache = new Map<string, Intl.DateTimeFormat>();

export function partsInZone(zone: "shiraz" | "device"): TimeParts {
  const tz = zone === "shiraz" ? SHIRAZ_TZ : deviceZone();
  let fmt = cache.get(tz);
  if (!fmt) {
    try {
      fmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: tz,
        hour12: false,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      fmt = new Intl.DateTimeFormat("en-GB", {
        hour12: false,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    }
    cache.set(tz, fmt);
  }
  const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
  const h = Number(p.hour) % 24;
  const m = Number(p.minute);
  const s = Number(p.second);
  return { h, m, s, mins: h * 60 + m, y: Number(p.year), mo: Number(p.month), d: Number(p.day), key: `${p.year}-${p.month}-${p.day}` };
}

/** ساعت یک timestamp در منطقه‌ی انتخابی، با ارقام فارسی */
export function formatClock(ts: number | undefined, zone: "shiraz" | "device"): string {
  if (!ts) return "";
  const tz = zone === "shiraz" ? SHIRAZ_TZ : deviceZone();
  try {
    const f = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const p = Object.fromEntries(f.formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
    return faNum(`${String(Number(p.hour) % 24).padStart(2, "0")}:${p.minute}`);
  } catch {
    const d = new Date(ts);
    return faNum(`${pad2(d.getHours())}:${pad2(d.getMinutes())}`);
  }
}

export function clockString(parts: TimeParts, withSeconds = true): string {
  return faNum(
    withSeconds
      ? `${pad2(parts.h)}:${pad2(parts.m)}:${pad2(parts.s)}`
      : `${pad2(parts.h)}:${pad2(parts.m)}`
  );
}

export function countdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return faNum(`${pad2(h)}:${pad2(m)}:${pad2(s)}`);
}

export type PrayerMoment = {
  key: PrayerKey;
  time: string;
  mins: number;
  passed: boolean;
  isNext: boolean;
  minutesUntil: number;
};

export type DayClock = {
  moments: PrayerMoment[];
  next: PrayerMoment;
  prev: PrayerMoment | null;
  now: TimeParts;
  mins: number;
  /** پیشرفت از اذان صبح تا انتهای شب (عشا + ۲ ساعت) */
  daySpan: { start: number; end: number };
  progress: number; // ۰..۱
  isNight: boolean;
  inWindow: PrayerKey | null; // نماز جاری
};

export function buildDayClock(times: Record<PrayerKey, string>, zone: "shiraz" | "device"): DayClock {
  const order: PrayerKey[] = ["fajr", "zuhr", "asr", "maghrib", "isha"];
  const now = partsInZone(zone);
  const mins = now.mins;
  const list = order.map((k) => ({ key: k, time: times[k], mins: toMinutes(times[k]) }));
  const fajrM = list[0].mins;
  const ishaM = list[4].mins;
  const end = Math.min(1439, ishaM + 120);

  let nextIdx = list.findIndex((l) => l.mins > mins);
  if (nextIdx === -1) nextIdx = 0; // بعد از عشا → فردا صبح

  const moments: PrayerMoment[] = list.map((l, i) => {
    const passed = mins >= l.mins;
    const isNext = i === nextIdx;
    let minutesUntil = isNext
      ? i === 0 && mins < list[0].mins
        ? list[0].mins - mins
        : i === 0
          ? 1440 - mins + list[0].mins
          : l.mins - mins
      : (l.mins - mins + 1440) % 1440;
    return { ...l, passed, isNext, minutesUntil };
  });

  let inWindow: PrayerKey | null = null;
  for (let i = list.length - 1; i >= 0; i--) {
    if (mins >= list[i].mins) {
      inWindow = list[i].key;
      break;
    }
  }

  const span = end - fajrM;
  const progress = Math.max(0, Math.min(1, (mins - fajrM) / Math.max(span, 1)));

  return {
    moments,
    next: moments[nextIdx],
    prev: nextIdx === 0 ? moments[4] : moments[nextIdx - 1],
    now,
    mins,
    daySpan: { start: fajrM, end },
    progress,
    isNight: mins < fajrM || mins >= list[3].mins,
    inWindow,
  };
}

/* ---------------- رنگ آسمان بر اساس زمان ---------------- */

type Stop = { at: number; top: string; bottom: string };
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const toHex = (v: number[]) =>
  "#" + v.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("");

function mix(a: string, b: string, t: number) {
  const A = hex(a);
  const B = hex(b);
  return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}

const KEYSTOPS: Stop[] = [
  { at: 0, top: "#050d16", bottom: "#0b1b24" }, // نیمه‌شب
  { at: 4 * 60, top: "#071527", bottom: "#122b3a" }, // سحرگاه
  { at: 5 * 60 + 29, top: "#1b2b48", bottom: "#6b4a52" }, // اذان صبح
  { at: 6 * 60 + 30, top: "#4a5f80", bottom: "#d8a05f" }, // طلوع
  { at: 9 * 60, top: "#6fa0b4", bottom: "#cfe0c8" }, // صبح
  { at: 12 * 60 + 1, top: "#7fb6bd", bottom: "#e6dfba" }, // ظهر
  { at: 15 * 60, top: "#6ba3ad", bottom: "#dcc79a" }, // عصر
  { at: 17 * 60 + 27, top: "#8a4f4a", bottom: "#e08a4a" }, // اذان مغرب
  { at: 18 * 60 + 40, top: "#2a2140", bottom: "#7a4550" }, // شفق
  { at: 19 * 60 + 40, top: "#0d1729", bottom: "#1c2b3c" }, // عشا
  { at: 24 * 60, top: "#050d16", bottom: "#0b1b24" },
];

export function skyColors(mins: number): { top: string; bottom: string } {
  for (let i = 0; i < KEYSTOPS.length - 1; i++) {
    const a = KEYSTOPS[i];
    const b = KEYSTOPS[i + 1];
    if (mins >= a.at && mins <= b.at) {
      const t = (mins - a.at) / Math.max(1, b.at - a.at);
      return { top: mix(a.top, b.top, t), bottom: mix(a.bottom, b.bottom, t) };
    }
  }
  return { top: KEYSTOPS[0].top, bottom: KEYSTOPS[0].bottom };
}

/** دقیقه‌ی روزِ یک timestamp در منطقه‌ی زمانی انتخابی */
export function minutesOfDayInZone(ts: number, zone: "shiraz" | "device"): number {
  const tz = zone === "shiraz" ? SHIRAZ_TZ : deviceZone();
  try {
    const f = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const p = Object.fromEntries(f.formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
    return (Number(p.hour) % 24) * 60 + Number(p.minute);
  } catch {
    const d = new Date(ts);
    return d.getHours() * 60 + d.getMinutes();
  }
}

export type PrayStatus = "none" | "ontime" | "late" | "early";

/**
 * پنجره‌ی زمانی هر نماز: از اذان خود تا آغاز وقت بعدی
 * (چون عصر به ظهر و عشا به مغرب وصله است، وقت ظهر تا مغرب و وقت مغرب تا نیمه‌شب ادامه دارد)
 */
export function prayerWindows(times: Record<PrayerKey, string>): Record<PrayerKey, { start: number; end: number }> {
  const f = toMinutes(times.fajr);
  const z = toMinutes(times.zuhr);
  const a = toMinutes(times.asr);
  const m = toMinutes(times.maghrib);
  const i = toMinutes(times.isha);
  const nightCap = Math.min(1439, i + 120);
  return {
    fajr: { start: f, end: z },
    zuhr: { start: z, end: m },
    asr: { start: a, end: m },
    maghrib: { start: m, end: nightCap },
    isha: { start: i, end: 1439 },
  };
}

/** وضعیت ثبت یک نماز نسبت به وقت شرعی‌اش */
export function prayerStatus(
  recordedAt: number | undefined,
  times: Record<PrayerKey, string>,
  key: PrayerKey,
  zone: "shiraz" | "device"
): PrayStatus {
  if (!recordedAt) return "none";
  const rec = minutesOfDayInZone(recordedAt, zone);
  const w = prayerWindows(times)[key];
  if (rec < w.start - 1) return "early";
  if (rec > w.end) return "late";
  return "ontime";
}

/** تاخیر ثبت نسبت به پایان وقت، به دقیقه */
export function lateMinutes(
  recordedAt: number | undefined,
  times: Record<PrayerKey, string>,
  key: PrayerKey,
  zone: "shiraz" | "device"
): number {
  if (!recordedAt) return 0;
  const rec = minutesOfDayInZone(recordedAt, zone);
  const w = prayerWindows(times)[key];
  return rec > w.end ? rec - w.end : 0;
}

export const PRAYER_ORDER: PrayerKey[] = ["fajr", "zuhr", "asr", "maghrib", "isha"];
