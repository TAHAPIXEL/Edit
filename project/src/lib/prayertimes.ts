import type { PrayerKey, Settings } from "./types";
import { faNum, pad2 } from "./jalali";

/**
 * اوقات شرعی شیراز (منطقه‌ی زمانی ایران — Asia/Tehran، یکسان با تهران)
 * بر اساس جدول اوقات شرعی شیراز؛ ممکن است محاسبات منابع مختلف یکی‌دو دقیقه اختلاف داشته باشند.
 * صبح: اذان ۰۵:۳۰ تا طلوع آفتاب ۰۶:۵۴
 * ظهر: اذان ۱۲:۰۱ · عصر: وقت فضیلت ۱۴:۵۱ — هر دو تا ساعت ۱۷:۰۹
 * مغرب: اذان ۱۷:۲۸ · عشا: اذان ۱۸:۱۵ — پایان وقت معمول هر دو ۲۳:۲۰
 * ظهر و عصر و نیز مغرب و عشا با هم هم‌پوشانی دارند (وقت هر دو هم‌زمان فعال است).
 */

export const SHIRAZ_TZ = "Asia/Tehran";
export const SHIRAZ_LABEL = "شیراز";
export const CITY_ZONE_LABEL: Record<"shiraz" | "device", string> = {
  shiraz: "به وقت شیراز",
  device: "به وقت دستگاه",
};

/** ساعت‌های اذان پیش‌فرض (جدول اوقات شرعی شیراز) */
export const DEFAULT_PRAYER_TIMES: Record<PrayerKey, string> = {
  fajr: "05:30",
  zuhr: "12:01",
  asr: "14:51",
  maghrib: "17:28",
  isha: "18:15",
};

/** پایان وقت شرعی هر نماز پیش‌فرض (لحظه‌ی گذشتن وقت) */
export const DEFAULT_PRAYER_ENDS: Record<PrayerKey, string> = {
  fajr: "06:54",
  zuhr: "17:09",
  asr: "17:09",
  maghrib: "23:20",
  isha: "23:20",
};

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

/** ساعت اذان هر پنج نماز از تنظیمات (با جایگزین پیش‌فرض شیراز) */
export function prayerTimes(s: Settings): Record<PrayerKey, string> {
  const out = {} as Record<PrayerKey, string>;
  (Object.keys(DEFAULT_PRAYER_TIMES) as PrayerKey[]).forEach((k) => {
    out[k] = toHHMM(toMinutes(s.prayerTimes?.[k] || DEFAULT_PRAYER_TIMES[k]));
  });
  return out;
}

/** پایان وقت هر پنج نماز از تنظیمات (با جایگزین پیش‌فرض شیراز) */
export function prayerEnds(s: Settings): Record<PrayerKey, string> {
  const out = {} as Record<PrayerKey, string>;
  (Object.keys(DEFAULT_PRAYER_ENDS) as PrayerKey[]).forEach((k) => {
    out[k] = toHHMM(toMinutes(s.prayerEnds?.[k] || DEFAULT_PRAYER_ENDS[k]));
  });
  return out;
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
  time: string; // اذان (آغاز وقت)
  mins: number; // دقیقه‌ی آغاز وقت
  end: number; // دقیقه‌ی پایان وقت شرعی
  passed: boolean; // اذان گذشته است
  active: boolean; // اکنون داخل وقت شرعی است (آغاز تا پایان وقت)
  expired: boolean; // پایان وقت گذشته است
  isNext: boolean;
  minutesUntil: number;
};

export type DayClock = {
  moments: PrayerMoment[];
  next: PrayerMoment;
  prev: PrayerMoment | null;
  now: TimeParts;
  mins: number;
  /** پیشرفت از اذان صبح تا پایان وقت عشا */
  daySpan: { start: number; end: number };
  progress: number; // ۰..۱
  isNight: boolean;
  /** همه‌ی نمازهایی که اکنون وقتشان فعال است (ظهر و عصر، و مغرب و عشا، هم‌زمان فعال‌اند) */
  active: PrayerKey[];
  /** نماز جاری: آخرین نمازی از نمازهای فعال که وقتش آغاز شده است */
  inWindow: PrayerKey | null;
};

export function buildDayClock(
  times: Record<PrayerKey, string>,
  zone: "shiraz" | "device",
  ends: Record<PrayerKey, string> = DEFAULT_PRAYER_ENDS
): DayClock {
  const order: PrayerKey[] = ["fajr", "zuhr", "asr", "maghrib", "isha"];
  const now = partsInZone(zone);
  const mins = now.mins;
  const list = order.map((k) => ({ key: k, time: times[k], mins: toMinutes(times[k]) }));
  const windows = prayerWindows(times, ends);
  const fajrM = list[0].mins;
  const end = windows.isha.end; // پایان وقت عشا (۲۳:۲۰)

  let nextIdx = list.findIndex((l) => l.mins > mins);
  if (nextIdx === -1) nextIdx = 0; // بعد از عشا → فردا صبح

  const moments: PrayerMoment[] = list.map((l, i) => {
    const passed = mins >= l.mins;
    const endMins = windows[l.key].end;
    const isNext = i === nextIdx;
    let minutesUntil = isNext
      ? i === 0 && mins < list[0].mins
        ? list[0].mins - mins
        : i === 0
          ? 1440 - mins + list[0].mins
          : l.mins - mins
      : (l.mins - mins + 1440) % 1440;
    return {
      ...l,
      end: endMins,
      active: mins >= l.mins && mins <= endMins,
      expired: mins > endMins,
      passed,
      isNext,
      minutesUntil,
    };
  });

  const active = moments.filter((m) => m.active).map((m) => m.key);
  let inWindow: PrayerKey | null = null;
  for (let i = moments.length - 1; i >= 0; i--) {
    if (moments[i].active) {
      inWindow = moments[i].key;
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
    active,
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
  { at: 5 * 60 + 30, top: "#1b2b48", bottom: "#6b4a52" }, // اذان صبح ۰۵:۳۰
  { at: 6 * 60 + 54, top: "#4a5f80", bottom: "#d8a05f" }, // طلوع آفتاب ۰۶:۵۴ — پایان وقت صبح
  { at: 9 * 60, top: "#6fa0b4", bottom: "#cfe0c8" }, // صبح
  { at: 12 * 60 + 1, top: "#7fb6bd", bottom: "#e6dfba" }, // اذان ظهر ۱۲:۰۱
  { at: 14 * 60 + 51, top: "#6ba3ad", bottom: "#dcc79a" }, // وقت فضیلت عصر ۱۴:۵۱
  { at: 17 * 60 + 9, top: "#8a6a4a", bottom: "#d99a5f" }, // پایان وقت ظهر و عصر ۱۷:۰۹
  { at: 17 * 60 + 28, top: "#8a4f4a", bottom: "#e08a4a" }, // اذان مغرب ۱۷:۲۸
  { at: 18 * 60 + 15, top: "#4a2f47", bottom: "#7a4550" }, // اذان عشا ۱۸:۱۵
  { at: 23 * 60 + 20, top: "#0d1729", bottom: "#1c2b3c" }, // پایان وقت مغرب و عشا ۲۳:۲۰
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

/**
 * پنجره‌ی زمانی هر نماز: از اذان خودش تا پایان وقت شرعی‌اش.
 * صبح تا طلوع آفتاب (۰۶:۵۴)، ظهر و عصر هر دو تا ۱۷:۰۹، و مغرب و عشا هر دو تا ۲۳:۲۰.
 * پنجره‌ها هم‌پوشانی دارند؛ ممکن است دو نماز هم‌زمان «در وقت» باشند.
 * گذشتن پایان وقت فقط یعنی وقت شرعی نماز تمام شده است؛ ثبت نماز پس از آن هم ممکن است.
 */
export function prayerWindows(
  times: Record<PrayerKey, string>,
  ends: Record<PrayerKey, string> = DEFAULT_PRAYER_ENDS
): Record<PrayerKey, { start: number; end: number }> {
  const out = {} as Record<PrayerKey, { start: number; end: number }>;
  (Object.keys(DEFAULT_PRAYER_TIMES) as PrayerKey[]).forEach((k) => {
    const start = toMinutes(times[k] || DEFAULT_PRAYER_TIMES[k]);
    const end = Math.min(1439, Math.max(start, toMinutes(ends[k] || DEFAULT_PRAYER_ENDS[k])));
    out[k] = { start, end };
  });
  return out;
}

export const PRAYER_ORDER: PrayerKey[] = ["fajr", "zuhr", "asr", "maghrib", "isha"];
