import { useMemo, useState } from "react";
import { useStore } from "../lib/store";
import { PRAYERS, PRAYER_LABEL, dayCount } from "../lib/types";
import {
  J_MONTHS_SHORT,
  dateKey,
  dayName,
  faNum,
  formatJalali,
  jOf,
  keyAdd,
  keyToDate,
  toGregorian,
  todayKey,
  addDays,
} from "../lib/jalali";
import {
  activeDays,
  bestDays,
  dailySeries,
  monthlySeries,
  monthStats,
  prayerBreakdown,
  streaks,
  totalPrayers,
  weeklySeries,
  weekStats,
} from "../lib/stats";
import { Card, SectionTitle, Stat, Button, ProgressBar, EmptyState, Chip } from "./ui";
import { DailyBars, PrayerBreakdownChart, TrendChart, HeatYear } from "./Charts";
import {
  ChartIcon,
  FlameIcon,
  SparkIcon,
  DownloadIcon,
  CheckIcon,
  ClockIcon,
  HistoryIcon,
} from "./Icons";
import { cn } from "../utils/cn";
import { downloadText } from "../lib/db";

export function StatsView() {
  const { days, exportBackup, toast } = useStore();
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const [trend, setTrend] = useState<"week" | "month">("week");

  const total = useMemo(() => totalPrayers(days), [days]);
  const active = useMemo(() => activeDays(days), [days]);
  const streak = useMemo(() => streaks(days), [days]);
  const { stats: pStats, spanDays } = useMemo(() => prayerBreakdown(days), [days]);
  const daily = useMemo(() => dailySeries(days, range), [days, range]);
  const weeks = useMemo(() => weeklySeries(days, 12), [days]);
  const months = useMemo(() => monthlySeries(days, 12), [days]);
  const best = useMemo(() => bestDays(days, 6), [days]);
  const wk = useMemo(() => weekStats(days, new Date(new Date().setHours(12, 0, 0, 0))), [days]);
  const tj = jOf(todayKey());
  const mo = useMemo(() => monthStats(days, tj.jy, tj.jm), [days, tj.jy, tj.jm]);

  // نقشه‌ی حرارتی سال شمسی
  const yearHeat = useMemo(() => {
    const first = toGregorian(tj.jy, 1, 1);
    const start = new Date(first.gy, first.gm - 1, first.gd, 12);
    const cells: { key: string; count: number }[] = [];
    for (let i = 0; i < 366; i++) {
      const d = addDays(start, i);
      const jd = jOf(dateKey(d));
      if (jd.jy !== tj.jy) break;
      cells.push({ key: dateKey(d), count: dayCount(days[dateKey(d)]) });
    }
    // گروه‌بندی بر اساس هفته (شنبه)
    const weeksOut: { key: string; count: number }[][] = [];
    let cur: { key: string; count: number }[] = [];
    for (const c of cells) {
      const dow = (keyToDate(c.key).getDay() + 1) % 7;
      if (dow === 0 && cur.length) {
        weeksOut.push(cur);
        cur = [];
      }
      cur.push(c);
    }
    if (cur.length) weeksOut.push(cur);
    return weeksOut;
  }, [days, tj.jy]);

  const exportCsv = () => {
    const header = ["تاریخ", "روز", "صبح", "ظهر", "عصر", "مغرب", "عشا", "تعداد", "یادداشت"];
    const rows = Object.keys(days)
      .sort()
      .map((k) => {
        const r = days[k];
        return [
          k,
          dayName(k),
          ...PRAYERS.map((p) => (r.prayers[p.key]?.done ? "۱" : "۰")),
          String(dayCount(r)),
          (r.note ?? "").replace(/[\n,]/g, " "),
        ];
      });
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    downloadText(`namaznegar-report-${todayKey()}.csv`, csv);
    toast("گزارش CSV ساخته و دانلود شد.", "success");
  };

  const bestWeek = useMemo(() => {
    const past = weeks.filter((w) => w.elapsed > 0);
    if (!past.length) return null;
    return past.reduce((a, b) => (b.count > a.count ? b : a));
  }, [weeks]);

  if (total === 0) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={<ChartIcon className="size-6" />}
          title="هنوز داده‌ای برای آمار وجود ندارد"
          hint="با ثبت چند نماز، نمودارها و گزارش‌های دقیق همین‌جا ساخته می‌شوند."
        />
      </Card>
    );
  }

  const trendData =
    trend === "week"
      ? weeks.map((w) => w.rate)
      : months.map((m) => m.rate);
  const trendLabels =
    trend === "week"
      ? weeks.map((w, i) => {
          const j = jOf(w.start);
          return i === weeks.length - 1 ? "این هفته" : `${faNum(j.jd)} ${J_MONTHS_SHORT[j.jm - 1]}`;
        })
      : months.map((m, i) =>
          i === months.length - 1 ? "این ماه" : J_MONTHS_SHORT[m.jm - 1]
        );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* کارت‌های آماری */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="کل نمازهای ثبت‌شده" value={total} unit="نماز" icon={<CheckIcon className="size-4" />} tone="dark" />
        <Stat label="هفته جاری" value={wk.count} unit={`نماز · ${faNum(wk.rate)}٪`} icon={<ClockIcon className="size-4" />} />
        <Stat label="ماه جاری" value={mo.count} unit={`نماز · ${faNum(mo.rate)}٪`} icon={<ChartIcon className="size-4" />} />
        <Stat label="روزهای ثبت‌شده" value={active} unit="روز" icon={<HistoryIcon className="size-4" />} />
        <Stat
          label="روزهای کامل (۵/۵)"
          value={bestDays(days, 999).length}
          unit="روز"
          icon={<SparkIcon className="size-4" />}
          tone="gold"
        />
        <Stat label="رکورد پیوسته" value={streak.current} unit={`روز · بهترین ${faNum(streak.best)}`} icon={<FlameIcon className="size-4" />} />
      </div>

      {/* نمودار روزانه */}
      <Card className="p-4 sm:p-5">
        <SectionTitle
          icon={<ChartIcon className="size-5" />}
          title="نمودار عملکرد روزانه"
          subtitle="تعداد نمازهای ثبت‌شده در هر روز"
          action={
            <div className="flex rounded-xl bg-sabz-900/6 p-1 dark:bg-white/8">
              {([7, 14, 30] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={cn(
                    "tabular rounded-lg px-2.5 py-1 text-[12px] font-bold transition-colors",
                    range === r
                      ? "bg-white text-sabz-900 shadow-soft dark:bg-sabz-950"
                      : "text-sabz-800/60 dark:text-cream-100/50"
                  )}
                >
                  {faNum(r)} روز
                </button>
              ))}
            </div>
          }
        />
        <DailyBars data={daily} />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sabz-50 px-3.5 py-2.5 dark:bg-white/5">
          <span className="text-[12px] font-semibold text-sabz-800 dark:text-cream-100/75">
            میانگین این بازه:{" "}
            <span className="tabular font-black">
              {faNum(
                (
                  daily.reduce((s, d) => s + d.count, 0) / Math.max(daily.filter((d) => d.key <= todayKey()).length, 1)
                ).toFixed(1)
              )}{" "}
              نماز در روز
            </span>
          </span>
          <span className="tabular text-[11px] font-medium text-sabz-800/50 dark:text-cream-100/40">
            ★ = روز کامل
          </span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        {/* نمودار روند */}
        <Card className="p-4 sm:p-5">
          <SectionTitle
            icon={<ChartIcon className="size-5" />}
            title="روند هفتگی و ماهانه"
            subtitle="درصد تکمیل نمازها در بازه‌های گذشته"
            action={
              <div className="flex rounded-xl bg-sabz-900/6 p-1 dark:bg-white/8">
                {(
                  [
                    ["week", "هفتگی"],
                    ["month", "ماهانه"],
                  ] as const
                ).map(([v, l]) => (
                  <button
                    key={v}
                    onClick={() => setTrend(v)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[12px] font-bold transition-colors",
                      trend === v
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
          <TrendChart data={trendData} labels={trendLabels} />
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              {
                l: trend === "week" ? "هفته جاری" : "ماه جاری",
                v: `${faNum((trend === "week" ? weeks : months).slice(-1)[0].rate)}٪`,
              },
              {
                l: "بازه قبل",
                v: `${faNum((trend === "week" ? weeks : months).slice(-2, -1)[0]?.rate ?? 0)}٪`,
              },
              {
                l: trend === "week" ? "بهترین هفته" : "بهترین ماه",
                v: `${faNum(Math.max(...(trend === "week" ? weeks : months).map((x) => x.rate)))}٪`,
              },
            ].map((s) => (
              <div key={s.l} className="rounded-2xl bg-sabz-50 p-2.5 dark:bg-white/5">
                <div className="text-[10px] font-bold text-sabz-800/55 dark:text-cream-100/45">
                  {s.l}
                </div>
                <div className="tabular mt-0.5 text-base font-black text-sabz-900 dark:text-cream-100">
                  {s.v}
                </div>
              </div>
            ))}
          </div>
          {bestWeek && trend === "week" && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-gold-300/25 px-3 py-2 text-[11px] font-semibold text-sabz-900 dark:bg-gold-500/12 dark:text-gold-300">
              <SparkIcon className="size-4 shrink-0" />
              بهترین هفته: {faNum(bestWeek.count)} نماز ({faNum(bestWeek.rate)}٪) —{" "}
              {formatJalali(bestWeek.start, { style: "short" })}
            </div>
          )}
        </Card>

        {/* تفکیک نمازها */}
        <Card className="p-4 sm:p-5">
          <SectionTitle
            icon={<CheckIcon className="size-5" />}
            title="تفکیک آمار پنج نماز"
            subtitle={`از ${faNum(spanDays)} روز سپری‌شده از نخستین ثبت`}
          />
          <PrayerBreakdownChart stats={pStats} spanDays={spanDays} />
          <div className="mt-4 space-y-2">
            {pStats.map((s) => {
              const weakest = pStats.every((x) => x.done >= s.done);
              return (
                <div key={s.key} className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-sabz-800/70 dark:text-cream-100/55">
                    {PRAYER_LABEL[s.key]}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {weakest && <Chip tone="gold">نیازمند توجه</Chip>}
                    <Chip tone={s.rate >= 80 ? "green" : "muted"}>{faNum(s.rate)}٪</Chip>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-5 lg:gap-5">
        {/* نقشه حرارتی */}
        <Card className="p-4 sm:p-5 lg:col-span-3">
          <SectionTitle
            icon={<FlameIcon className="size-5" />}
            title={`نقشه‌ی فعالیت سال ${faNum(tj.jy)}`}
            subtitle="هر خانه یک روز است؛ رنگ نشانگر تعداد نماز ثبت‌شده"
          />
          <HeatYear weeks={yearHeat} />
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-sabz-800/55 dark:text-cream-100/45">
            <span>۰</span>
            {["bg-sabz-900/8", "bg-sabz-200", "bg-sabz-300", "bg-sabz-400", "bg-sabz-600", "bg-gold-500"].map(
              (c) => (
                <span key={c} className={cn("size-3 rounded-[3px]", c)} />
              )
            )}
            <span>۵</span>
          </div>
        </Card>

        {/* بیشترین روزها */}
        <Card className="p-4 sm:p-5 lg:col-span-2">
          <SectionTitle
            icon={<SparkIcon className="size-5" />}
            title="بیشترین روزهای تکمیل‌شده"
            subtitle="روزهایی که هر پنج نماز در آن‌ها ثبت شده است"
          />
          {best.length === 0 ? (
            <EmptyState title="هنوز روز کاملی ثبت نشده" hint="با ۵ از ۵ نماز، روز کامل بساز." />
          ) : (
            <div className="space-y-1.5">
              {best.map((b) => (
                <div
                  key={b.key}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-gold-300/25 px-3 py-2 dark:bg-gold-500/12"
                >
                  <span className="text-[12px] font-bold text-sabz-900 dark:text-gold-300">
                    {formatJalali(b.key, { style: "full", withYear: false })}
                  </span>
                  <span className="tabular text-[11px] font-black text-sabz-800/70 dark:text-cream-100/55">
                    {dayName(b.key)}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4">
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-[12px] font-bold text-sabz-800 dark:text-cream-100/80">
                درصد تکمیل ماه جاری
              </span>
              <span className="tabular text-sm font-black text-sabz-900 dark:text-cream-100">
                {faNum(mo.rate)}٪
              </span>
            </div>
            <ProgressBar value={mo.rate} tone={mo.rate >= 80 ? "green" : "gold"} />
          </div>
        </Card>
      </div>

      {/* خروجی */}
      <Card className="no-print p-4 sm:p-5">
        <SectionTitle
          icon={<DownloadIcon className="size-5" />}
          title="خروجی گزارش‌ها"
          subtitle="داده‌های شما همیشه روی همین دستگاه می‌ماند"
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={exportCsv}>
            <DownloadIcon className="size-4" />
            گزارش CSV
          </Button>
          <Button variant="soft" onClick={exportBackup}>
            <DownloadIcon className="size-4" />
            پشتیبان کامل (JSON)
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              window.print();
              toast("صفحه‌ی چاپ آماده شد.", "info");
            }}
          >
            چاپ / PDF
          </Button>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] leading-6 text-sabz-800/50 dark:text-cream-100/40">
          <span className="tabular">
            امروز: {todayKey()} · هفته: {faNum(wk.count)} نماز · ماه: {faNum(mo.count)} نماز
          </span>
          <span className="hidden sm:inline">· آخرین روز ثبت‌شده: {keyAdd(Object.keys(days).sort().slice(-1)[0] ?? todayKey(), 0)}</span>
        </div>
      </Card>
    </div>
  );
}
