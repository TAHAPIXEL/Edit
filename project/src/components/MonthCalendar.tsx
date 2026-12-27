import { useMemo } from "react";
import { cn } from "../utils/cn";
import {
  J_MONTHS,
  WEEK_DAYS_SHORT,
  faNum,
  jMonthGrid,
  jMonthAdd,
  todayKey,
  todayJ,
  dateKey,
} from "../lib/jalali";
import { dayCount } from "../lib/types";
import type { DayRecord } from "../lib/types";
import { ChevronRight, ChevronLeft } from "./Icons";
import { Button } from "./ui";

export function MonthCalendar({
  jy,
  jm,
  days,
  selected,
  onSelect,
  onShift,
  compact = false,
  allowFuture = false,
}: {
  jy: number;
  jm: number;
  days: Record<string, DayRecord>;
  selected?: string;
  onSelect: (key: string) => void;
  onShift: (delta: number) => void;
  compact?: boolean;
  allowFuture?: boolean;
}) {
  const cells = useMemo(() => jMonthGrid(jy, jm), [jy, jm]);
  const today = todayKey();
  const tj = todayJ();

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          onClick={() => onShift(1)}
          className="grid size-9 place-items-center rounded-xl text-sabz-800/70 transition-colors hover:bg-sabz-100 dark:text-cream-100/70 dark:hover:bg-white/10"
          aria-label="ماه بعد"
        >
          <ChevronLeft className="size-5" />
        </button>
        <div className="text-center">
          <div className="text-base font-extrabold text-sabz-900 dark:text-cream-100">
            {J_MONTHS[jm - 1]} {faNum(jy)}
          </div>
          {!compact && (
            <div className="tabular mt-0.5 text-[11px] font-medium text-sabz-800/50 dark:text-cream-100/40">
              {faNum(
                cells.filter((c) => c.inMonth).reduce((s, c) => s + dayCount(days[c.key]), 0)
              )}{" "}
              نماز در این ماه
            </div>
          )}
        </div>
        <button
          onClick={() => onShift(-1)}
          className="grid size-9 place-items-center rounded-xl text-sabz-800/70 transition-colors hover:bg-sabz-100 dark:text-cream-100/70 dark:hover:bg-white/10"
          aria-label="ماه قبل"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div className="mb-1.5 grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEK_DAYS_SHORT.map((d, i) => (
          <div
            key={d}
            className={cn(
              "py-1 text-center text-[11px] font-bold",
              i === 6 ? "text-gold-600 dark:text-gold-400" : "text-sabz-800/45 dark:text-cream-100/35"
            )}
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((c) => {
          const count = dayCount(days[c.key]);
          const isToday = c.key === today;
          const isSelected = c.key === selected;
          const isFuture = c.key > today;
          const isFriday = c.dow === 6;
          const disabled = isFuture && !allowFuture;
          return (
            <button
              key={c.key}
              disabled={disabled}
              onClick={() => onSelect(c.key)}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-xl transition-all duration-200",
                compact ? "h-10" : "h-14 sm:h-16",
                c.inMonth ? "" : "opacity-25",
                !disabled && "hover:scale-[1.05] hover:bg-sabz-100 dark:hover:bg-white/8",
                disabled && "cursor-not-allowed opacity-30",
                count === 5
                  ? "bg-gold-300/35 dark:bg-gold-500/15"
                  : count > 0
                    ? "bg-sabz-100 dark:bg-sabz-900/60"
                    : "bg-sabz-900/4 dark:bg-white/4",
                isToday && "ring-2 ring-gold-400",
                isSelected &&
                  "!bg-sabz-600 ring-2 ring-sabz-700 dark:!bg-sabz-600 dark:ring-sabz-400"
              )}
              title={`${c.key} · ${faNum(count)} از ۵`}
            >
              <span
                className={cn(
                  "tabular text-[13px] font-bold",
                  isSelected
                    ? "text-cream-50"
                    : isFriday
                      ? "text-gold-600 dark:text-gold-400"
                      : "text-sabz-900 dark:text-cream-100/85"
                )}
              >
                {faNum(c.j.jd)}
              </span>
              {!compact && (
                <span className="mt-1 flex items-center gap-[3px]">
                  {Array.from({ length: 5 }, (_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "size-[5px] rounded-full transition-colors",
                        i < count
                          ? isSelected
                            ? "bg-cream-100"
                            : "bg-sabz-600 dark:bg-sabz-300"
                          : "bg-sabz-900/12 dark:bg-white/12"
                      )}
                    />
                  ))}
                </span>
              )}
              {isToday && !isSelected && (
                <span className="absolute top-1 right-1 size-1.5 rounded-full bg-gold-500" />
              )}
            </button>
          );
        })}
      </div>

      {tj.jy === jy && tj.jm === jm && (
        <div className="mt-3 flex justify-center">
          <Button
            size="sm"
            variant="soft"
            onClick={() => onSelect(dateKey(new Date(new Date().setHours(12, 0, 0, 0))))}
          >
            رفتن به امروز
          </Button>
        </div>
      )}
    </div>
  );
}

export function monthShift(jy: number, jm: number, delta: number) {
  return jMonthAdd(jy, jm, delta);
}
