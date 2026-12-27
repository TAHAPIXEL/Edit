import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../utils/cn";
import { useStore } from "../lib/store";
import { PRAYERS, dayCount, type PrayerKey } from "../lib/types";
import {
  faNum,
  formatGregorian,
  formatJalali,
  jOf,
  todayKey,
  dayName,
} from "../lib/jalali";
import { PrayerIcon, CheckIcon, ClockIcon, NoteIcon, SparkIcon, TrashIcon } from "./Icons";
import { Button, Chip, Ring } from "./ui";
import { formatClock, prayerStatus, prayerTimes, prayerWindows, partsInZone } from "../lib/prayertimes";

export function DayPanel({ date, compact = false }: { date: string; compact?: boolean }) {
  const { days, settings, togglePrayer, setDayAll, clearDay } = useStore();
  const rec = days[date];
  const count = dayCount(rec);
  const pct = (count / 5) * 100;
  const today = todayKey();
  const isFuture = date > today;
  const isToday = date === today;

  const [pulse, setPulse] = useState<PrayerKey | null>(null);
  const times = useMemo(
    () => prayerTimes(settings),
    [settings.prayerTimes, settings.asrOffset, settings.ishaOffset] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const windows = useMemo(() => prayerWindows(times), [times]);
  const nowMins = partsInZone(settings.clockZone).mins;

  const punctuality = useMemo(() => {
    if (!rec) return { onTime: 0, late: 0, early: 0 };
    let onTime = 0;
    let late = 0;
    let early = 0;
    for (const p of PRAYERS) {
      const st = prayerStatus(rec.prayers[p.key]?.at, times, p.key, settings.clockZone);
      if (st === "ontime") onTime++;
      else if (st === "late") late++;
      else if (st === "early") early++;
    }
    return { onTime, late, early };
  }, [rec, times, settings.clockZone]);

  const remaining = useMemo(
    () =>
      PRAYERS.filter((p) => !rec?.prayers[p.key]?.done)
        .map((p) => p.name.replace("نماز ", ""))
        .join("، "),
    [rec]
  );

  const onToggle = (key: PrayerKey) => {
    togglePrayer(date, key);
    const willBeDone = !rec?.prayers[key]?.done;
    if (willBeDone) {
      setPulse(key);
      window.setTimeout(() => setPulse(null), 700);
    }
  };

  const dateLabel =
    settings.dateStyle === "gregorian"
      ? formatGregorian(date)
      : formatJalali(date, { style: "full" });

  return (
    <div className="rounded-3xl border border-sabz-900/8 bg-white/85 p-4 shadow-soft sm:p-5 dark:border-white/8 dark:bg-sabz-950/50">
      {/* سربرگ روز */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-extrabold text-sabz-900 sm:text-lg dark:text-cream-100">
              {dayName(date)}
            </h3>
            {isToday && <Chip tone="gold">امروز</Chip>}
            {isFuture && <Chip tone="muted">روز آینده</Chip>}
            {rec?.prayers.fajr?.planned && <Chip tone="muted">برنامه‌ریزی</Chip>}
          </div>
          <div className="tabular mt-1 text-[12px] font-medium text-sabz-800/55 dark:text-cream-100/45">
            {dateLabel}
            {settings.dateStyle === "both" && (
              <span className="mx-1.5 opacity-40">|</span>
            )}
            {settings.dateStyle === "both" && <span>{formatGregorian(date)}</span>}
          </div>
        </div>
        <Ring value={pct} size={62} stroke={7}>
          <div className="text-center leading-none">
            <div className="tabular text-[15px] font-black text-sabz-900 dark:text-cream-100">
              {faNum(count)}
            </div>
            <div className="tabular text-[9px] font-bold text-sabz-800/45 dark:text-cream-100/40">
              از ۵
            </div>
          </div>
        </Ring>
      </div>

      {/* خلاصه روز */}
      <div
        className={cn(
          "mt-4 flex items-center gap-2 rounded-2xl px-3 py-2.5 text-[12px] font-semibold leading-6",
          count === 5
            ? "bg-gold-300/35 text-gold-600 dark:bg-gold-500/15 dark:text-gold-300"
            : count > 0
              ? "bg-sabz-100 text-sabz-800 dark:bg-sabz-900/60 dark:text-sabz-200"
              : "bg-sabz-900/5 text-sabz-800/60 dark:bg-white/5 dark:text-cream-100/50"
        )}
      >
        <SparkIcon className="size-4 shrink-0" />
        <span>
          {count === 5
            ? "این روز کامل است؛ ۵ نماز ثبت شده. تقبل شود!"
            : count === 0
              ? "برای این روز هنوز نمازی ثبت نشده است."
              : `${faNum(count)} نماز ثبت شده${remaining ? ` — باقی‌مانده: ${remaining}` : ""}`}
        </span>
        {count > 0 && (
          <span className="tabular mr-auto shrink-0 text-[10px] font-black opacity-75">
            {faNum(punctuality.onTime)} به‌وقت{punctuality.late ? ` · ${faNum(punctuality.late)} دیر` : ""}
            {punctuality.early ? ` · ${faNum(punctuality.early)} پیش از وقت` : ""}
          </span>
        )}
      </div>

      {isFuture && (
        <div className="mt-3 rounded-2xl border border-gold-500/25 bg-gold-300/15 px-3 py-2.5 text-[11.5px] font-semibold leading-6 text-gold-600 dark:bg-gold-500/10 dark:text-gold-300">
          این تاریخ هنوز نرسیده است. برای ثبت نماز در آن، «حالت برنامه‌ریزی» را از تنظیمات فعال کنید.
        </div>
      )}

      {/* ردیف نمازها */}
      <div className="mt-4 space-y-2">
        {PRAYERS.map((p) => {
          const entry = rec?.prayers[p.key];
          const done = Boolean(entry?.done);
          const planned = Boolean(entry?.planned);
          const Icon = PrayerIcon[p.key];
          const status = prayerStatus(entry?.at, times, p.key, settings.clockZone);
          return (
            <div
              key={p.key}
              className={cn(
                "group relative flex items-center gap-3 overflow-hidden rounded-2xl border p-2.5 transition-all duration-300 sm:p-3",
                done
                  ? "border-sabz-500/35 bg-gradient-to-l from-sabz-100/90 to-sabz-50/60 dark:border-sabz-500/25 dark:from-sabz-900/70 dark:to-sabz-950/40"
                  : "border-sabz-900/8 bg-cream-50/60 hover:border-sabz-400/40 dark:border-white/8 dark:bg-white/4"
              )}
            >
              {pulse === p.key && (
                <span className="pointer-events-none absolute inset-y-0 right-0 w-1/2 animate-ripple rounded-full bg-sabz-400/30" />
              )}
              <span
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-2xl transition-colors duration-300",
                  done
                    ? "bg-sabz-600 text-cream-50"
                    : "bg-sabz-100 text-sabz-700 dark:bg-white/8 dark:text-sabz-200"
                )}
              >
                <Icon className="size-6" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "text-[14px] font-extrabold",
                      done ? "text-sabz-900 dark:text-cream-100" : "text-sabz-900/85 dark:text-cream-100/80"
                    )}
                  >
                    {p.name}
                  </span>
                  {planned && !done && <Chip tone="muted">برنامه‌ریزی‌شده</Chip>}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-sabz-800/50 dark:text-cream-100/40">
                  <span className="tabular flex items-center gap-1 rounded-full bg-sabz-900/6 px-1.5 py-[1px] font-bold text-sabz-800/70 dark:bg-white/8 dark:text-cream-100/55">
                    اذان {faNum(times[p.key])}
                  </span>
                  {!done && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-[1px] text-[10px] font-bold",
                        !isFuture && nowMins >= windows[p.key].start && nowMins <= windows[p.key].end
                          ? "bg-sabz-500/20 text-sabz-700 dark:bg-sabz-500/20 dark:text-sabz-200"
                          : "bg-sabz-900/5 text-sabz-800/45 dark:bg-white/6 dark:text-cream-100/35"
                      )}
                    >
                      {isFuture
                        ? "روز آینده"
                        : nowMins > windows[p.key].end
                          ? "وقت گذشت"
                          : nowMins >= windows[p.key].start
                            ? "اکنون در وقت است"
                            : "پیش از اذان"}
                    </span>
                  )}
                  {done && entry?.at && settings.showTimes && (
                    <span
                      className={cn(
                        "tabular flex items-center gap-1 rounded-full px-1.5 py-[1px] font-bold",
                        status === "ontime" && "bg-sabz-200/80 text-sabz-800 dark:bg-sabz-700/60 dark:text-sabz-100",
                        status === "late" && "bg-gold-300/45 text-gold-600 dark:bg-gold-500/20 dark:text-gold-300",
                        status === "early" && "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                      )}
                      title={
                        status === "late"
                          ? "پس از گذشت وقت شرعی این نماز ثبت شده است"
                          : status === "early"
                            ? "پیش از اذان ثبت شده است"
                            : "در وقت شرعی ثبت شده است"
                      }
                    >
                      <ClockIcon className="size-3" />
                      {formatClock(entry.at, settings.clockZone)}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() => onToggle(p.key)}
                role="checkbox"
                aria-checked={done}
                aria-label={done ? `لغو ثبت ${p.name}` : `ثبت ${p.name}`}
                className={cn(
                  "relative grid size-11 shrink-0 place-items-center rounded-2xl transition-all duration-200",
                  "focus-visible:ring-2 focus-visible:ring-sabz-400/70 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-90",
                  done
                    ? "bg-sabz-600 text-cream-50 shadow-soft"
                    : "border-2 border-dashed border-sabz-900/20 text-transparent hover:border-sabz-500/60 hover:bg-sabz-50 dark:border-white/15 dark:hover:bg-white/8"
                )}
              >
                {done ? (
                  <CheckIcon className="size-6 animate-pop" />
                ) : (
                  <span className="text-[10px] font-black text-sabz-800/30 dark:text-cream-100/25">
                    ثبت
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* عملیات سریع */}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="soft" onClick={() => setDayAll(date, true)}>
          ثبت هر پنج نماز
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => clearDay(date)}
          disabled={count === 0}
        >
          <TrashIcon className="size-4" />
          پاک‌کردن نمازهای روز
        </Button>
      </div>

      {/* یادداشت */}
      {!compact && (
        <DayNote key={date} date={date} />
      )}

      {rec?.note && compact && (
        <div className="mt-3 rounded-2xl bg-sabz-50 p-3 text-[12px] leading-6 text-sabz-800/75 dark:bg-white/5 dark:text-cream-100/60">
          <span className="font-bold">یادداشت: </span>
          {rec.note}
        </div>
      )}

      <span className="sr-only">{jOf(date).jd}</span>
    </div>
  );
}


function DayNote({ date }: { date: string }) {
  const { days, setNote, toast } = useStore();
  const saved = days[date]?.note ?? "";
  const [value, setValue] = useState(saved);
  const timer = useRef<number | undefined>(undefined);
  const dirty = useRef(false);

  useEffect(() => {
    if (!dirty.current) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setNote(date, value);
    }, 700);
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, date]);

  return (
    <div className="mt-4">
      <label className="mb-2 flex items-center gap-2 text-[12px] font-bold text-sabz-900 dark:text-cream-100">
        <NoteIcon className="size-4 text-sabz-600 dark:text-sabz-300" />
        یادداشت این روز
      </label>
      <textarea
        value={value}
        onChange={(e) => {
          dirty.current = true;
          setValue(e.target.value);
        }}
        rows={3}
        maxLength={600}
        placeholder="مثلاً: نماز صبح را در مسجد خواندم…"
        className="w-full resize-none rounded-2xl border border-sabz-900/10 bg-cream-50/70 px-3.5 py-2.5 text-[13px] leading-6 text-sabz-900 outline-none transition-colors placeholder:text-sabz-800/30 focus:border-sabz-400/60 focus:bg-white dark:border-white/10 dark:bg-white/4 dark:text-cream-100 dark:placeholder:text-cream-100/25"
      />
      <div className="mt-1.5 flex items-center justify-between">
        <span className="tabular text-[10px] text-sabz-800/40 dark:text-cream-100/30">
          {value.trim() ? `${faNum(value.length)} نویسه · ذخیره خودکار` : "ذخیره خودکار"}
        </span>
        <button
          onClick={() => {
            setNote(date, value);
            toast("یادداشت ذخیره شد.", "success");
          }}
          className="text-[11px] font-bold text-sabz-700 underline-offset-4 hover:underline dark:text-sabz-300"
        >
          ذخیره کن
        </button>
      </div>
    </div>
  );
}
