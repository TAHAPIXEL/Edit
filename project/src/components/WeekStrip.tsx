import { useEffect, useMemo, useState } from "react";
import { cn } from "../utils/cn";
import {
  addDays,
  dateKey,
  faNum,
  formatGregorian,
  formatJalali,
  jOf,
  persianDow,
  startOfWeek,
  todayKey,
  todayNoon,
  weekNumber,
  WEEK_DAYS,
  WEEK_DAYS_SHORT,
} from "../lib/jalali";
import { dayCount } from "../lib/types";
import type { DayRecord } from "../lib/types";
import { Button, Modal } from "./ui";
import { MonthCalendar } from "./MonthCalendar";
import { CalendarIcon, ChevronLeft, ChevronRight, SparkIcon } from "./Icons";

export function WeekStrip({
  anchor,
  days,
  selected,
  onSelect,
  onShift,
}: {
  anchor: Date;
  days: Record<string, DayRecord>;
  selected: string;
  onSelect: (key: string) => void;
  onShift: (delta: number) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickMonth, setPickMonth] = useState(() => {
    const j = jOf(selected);
    return { jy: j.jy, jm: j.jm };
  });
  useEffect(() => {
    if (pickerOpen) {
      const j = jOf(selected);
      setPickMonth({ jy: j.jy, jm: j.jm });
    }
  }, [pickerOpen, selected]);
  const week = useMemo(() => {
    const s = startOfWeek(anchor);
    return Array.from({ length: 7 }, (_, i) => addDays(s, i));
  }, [anchor]);

  const today = todayKey();
  const isCurrentWeek = dateKey(startOfWeek(anchor)) === dateKey(startOfWeek(todayNoon()));

  return (
    <div className="rounded-3xl border border-sabz-900/8 bg-white/80 p-3 shadow-soft sm:p-4 dark:border-white/8 dark:bg-sabz-950/50">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onShift(-1)}
            className="grid size-9 place-items-center rounded-xl text-sabz-800/70 transition-colors hover:bg-sabz-100 dark:text-cream-100/70 dark:hover:bg-white/10"
            aria-label="هفته قبل"
          >
            <ChevronRight className="size-5" />
          </button>
          <button
            onClick={() => onShift(1)}
            disabled={isCurrentWeek}
            className="grid size-9 place-items-center rounded-xl text-sabz-800/70 transition-colors hover:bg-sabz-100 disabled:opacity-25 dark:text-cream-100/70 dark:hover:bg-white/10"
            aria-label="هفته بعد"
          >
            <ChevronLeft className="size-5" />
          </button>
        </div>

        <div className="min-w-0 flex-1 text-center">
          <div className="truncate text-[13px] font-extrabold text-sabz-900 sm:text-sm dark:text-cream-100">
            {isCurrentWeek ? "هفته جاری" : "هفته"} {faNum(weekNumber(anchor))} —{" "}
            {formatJalali(dateKey(week[0]), { style: "short", withYear: false })} تا{" "}
            {formatJalali(dateKey(week[6]), { style: "short" })}
          </div>
          <div className="tabular truncate text-[11px] font-medium text-sabz-800/45 dark:text-cream-100/35">
            {formatGregorian(dateKey(week[0]))} — {formatGregorian(dateKey(week[6]))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!isCurrentWeek && (
            <Button size="sm" variant="soft" onClick={() => onShift(0)}>
              این هفته
            </Button>
          )}
          <button
            onClick={() => setPickerOpen(true)}
            className="grid size-9 place-items-center rounded-xl bg-sabz-100 text-sabz-700 transition-colors hover:bg-sabz-200 dark:bg-sabz-900/70 dark:text-sabz-300"
            aria-label="انتخاب تاریخ"
            title="انتخاب مستقیم تاریخ"
          >
            <CalendarIcon className="size-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {week.map((d) => {
          const key = dateKey(d);
          const count = dayCount(days[key]);
          const pct = (count / 5) * 100;
          const isToday = key === today;
          const isSel = key === selected;
          const isPast = key < today;
          return (
            <button
              key={key}
              onClick={() => onSelect(key)}
              className={cn(
                "group relative flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 transition-all duration-300",
                isSel
                  ? "bg-sabz-600 shadow-soft dark:bg-sabz-600"
                  : "hover:bg-sabz-100/80 dark:hover:bg-white/6",
                isToday && !isSel && "bg-gold-300/25 dark:bg-gold-500/12"
              )}
              title={`${formatJalali(key, { style: "full" })} — ${faNum(count)} از ۵`}
            >
              <span
                className={cn(
                  "text-[10px] font-bold",
                  isSel
                    ? "text-cream-100/80"
                    : persianDow(d) === 6
                      ? "text-gold-600 dark:text-gold-400"
                      : "text-sabz-800/55 dark:text-cream-100/45"
                )}
              >
                <span className="sm:hidden">{WEEK_DAYS_SHORT[persianDow(d)]}</span>
                <span className="hidden sm:inline">{WEEK_DAYS[persianDow(d)]}</span>
              </span>
              <span
                className={cn(
                  "tabular grid size-8 place-items-center rounded-xl text-sm font-extrabold sm:size-9 sm:text-base",
                  isSel
                    ? "bg-white/95 text-sabz-800"
                    : count === 5
                      ? "bg-gold-300/50 text-sabz-900 dark:bg-gold-500/25 dark:text-gold-300"
                      : "text-sabz-900 dark:text-cream-100/90"
                )}
              >
                {faNum(jOf(key).jd)}
              </span>
              <span className="flex h-1.5 w-full items-center gap-[2px] px-1">
                {Array.from({ length: 5 }, (_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 flex-1 rounded-full transition-all duration-300",
                      i < count
                        ? isSel
                          ? "bg-cream-100/90"
                          : "bg-sabz-500 dark:bg-sabz-400"
                        : isSel
                          ? "bg-white/25"
                          : "bg-sabz-900/10 dark:bg-white/10"
                    )}
                  />
                ))}
              </span>
              <span
                className={cn(
                  "tabular text-[10px] font-bold",
                  isSel ? "text-cream-100/90" : "text-sabz-800/45 dark:text-cream-100/35"
                )}
              >
                {faNum(count)}/۵
              </span>
              {isToday && (
                <span
                  className={cn(
                    "absolute -top-1.5 right-1/2 translate-x-1/2 rounded-full px-1.5 py-[1px] text-[8px] font-black",
                    isSel ? "bg-cream-50 text-sabz-800" : "bg-gold-500 text-sabz-950"
                  )}
                >
                  امروز
                </span>
              )}
              {isPast && count === 0 && !isSel && (
                <span className="absolute top-1 left-1 size-1.5 rounded-full bg-rose-400/70" title="بدون ثبت" />
              )}
              <span className="sr-only">{pct}%</span>
            </button>
          );
        })}
      </div>

      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} title="انتخاب تاریخ">
        <p className="mb-3 text-[13px] leading-6 text-sabz-800/70 dark:text-cream-100/55">
          تاریخ دلخواه را از تقویم شمسی انتخاب کنید. روزهای آینده در حالت عادی فقط قابل برنامه‌ریزی هستند.
        </p>
        <MonthCalendar
          jy={pickMonth.jy}
          jm={pickMonth.jm}
          days={days}
          selected={selected}
          allowFuture
          onSelect={(k) => {
            onSelect(k);
            setPickerOpen(false);
          }}
          onShift={(delta) => {
            let m = pickMonth.jm - 1 + delta;
            let y = pickMonth.jy;
            while (m < 0) {
              m += 12;
              y--;
            }
            while (m > 11) {
              m -= 12;
              y++;
            }
            setPickMonth({ jy: y, jm: m + 1 });
          }}
        />
        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-sabz-50 p-3 text-[12px] leading-6 text-sabz-800/70 dark:bg-white/5 dark:text-cream-100/55">
          <SparkIcon className="size-4 shrink-0 text-gold-500" />
          روز انتخابی: {formatJalali(selected, { style: "full" })}
        </div>
      </Modal>
    </div>
  );
}
