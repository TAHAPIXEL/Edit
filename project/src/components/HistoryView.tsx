import { useEffect, useMemo, useState } from "react";
import { useStore } from "../lib/store";
import { PRAYER_LABEL, dayCount } from "../lib/types";
import {
  dayName,
  faNum,
  formatJalali,
  jOf,
  jMonthAdd,
  todayJ,
  todayKey,
} from "../lib/jalali";
import { monthKeys, monthStats } from "../lib/stats";
import { MonthCalendar } from "./MonthCalendar";
import { DayPanel } from "./DayPanel";
import { Card, SectionTitle, Chip, EmptyState } from "./ui";
import { CalendarIcon, HistoryIcon, NoteIcon, SparkIcon } from "./Icons";
import { cn } from "../utils/cn";

export function HistoryView({
  selected,
  setSelected,
}: {
  selected: string;
  setSelected: (k: string) => void;
}) {
  const { days, settings } = useStore();
  const j = jOf(selected);
  const [month, setMonth] = useState({ jy: j.jy, jm: j.jm });
  const [tab, setTab] = useState<"month" | "weeks">("month");

  const mStats = useMemo(() => monthStats(days, month.jy, month.jm), [days, month]);
  const keys = useMemo(() => monthKeys(month.jy, month.jm), [month]);
  const recorded = keys.filter((k) => dayCount(days[k]) > 0);
  const notes = keys.filter((k) => days[k]?.note);
  const today = todayKey();

  // همگام‌سازی ماه نمایشی با ماهِ روز انتخابی
  useEffect(() => {
    if (j.jy !== month.jy || j.jm !== month.jm) setMonth({ jy: j.jy, jm: j.jm });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [j.jy, j.jm]);

  const shiftMonth = (delta: number) => {
    setMonth((m) => {
      const n = jMonthAdd(m.jy, m.jm, delta);
      return n;
    });
  };

  // هفته‌های ماه انتخابی
  const weeks = useMemo(() => {
    const out: string[][] = [];
    let cur: string[] = [];
    for (const k of keys) {
      cur.push(k);
      if (dayName(k) === "جمعه") {
        out.push(cur);
        cur = [];
      }
    }
    if (cur.length) out.push(cur);
    return out;
  }, [keys]);

  const tj = todayJ();

  return (
    <div className="space-y-4 sm:space-y-5">
      <Card className="p-4 sm:p-5">
        <SectionTitle
          icon={<HistoryIcon className="size-5" />}
          title="تاریخچه و آرشیو"
          subtitle="تقویم ماهانه، هفته‌های گذشته و ویرایش روزهای قبل"
          action={
            <div className="flex rounded-xl bg-sabz-900/6 p-1 dark:bg-white/8">
              {(
                [
                  ["month", "ماهانه"],
                  ["weeks", "هفتگی"],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  onClick={() => setTab(v)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-[12px] font-bold transition-colors",
                    tab === v
                      ? "bg-white text-sabz-900 shadow-soft dark:bg-sabz-950"
                      : "text-sabz-800/60 dark:text-cream-100/50"
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
          }
        />

        <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { l: "نمازهای این ماه", v: faNum(mStats.count), h: `${faNum(mStats.days)} روز سپری‌شده` },
            { l: "درصد تکمیل ماه", v: `${faNum(mStats.rate)}٪`, h: "نسبت به روزهای گذشته" },
            { l: "روزهای با ثبت", v: faNum(recorded.length), h: `از ${faNum(keys.length)} روز` },
            { l: "روزهای کامل", v: faNum(recorded.filter((k) => dayCount(days[k]) === 5).length), h: "۵ از ۵" },
          ].map((s) => (
            <div
              key={s.l}
              className="rounded-2xl border border-sabz-900/8 bg-cream-50/70 p-3 dark:border-white/8 dark:bg-white/4"
            >
              <div className="text-[10px] font-bold text-sabz-800/55 dark:text-cream-100/45">{s.l}</div>
              <div className="tabular mt-1 text-lg font-black text-sabz-900 dark:text-cream-100">
                {s.v}
              </div>
              <div className="tabular text-[9px] text-sabz-800/40 dark:text-cream-100/30">{s.h}</div>
            </div>
          ))}
        </div>

        {tab === "month" ? (
          <MonthCalendar
            jy={month.jy}
            jm={month.jm}
            days={days}
            selected={selected}
            onSelect={setSelected}
            onShift={shiftMonth}
          />
        ) : (
          <div className="space-y-2.5">
            {weeks.map((w, i) => {
              const count = w.reduce((s, k) => s + dayCount(days[k]), 0);
              const elapsedDays = w.filter((k) => k <= today).length;
              const rate = elapsedDays ? Math.round((count / (elapsedDays * 5)) * 100) : 0;
              const wStart = new Date(w[0] + "T12:00:00");
              void wStart;
              return (
                <div
                  key={i}
                  className="rounded-2xl border border-sabz-900/8 bg-cream-50/60 p-3 dark:border-white/8 dark:bg-white/4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-extrabold text-sabz-900 dark:text-cream-100">
                        هفته {faNum(i + 1)}
                      </span>
                      <span className="tabular text-[10px] text-sabz-800/45 dark:text-cream-100/35">
                        {formatJalali(w[0], { style: "short", withYear: false })} —{" "}
                        {formatJalali(w[w.length - 1], { style: "short", withYear: false })}
                      </span>
                    </div>
                    <span className="tabular text-[12px] font-black text-sabz-800 dark:text-cream-100/90">
                      {faNum(count)} نماز · {faNum(rate)}٪
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-7 gap-1">
                    {w.map((k) => {
                      const c = dayCount(days[k]);
                      return (
                        <button
                          key={k}
                          onClick={() => setSelected(k)}
                          title={`${formatJalali(k, { style: "full" })} — ${faNum(c)} از ۵`}
                          className={cn(
                            "tabular flex h-9 items-center justify-center rounded-xl text-[12px] font-bold transition-all",
                            k === selected
                              ? "bg-sabz-600 text-cream-50"
                              : c === 5
                                ? "bg-gold-300/40 text-sabz-900 dark:bg-gold-500/20 dark:text-gold-300"
                                : c > 0
                                  ? "bg-sabz-100 text-sabz-800 dark:bg-sabz-900/60 dark:text-sabz-200"
                                  : "bg-sabz-900/5 text-sabz-800/45 dark:bg-white/5 dark:text-cream-100/35"
                          )}
                        >
                          {faNum(jOf(k).jd)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-5 lg:gap-5">
        <div className="lg:col-span-3">
          <DayPanel date={selected} />
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card className="p-4 sm:p-5">
            <SectionTitle
              icon={<CalendarIcon className="size-5" />}
              title="رویدادهای ماه انتخابی"
              subtitle="روزهای ثبت‌شده و یادداشت‌ها"
            />
            {recorded.length === 0 && notes.length === 0 ? (
              <EmptyState
                icon={<SparkIcon className="size-6" />}
                title="در این ماه نمازی ثبت نشده است"
                hint="یک روز را از تقویم انتخاب و نمازهایش را ثبت کنید."
              />
            ) : (
              <div className="max-h-72 space-y-1.5 overflow-y-auto pl-1">
                {recorded.map((k) => (
                  <button
                    key={k}
                    onClick={() => setSelected(k)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-right transition-colors",
                      k === selected ? "bg-sabz-600 text-cream-50" : "hover:bg-sabz-100/70 dark:hover:bg-white/6"
                    )}
                  >
                    <span className="w-16 shrink-0 text-[11px] font-bold">{dayName(k)}</span>
                    <span className="tabular w-14 shrink-0 text-[10px] opacity-70">
                      {formatJalali(k, { style: "short", withYear: false })}
                    </span>
                    <div className="flex flex-1 flex-wrap gap-1">
                      {(["fajr", "zuhr", "asr", "maghrib", "isha"] as const).map((p) => (
                        <span
                          key={p}
                          className={cn(
                            "rounded-md px-1.5 py-[1px] text-[9px] font-bold",
                            days[k]?.prayers[p]?.done
                              ? k === selected
                                ? "bg-white/25"
                                : "bg-sabz-600/90 text-cream-50"
                              : "bg-sabz-900/6 text-sabz-800/35 dark:bg-white/6 dark:text-cream-100/25"
                          )}
                        >
                          {PRAYER_LABEL[p]}
                        </span>
                      ))}
                    </div>
                    <span className="tabular text-[12px] font-black">{faNum(dayCount(days[k]))}</span>
                  </button>
                ))}
              </div>
            )}
          </Card>

          {notes.length > 0 && (
            <Card className="p-4 sm:p-5">
              <SectionTitle icon={<NoteIcon className="size-5" />} title="یادداشت‌های ماه" />
              <div className="space-y-2">
                {notes.map((k) => (
                  <div
                    key={k}
                    className="rounded-2xl bg-sabz-50 p-3 dark:bg-white/5"
                    onClick={() => setSelected(k)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-sabz-800 dark:text-cream-100/80">
                        {formatJalali(k, { style: "full" })}
                      </span>
                      {days[k]?.note && (
                        <Chip tone="muted">
                          {faNum(dayCount(days[k]))}/۵ نماز
                        </Chip>
                      )}
                    </div>
                    <p className="mt-1 text-[12px] leading-6 text-sabz-800/70 dark:text-cream-100/55">
                      {days[k]?.note}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      {settings.dateStyle !== "gregorian" && (
        <p className="tabular px-1 text-center text-[11px] font-medium text-sabz-800/40 dark:text-cream-100/30">
          امروز: {formatJalali(today, { style: "full" })} — تاریخ‌ها بر اساس تقویم شمسی و ساعت دستگاه
          {tj.jy}
        </p>
      )}
    </div>
  );
}
