import { useMemo, useRef } from "react";
import { cn } from "../utils/cn";
import { useStore } from "../lib/store";
import { PRAYERS, PRAYER_LABEL, dayCount } from "../lib/types";
import type { PrayerKey } from "../lib/types";
import {
  dateKey,
  dayName,
  faNum,
  formatGregorian,
  formatJalali,
  todayKey,
  todayNoon,
} from "../lib/jalali";
import {
  streaks,
  totalPrayers,
  weekStats,
} from "../lib/stats";
import { DayPanel } from "./DayPanel";
import { PrayerClock } from "./PrayerClock";
import { WeekStrip } from "./WeekStrip";
import { Button, Card, ProgressBar, Ring, SectionTitle } from "./ui";
import {
  ChartIcon,
  CheckIcon,
  HistoryIcon,
  MosqueIcon,
  SparkIcon,
} from "./Icons";
import { PrayerIcon } from "./Icons";

const MESSAGES = [
  "هر ثبت کوچک، ستونی از عادت بزرگ است.",
  "نماز، لنگرگاه آرامش روز تو است.",
  "امروز هم قدمی بردار؛ نیمه‌راه هم راه است.",
  "پیوستگی از تکرار می‌آید، نه از شدت.",
  "دفترت صادق است؛ به آن نگاه کن و ادامه بده.",
  "بهترین زمان برای ثبت، همین لحظه است.",
  "روز کامل، از یک نماز آغاز می‌شود.",
  "کم اما پیوسته، از زیاد و پراکنده بهتر است.",
  "امروز فرصتی تازه است؛ دیگری نرو.",
  "نماز عصر، سخت‌ترین و پربارترین است.",
  "گرچه کمی عقب افتاده‌ای، جبران ممکن است.",
  "تقویمت گواه تلاش توست.",
  "خواندن و ثبت کردن، هر دو عبادت‌اند.",
  "به خودت مهربان باش و ادامه بده.",
  "هفت روز پیوسته، یک هفته نورانی می‌سازد.",
  "اگر امروز ۵ از ۵ شد، فردا هم می‌شود.",
  "نماز مغرب، پل روز به شب توست.",
  "حتی یک ثبت، بهتر از هیچ است.",
  "روزی که ثبت می‌شود، فراموش نمی‌شود.",
  "عادت خوب، آرام آرام ریشه می‌دواند.",
  "پیگیری، نیمی از موفقیت است.",
  "صبحِ نمازخوانده، روزِ روشن‌تر.",
  "دفتر دیجیتال تو، همیشه همراهت.",
  "پیشرفت تو خطی است، نه نقطه‌ای.",
];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "شب آرامی داشته باشی";
  if (h < 12) return "صبح بخیر";
  if (h < 15) return "ظهر بخیر";
  if (h < 19) return "عصر بخیر";
  if (h < 24) return "شب بخیر";
  return "درود";
}

function useMessageBag() {
  const bag = useRef<number[]>([]);
  return () => {
    if (bag.current.length === 0) {
      bag.current = MESSAGES.map((_, i) => i).sort(() => Math.random() - 0.5);
    }
    return MESSAGES[bag.current.pop() ?? 0];
  };
}

export function Dashboard({
  selected,
  setSelected,
  weekAnchor,
  setWeekAnchor,
  onNavigate,
}: {
  selected: string;
  setSelected: (k: string) => void;
  weekAnchor: Date;
  setWeekAnchor: (d: Date) => void;
  onNavigate: (v: "day" | "history" | "stats") => void;
}) {
  const { days, settings, togglePrayer } = useStore();
  const nextMessage = useMessageBag();
  const message = useMemo(() => nextMessage(), [selected, days]); // eslint-disable-line react-hooks/exhaustive-deps

  const today = todayKey();
  const todayCount = dayCount(days[today]);
  const week = useMemo(() => weekStats(days, weekAnchor), [days, weekAnchor]);
  const streak = useMemo(() => streaks(days), [days]);
  const total = useMemo(() => totalPrayers(days), [days]);
  const isCurrentWeek = dateKey(weekAnchor) >= dateKey(todayNoon());

  const shiftWeek = (delta: number) => {
    if (delta === 0) return setWeekAnchor(todayNoon());
    const d = new Date(weekAnchor.getTime());
    d.setDate(d.getDate() + delta * 7);
    if (dateKey(d) > todayKey()) return;
    setWeekAnchor(d);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* هیرو */}
      <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-tl from-sabz-800 via-sabz-900 to-sabz-950 p-5 text-cream-100 shadow-lift sm:p-7">
        <div className="pointer-events-none absolute -left-16 -top-20 size-64 rounded-full bg-sabz-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 size-56 rounded-full bg-gold-500/12 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-gold-300">
              <MosqueIcon className="size-5" />
              <span className="text-[11px] font-bold tracking-wide">نمازنگار</span>
            </div>
            <h1 className="mt-2 text-xl font-extrabold leading-9 sm:text-3xl">
              {greeting()}
            </h1>
            <p className="mt-1 text-[13px] font-semibold text-cream-100/75 sm:text-sm">
              {formatJalali(today, { style: "full" })} · {dayName(today)}
            </p>
            <p className="tabular text-[11px] font-medium text-cream-100/45">
              {formatGregorian(today)} · ساعت محلی دستگاه
            </p>
            <div className="mt-4 flex items-start gap-2 rounded-2xl bg-white/8 px-3.5 py-2.5 text-[12px] leading-6 text-cream-100/85 backdrop-blur-sm sm:text-[13px]">
              <SparkIcon className="mt-0.5 size-4 shrink-0 text-gold-300" />
              <span>{message}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Ring value={(todayCount / 5) * 100} size={96} stroke={9} tone="stroke-gold-400">
              <div className="text-center leading-none">
                <div className="tabular text-2xl font-black text-cream-50">
                  {faNum(todayCount)}
                </div>
                <div className="tabular text-[10px] font-bold text-cream-100/50">از ۵ نماز</div>
              </div>
            </Ring>
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: "امروز", value: `${faNum(todayCount)}/۵`, hint: "نماز ثبت‌شده" },
            { label: "هفته جاری", value: `${faNum(week.count)} نماز`, hint: `از ${faNum(week.days * 5 || 5)} ممکن` },
            { label: "رکورد پیوسته", value: `${faNum(streak.current)} روز`, hint: `بهترین: ${faNum(streak.best)}` },
            { label: "کل دفتر", value: `${faNum(total)} نماز`, hint: "از ابتدا" },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl bg-white/8 px-3 py-2.5 backdrop-blur-sm transition-colors hover:bg-white/12"
            >
              <div className="text-[10px] font-bold text-cream-100/55">{s.label}</div>
              <div className="tabular mt-1 text-[15px] font-extrabold text-cream-50">{s.value}</div>
              <div className="tabular text-[9px] text-cream-100/40">{s.hint}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ساعت نماز شیراز + ثبت سریع امروز */}
      {settings.showPrayerClock ? (
        <PrayerClock onSelectDay={() => onNavigate("day")} />
      ) : (
        <Card className="p-4 sm:p-5">
          <SectionTitle
            icon={<CheckIcon className="size-5" />}
            title="ثبت سریع نمازهای امروز"
            subtitle={
              todayCount === 5
                ? "امروز را کامل کرده‌ای؛ ما‌شاءالله!"
                : "روی هر نماز بزن تا ثبت شود؛ ثبت هر نماز مستقل است."
            }
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {PRAYERS.map((p) => {
              const done = Boolean(days[today]?.prayers[p.key]?.done);
              const Icon = PrayerIcon[p.key];
              return (
                <button
                  key={p.key}
                  onClick={() => togglePrayer(today, p.key as PrayerKey)}
                  className={cn(
                    "group flex flex-col items-center gap-2 rounded-2xl border p-3 transition-all duration-300 active:scale-95",
                    done
                      ? "border-sabz-500/40 bg-gradient-to-b from-sabz-100 to-sabz-50/50 dark:border-sabz-500/25 dark:from-sabz-900/70 dark:to-transparent"
                      : "border-sabz-900/10 bg-cream-50/70 hover:border-sabz-400/50 dark:border-white/8 dark:bg-white/4"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 place-items-center rounded-2xl",
                      done
                        ? "bg-sabz-600 text-cream-50"
                        : "bg-sabz-100 text-sabz-700 dark:bg-white/8 dark:text-sabz-200"
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="text-[12px] font-extrabold text-sabz-900 dark:text-cream-100">
                    {PRAYER_LABEL[p.key]}
                  </span>
                  <span
                    className={cn(
                      "tabular rounded-full px-2 py-[2px] text-[10px] font-bold",
                      done
                        ? "bg-sabz-600 text-cream-50"
                        : "bg-sabz-900/8 text-sabz-800/50 dark:bg-white/8 dark:text-cream-100/45"
                    )}
                  >
                    {done ? "ثبت شد" : "ثبت کن"}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* نوار هفته */}
      <WeekStrip
        anchor={weekAnchor}
        days={days}
        selected={selected}
        onSelect={setSelected}
        onShift={shiftWeek}
      />

      <div className="grid gap-4 lg:grid-cols-5 lg:gap-5">
        {/* جزئیات روز انتخابی */}
        <div className="lg:col-span-3">
          <DayPanel date={selected} />
        </div>

        {/* خلاصه هفته */}
        <Card className="p-4 sm:p-5 lg:col-span-2">
          <SectionTitle
            icon={<ChartIcon className="size-5" />}
            title={isCurrentWeek ? "داشبورد هفته جاری" : "خلاصه هفته انتخابی"}
            subtitle="وضعیت هر روز، نمازهای خوانده‌شده و درصد تکمیل"
            action={
              <Button size="sm" variant="soft" onClick={() => onNavigate("history")}>
                <HistoryIcon className="size-4" />
                تاریخچه
              </Button>
            }
          />

          <div className="mb-4 rounded-2xl bg-sabz-50 p-3.5 dark:bg-white/5">
            <div className="flex items-baseline justify-between">
              <span className="text-[12px] font-bold text-sabz-800 dark:text-cream-100/80">
                درصد تکمیل هفته
              </span>
              <span className="tabular text-xl font-black text-sabz-800 dark:text-cream-100">
                {faNum(week.rate)}٪
              </span>
            </div>
            <ProgressBar value={week.rate} className="mt-2" tone={week.rate >= 80 ? "green" : "gold"} />
            <div className="tabular mt-2 text-[11px] font-medium text-sabz-800/55 dark:text-cream-100/45">
              {faNum(week.count)} نماز از {faNum(week.days * 5)} نمازِ قابل ثبت در {faNum(week.days)} روز
            </div>
          </div>

          <div className="space-y-2">
            {week.rows.map((r) => {
              const rec = days[r.key];
              const pct = (r.count / 5) * 100;
              const isToday = r.key === today;
              return (
                <button
                  key={r.key}
                  onClick={() => setSelected(r.key)}
                  className={cn(
                    "w-full rounded-2xl border p-3 text-right transition-all duration-200 hover:-translate-y-0.5",
                    selected === r.key
                      ? "border-sabz-500/40 bg-sabz-50 dark:border-sabz-500/25 dark:bg-white/8"
                      : "border-sabz-900/8 bg-cream-50/60 dark:border-white/8 dark:bg-white/4"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-extrabold text-sabz-900 dark:text-cream-100">
                        {dayName(r.key)}
                      </span>
                      {isToday && (
                        <span className="rounded-full bg-gold-400/30 px-1.5 py-[1px] text-[9px] font-black text-sabz-900 dark:bg-gold-500/25 dark:text-gold-300">
                          امروز
                        </span>
                      )}
                      <span className="tabular text-[11px] font-medium text-sabz-800/45 dark:text-cream-100/35">
                        {faNum(formatJalali(r.key, { style: "short", withYear: false }))}
                      </span>
                    </div>
                    <span className="tabular text-[12px] font-black text-sabz-800 dark:text-cream-100/90">
                      {faNum(r.count)} از ۵
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    className="mt-2"
                    tone={r.count === 5 ? "gold" : r.count === 0 ? "muted" : "green"}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {PRAYERS.map((p) => {
                      const done = Boolean(rec?.prayers[p.key]?.done);
                      return (
                        <span
                          key={p.key}
                          className={cn(
                            "rounded-md px-1.5 py-[2px] text-[10px] font-bold",
                            done
                              ? "bg-sabz-600/90 text-cream-50"
                              : "bg-sabz-900/6 text-sabz-800/40 dark:bg-white/6 dark:text-cream-100/30"
                          )}
                        >
                          {PRAYER_LABEL[p.key]}
                        </span>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
