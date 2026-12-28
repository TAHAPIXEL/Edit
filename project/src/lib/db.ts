import type { DayRecord, Settings, Backup } from "./types";
import { DEFAULT_SETTINGS, SCHEDULE_VERSION } from "./types";

/**
 * ذخیره‌سازی: IndexedDB به‌عنوان منبع اصلی + آینه‌ی localStorage
 * (برای پایداری داده در حالت‌های خاص و مرورگرهایی بدون IDB)
 */

const DB_NAME = "namaznegar";
const DB_VERSION = 1;
const STORE_DAYS = "days";
const LS_DAYS = "namaznegar:days";
const LS_SETTINGS = "namaznegar:settings";

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDB(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_DAYS)) {
          db.createObjectStore(STORE_DAYS, { keyPath: "date" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function tx(db: IDBDatabase, mode: IDBTransactionMode) {
  return db.transaction(STORE_DAYS, mode).objectStore(STORE_DAYS);
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/* --------------------------- خواندن --------------------------- */

export async function loadDays(): Promise<Record<string, DayRecord>> {
  // ۱) IndexedDB
  try {
    const db = await openDB();
    if (db) {
      const all = await wrap<DayRecord[]>(tx(db, "readonly").getAll() as IDBRequest<DayRecord[]>);
      const map: Record<string, DayRecord> = {};
      for (const rec of all) map[rec.date] = rec;
      const fromLS = readLS();
      // ۲) آینه‌ی جدیدتر؟ ادغام (برای مواردی مثل حذف سایت از IDB)
      let merged = { ...fromLS, ...map };
      if (Object.keys(map).length === 0 && Object.keys(fromLS).length > 0) {
        await saveAllDays(fromLS); // بازیابی از آینه
        merged = { ...fromLS };
      }
      return sanitizeDays(merged);
    }
  } catch {
    /* بی‌خیال، به localStorage برمی‌گردیم */
  }
  return sanitizeDays(readLS());
}

function readLS(): Record<string, DayRecord> {
  try {
    const raw = localStorage.getItem(LS_DAYS);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export function loadSettings(): Settings {
  let stored: Record<string, unknown> = {};
  try {
    const raw = localStorage.getItem(LS_SETTINGS);
    if (raw) stored = JSON.parse(raw) || {};
  } catch {
    stored = {};
  }
  // جدول اوقات قدیمی (سه ساعت پایه + وصله) یا نبودِ نسخه‌ی جدول ⇒ مهاجرت به جدول فعلی شیراز
  const hasCurrentSchedule =
    stored.scheduleVersion === SCHEDULE_VERSION &&
    typeof stored.prayerTimes === "object" &&
    stored.prayerTimes !== null &&
    typeof stored.prayerEnds === "object" &&
    stored.prayerEnds !== null;
  const { showTimes: _showTimes, asrOffset: _asrOffset, ishaOffset: _ishaOffset, ...rest } =
    stored as Record<string, unknown> & {
      showTimes?: unknown;
      asrOffset?: unknown;
      ishaOffset?: unknown;
    };
  const merged: Settings = {
    ...DEFAULT_SETTINGS,
    ...(rest as Partial<Settings>),
    prayerTimes: hasCurrentSchedule
      ? { ...DEFAULT_SETTINGS.prayerTimes, ...(stored.prayerTimes as Settings["prayerTimes"]) }
      : { ...DEFAULT_SETTINGS.prayerTimes },
    prayerEnds: hasCurrentSchedule
      ? { ...DEFAULT_SETTINGS.prayerEnds, ...(stored.prayerEnds as Settings["prayerEnds"]) }
      : { ...DEFAULT_SETTINGS.prayerEnds },
    scheduleVersion: SCHEDULE_VERSION,
  };
  if (!hasCurrentSchedule) {
    // نتیجه‌ی مهاجرت را ذخیره کن تا تنظیمات جدید روی دستگاه تثبیت شود
    try {
      localStorage.setItem(LS_SETTINGS, JSON.stringify(merged));
    } catch {
      /* ignore */
    }
  }
  return merged;
}

export function sanitizeDays(map: Record<string, DayRecord>): Record<string, DayRecord> {
  const out: Record<string, DayRecord> = {};
  for (const [k, v] of Object.entries(map || {})) {
    if (!v || typeof v !== "object") continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    const prayers: Record<string, { done: boolean; planned?: boolean }> = {};
    for (const p of ["fajr", "zuhr", "asr", "maghrib", "isha"] as const) {
      const e = (v.prayers || ({} as never))[p];
      // ساعت لحظه‌ی ثبت عمداً نگه داشته نمی‌شود؛ فقط «ثبت شده» باقی می‌ماند
      prayers[p] = {
        done: Boolean(e?.done),
        planned: Boolean(e?.planned),
      };
    }
    out[k] = {
      date: k,
      prayers: prayers as DayRecord["prayers"],
      note: typeof v.note === "string" ? v.note : undefined,
      updatedAt: Number(v.updatedAt) || Date.now(),
    };
  }
  return out;
}

/* --------------------------- نوشتن --------------------------- */

export async function saveDay(rec: DayRecord): Promise<void> {
  const ls = readLS();
  ls[rec.date] = rec;
  writeLS(ls);
  try {
    const db = await openDB();
    if (db) await wrap(tx(db, "readwrite").put(rec));
  } catch {
    /* آینه نوشته شده است */
  }
}

export async function saveAllDays(map: Record<string, DayRecord>): Promise<void> {
  writeLS(map);
  try {
    const db = await openDB();
    if (db) {
      const store = tx(db, "readwrite");
      const list = Object.values(map);
      await Promise.all(list.map((r) => wrap(store.put(r))));
    }
  } catch {
    /* ignore */
  }
}

export async function removeDay(date: string): Promise<void> {
  const ls = readLS();
  delete ls[date];
  writeLS(ls);
  try {
    const db = await openDB();
    if (db) await wrap(tx(db, "readwrite").delete(date));
  } catch {
    /* ignore */
  }
}

export async function clearAll(): Promise<void> {
  writeLS({});
  try {
    const db = await openDB();
    if (db) await wrap(tx(db, "readwrite").clear());
  } catch {
    /* ignore */
  }
}

function writeLS(map: Record<string, DayRecord>) {
  try {
    localStorage.setItem(LS_DAYS, JSON.stringify(map));
  } catch {
    /* حافظه پر است */
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

/* ----------------------- پشتیبان / بازیابی ----------------------- */

export function downloadBackup(backup: Backup) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `namaznegar-backup-${backup.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadText(filename: string, text: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob(["\uFEFF" + text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function readBackupFile(file: File): Promise<Backup> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const data = JSON.parse(String(fr.result));
        if (!data || data.app !== "namaznegar" || !data.days)
          return reject(new Error("فایل پشتیبان معتبر نیست"));
        resolve(data as Backup);
      } catch {
        reject(new Error("خواندن فایل پشتیبان ممکن نشد"));
      }
    };
    fr.onerror = () => reject(new Error("خواندن فایل با خطا مواجه شد"));
    fr.readAsText(file);
  });
}
