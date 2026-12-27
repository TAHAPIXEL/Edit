import { useMemo } from "react";
import { cn } from "../utils/cn";
import { useStore } from "../lib/store";
import { PRAYER_LABEL, dayCount } from "../lib/types";
import {
  addDays,
  dateKey,
  dayName,
  faNum,
  formatJalali,
  todayNoon,
} from "../lib/jalali";
import { weekStats } from "../lib/stats";
import { DayPanel } from "./DayPanel";
import { WeekStrip } from "./WeekStrip";
import { Card, SectionTitle, ProgressBar, Button } from "./ui";
import { ListIcon, PencilIcon } from "./Icons";

export function DayView({
  selected,
  setSelected,
  weekAnchor,
  setWeekAnchor,
}: {
  selected: string;
  setSelected: (k: string) => void;
  weekAnchor: Date;
  setWeekAnchor: (d: Date) => void;
}) {
  const { days, settings } = useStore();
  const week = useMemo(() => weekStats(days, weekAnchor), [days, weekAnchor]);

  const shiftWeek = (delta: number) => {
    if (delta === 0) return setWeekAnchor(todayNoon());
    const d = new Date(weekAnchor.getTime());
    d.setDate(d.getDate() + delta * 7);
    if (dateKey(d) > dateKey(todayNoon())) return;
    setWeekAnchor(d);
  };

  const goPrevDay = () => {
    const d = addDays(new Date(selected + "T12:00:00"), -1);
    const k = dateKey(d);
    setSelected(k);
    setWeekAnchor(d);
  };
  const goNextDay = () => {
    const d = addDays(new Date(selected + "T12:00:00"), 1);
    if (dateKey(d) > dateKey(todayNoon())) return;
    setSelected(dateKey(d));
    setWeekAnchor(d);
  };

  // روزهای اخیر حول تاریخ انتخابی
  const recent = useMemo(() => {
    const base = new Date(selected + "T12:00:00");
    return Array.from({ length: 7 }, (_, i) => dateKey(addDays(base, i - 6)));
  }, [selected]);

  return (
    <div className="space-y-4 sm:space-y-5">
      <WeekStrip
        anchor={weekAnchor}
        days={days}
        selected={selected}
        onSelect={setSelected}
        onShift={shiftWeek}
      />

      <div className="grid gap-4 lg:grid-cols-5 lg:gap-5">
        <div className="space-y-4 lg:col-span-3">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-sabz-900/8 bg-white/70 p-2 dark:border-white/8 dark:bg-sabz-950/50">
            <Button variant="ghost" size="sm" onClick={goPrevDay}>
              روز قبل
            </Button>
            <div className="min-w-0 text-center">
              <div className="truncate text-[13px] font-extrabold text-sabz-900 dark:text-cream-100">
                {dayName(selected)} · {formatJalali(selected, { style: "full" })}
              </div>
              {settings.dateStyle !== "jalali" && (
                <div className="tabular text-[10px] text-sabz-800/45 dark:text-cream-100/35">
                  {selected}
                </div>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={goNextDay} disabled={selected >= dateKey(todayNoon())}>
              روز بعد
            </Button>
          </div>

          <DayPanel date={selected} />
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card className="p-4 sm:p-5">
            <SectionTitle
              icon={<PencilIcon className="size-5" />}
              title="خلاصه عملکرد روزانه"
              subtitle="تحلیل کوتاه وضعیت روزهای اخیر"
            />
            <div className="space-y-1.5">
              {recent.map((k) => {
                const c = dayCount(days[k]);
                return (
                  <button
                    key={k}
                    onClick={() => setSelected(k)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-right transition-colors",
                      k === selected
                        ? "bg-sabz-600 text-cream-50"
                        : "hover:bg-sabz-100/70 dark:hover:bg-white/6"
                    )}
                  >
                    <span className="tabular w-14 shrink-0 text-[11px] font-bold">
                      {dayName(k)}
                    </span>
                    <span className="tabular w-12 shrink-0 text-[11px] opacity-70">
                      {formatJalali(k, { style: "short", withYear: false })}
                    </span>
                    <div className="flex-1">
                      <ProgressBar
                        value={(c / 5) * 100}
                        tone={c === 5 ? "gold" : c === 0 ? "muted" : "green"}
                      />
                    </div>
                    <span className="tabular w-8 shrink-0 text-center text-[12px] font-black">
                      {faNum(c)}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <SectionTitle
              icon={<ListIcon className="size-5" />}
              title="وضعیت نمازها در این هفته"
              subtitle={`جمع هفته: ${faNum(week.count)} نماز`}
            />
            <div className="space-y-2">
              {(["fajr", "zuhr", "asr", "maghrib", "isha"] as const).map((p) => {
                const c = week.rows.filter((r) => days[r.key]?.prayers[p]?.done).length;
                return (
                  <div key={p} className="flex items-center gap-3">
                    <span className="w-12 shrink-0 text-[12px] font-bold text-sabz-900 dark:text-cream-100">
                      {PRAYER_LABEL[p]}
                    </span>
                    <div className="flex-1">
                      <ProgressBar
                        value={(c / Math.max(week.days, 1)) * 100}
                        tone={c === week.days ? "green" : "gold"}
                      />
                    </div>
                    <span className="tabular w-10 shrink-0 text-center text-[11px] font-bold text-sabz-800/70 dark:text-cream-100/55">
                      {faNum(c)}/{faNum(Math.max(week.days, 1))}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
