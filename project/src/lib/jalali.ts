/**
 * تبدیل تاریخ میلادی ⇄ شمسی و ابزارهای تقویم
 * الگوریتم ۳۳ ساله (Jalali) — دقیق برای بازه سال‌های ۱۱۷۸ تا ۱۶۳۳ شمسی
 */

export type JDate = { jy: number; jm: number; jd: number };
export type GDate = { gy: number; gm: number; gd: number };

const div = (a: number, b: number) => Math.floor(a / b);

export const J_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

export const J_MONTHS_SHORT = [
  "فرو",
  "ارد",
  "خرد",
  "تیر",
  "مرد",
  "شهر",
  "مهر",
  "آبا",
  "آذر",
  "دی",
  "بهم",
  "اسف",
];

/** ترتیب هفته ایرانی: شنبه تا جمعه */
export const WEEK_DAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

export const WEEK_DAYS_SHORT = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/** تبدیل ارقام لاتین به فارسی */
export function faNum(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/** تبدیل ارقام فارسی/عربی به لاتین */
export function toEnDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

/* ------------------------------------------------------------------ */
/*  تبدیل‌های اصلی                                                    */
/* ------------------------------------------------------------------ */

export function toJalali(gy: number, gm: number, gd: number): JDate {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  const g = gy <= 1600 ? gy - 621 : gy - 1600;
  const gy2 = gm > 2 ? g + 1 : g;
  let days =
    365 * g +
    div(gy2 + 3, 4) -
    div(gy2 + 99, 100) +
    div(gy2 + 399, 400) -
    80 +
    gd +
    gdm[gm - 1];

  jy += 33 * div(days, 12053);
  days %= 12053;
  jy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    jy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + div(days, 31) : 7 + div(days - 186, 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

export function toGregorian(jy: number, jm: number, jd: number): GDate {
  let gy = jy <= 979 ? 621 : 1600;
  let j = jy <= 979 ? jy : jy - 979;
  let days =
    365 * j +
    div(j, 33) * 8 +
    div((j % 33) + 3, 4) +
    78 +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);

  gy += 400 * div(days, 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * div(--days, 36524);
    days %= 36524;
    if (days > 365) days++;
  }
  gy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    gy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const sal_a = [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  while (gm < 13 && gd > sal_a[gm]) {
    gd -= sal_a[gm];
    gm++;
  }
  return { gy, gm, gd };
}

export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  // اسفند: با تبدیل مرزی مشخص می‌شود
  const g1 = toGregorian(jy, 12, 30);
  const d1 = new Date(g1.gy, g1.gm - 1, g1.gd);
  const g2 = toGregorian(jy + 1, 1, 1);
  const d2 = new Date(g2.gy, g2.gm - 1, g2.gd);
  const diff = Math.round((d2.getTime() - d1.getTime()) / 86400000);
  return diff === 1 ? 30 : 29;
}

export function isJalaliLeap(jy: number): boolean {
  return jalaliMonthLength(jy, 12) === 30;
}

/** شماره روز از ابتدای سال شمسی */
export function dayOfJYear({ jm, jd }: JDate): number {
  return (jm <= 6 ? (jm - 1) * 31 : 186 + (jm - 7) * 30) + jd;
}

/* ------------------------------------------------------------------ */
/*  کلید تاریخ (محلی) — YYYY-MM-DD                                    */
/* ------------------------------------------------------------------ */

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function keyToDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d.getTime());
  r.setDate(r.getDate() + n);
  return r;
}

export function keyAdd(key: string, n: number): string {
  return dateKey(addDays(keyToDate(key), n));
}

/** اندیس روز هفته ایرانی: شنبه=۰ … جمعه=۶ */
export function persianDow(d: Date): number {
  return (d.getDay() + 1) % 7;
}

/** شنبه‌ی همان هفته */
export function startOfWeek(d: Date): Date {
  const r = new Date(d.getTime());
  r.setDate(r.getDate() - persianDow(r));
  r.setHours(12, 0, 0, 0);
  return r;
}

/** هفت روز هفته (شنبه تا جمعه) */
export function weekDates(d: Date): Date[] {
  const s = startOfWeek(d);
  return Array.from({ length: 7 }, (_, i) => addDays(s, i));
}

export function weekKeys(d: Date): string[] {
  return weekDates(d).map(dateKey);
}

/** شنبه‌ی هفته به‌علاوان شماره هفته از ابتدای سال */
export function weekNumber(d: Date): number {
  const s = startOfWeek(d);
  const j = toJalali(s.getFullYear(), s.getMonth() + 1, s.getDate());
  return Math.floor((dayOfJYear(j) - 1) / 7) + 1;
}

/* ------------------------------------------------------------------ */
/*  قالب‌بندی                                                         */
/* ------------------------------------------------------------------ */

export function jOf(key: string): JDate {
  const d = keyToDate(key);
  return toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function dayName(key: string): string {
  return WEEK_DAYS[persianDow(keyToDate(key))];
}

export function formatJalali(
  key: string,
  opts: { style?: "short" | "long" | "full"; withYear?: boolean } = {}
): string {
  const { style = "long", withYear = true } = opts;
  const j = jOf(key);
  if (style === "short") {
    return withYear
      ? `${faNum(j.jd)} ${J_MONTHS_SHORT[j.jm - 1]} ${faNum(j.jy % 100)}`
      : `${faNum(j.jd)} ${J_MONTHS_SHORT[j.jm - 1]}`;
  }
  if (style === "full") {
    return `${dayName(key)} ${faNum(j.jd)} ${J_MONTHS[j.jm - 1]}${withYear ? " " + faNum(j.jy) : ""}`;
  }
  return `${faNum(j.jd)} ${J_MONTHS[j.jm - 1]}${withYear ? " " + faNum(j.jy) : ""}`;
}

const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatGregorian(key: string): string {
  const d = keyToDate(key);
  return `${EN_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatTime(ts: number | undefined): string {
  if (!ts) return "";
  const d = new Date(ts);
  return faNum(`${pad2(d.getHours())}:${pad2(d.getMinutes())}`);
}

/* ------------------------------------------------------------------ */
/*  تقویم ماهانه                                                      */
/* ------------------------------------------------------------------ */

export type MonthCell = { key: string; j: JDate; inMonth: boolean; dow: number };

/** شبکه‌ی ماه شمسی با شروع از شنبه */
export function jMonthGrid(jy: number, jm: number): MonthCell[] {
  const first = toGregorian(jy, jm, 1);
  const firstDate = new Date(first.gy, first.gm - 1, first.gd, 12);
  const lead = persianDow(firstDate);
  const len = jalaliMonthLength(jy, jm);
  const cells: MonthCell[] = [];

  for (let i = lead; i > 0; i--) {
    const d = addDays(firstDate, -i);
    const j = toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    cells.push({ key: dateKey(d), j, inMonth: false, dow: persianDow(d) });
  }
  for (let i = 0; i < len; i++) {
    const d = addDays(firstDate, i);
    cells.push({
      key: dateKey(d),
      j: { jy, jm, jd: i + 1 },
      inMonth: true,
      dow: persianDow(d),
    });
  }
  while (cells.length % 7 !== 0) {
    const lastKey = cells[cells.length - 1].key;
    const d = addDays(keyToDate(lastKey), 1);
    const j = toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    cells.push({ key: dateKey(d), j, inMonth: false, dow: persianDow(d) });
  }
  return cells;
}

export function jMonthAdd(jy: number, jm: number, delta: number): { jy: number; jm: number } {
  let m = jm - 1 + delta;
  let y = jy;
  while (m < 0) {
    m += 12;
    y--;
  }
  while (m > 11) {
    m -= 12;
    y++;
  }
  return { jy: y, jm: m + 1 };
}

/** تاریخ امروز به شمسی */
export function todayJ(): JDate {
  const n = new Date();
  return toJalali(n.getFullYear(), n.getMonth() + 1, n.getDate());
}

/** امروز با ساعت ۱۲ ظهر (برای مقایسه‌های امن) */
export function todayNoon(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12);
}

export function isValidKey(key: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(key);
}
