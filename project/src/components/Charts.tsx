import { cn } from "../utils/cn";
import { faNum, jOf, WEEK_DAYS_SHORT, persianDow, keyToDate, J_MONTHS_SHORT } from "../lib/jalali";
import { PRAYER_LABEL, PRAYERS } from "../lib/types";
import { PrayerIcon } from "./Icons";
import type { PrayerKey } from "../lib/types";

const toneForCount = (count: number) => {
  if (count === 0) return "bg-sabz-900/10 dark:bg-white/10";
  if (count <= 2) return "bg-gradient-to-t from-sabz-600 to-sabz-400";
  if (count <= 4) return "bg-gradient-to-t from-sabz-700 to-sabz-500";
  return "bg-gradient-to-t from-gold-500 to-gold-300";
};

/** نمودار میله‌ای روزانه (۰ تا ۵ نماز) */
export function DailyBars({
  data,
  height = 108,
  highlightToday = true,
}: {
  data: { key: string; count: number }[];
  height?: number;
  highlightToday?: boolean;
}) {
  const todayKey = new Date();
  const tk = `${todayKey.getFullYear()}-${String(todayKey.getMonth() + 1).padStart(2, "0")}-${String(todayKey.getDate()).padStart(2, "0")}`;
  return (
    <div className="flex items-end gap-1.5 sm:gap-2">
      {data.map((d) => {
        const isToday = d.key === tk;
        const j = jOf(d.key);
        const dow = persianDow(keyToDate(d.key));
        return (
          <div key={d.key} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span
              className={cn(
                "tabular text-[10px] font-bold transition-colors",
                d.count === 0
                  ? "text-sabz-800/25 dark:text-cream-100/20"
                  : "text-sabz-700 dark:text-sabz-200"
              )}
            >
              {faNum(d.count)}
            </span>
            <div
              className="relative w-full overflow-hidden rounded-xl bg-sabz-900/5 dark:bg-white/5"
              style={{ height }}
            >
              <div
                className={cn(
                  "absolute inset-x-0 bottom-0 rounded-xl transition-[height] duration-700 ease-out",
                  toneForCount(d.count),
                  isToday && highlightToday && "ring-2 ring-gold-400/70"
                )}
                style={{ height: `${(d.count / 5) * 100}%` }}
              />
              {d.count === 5 && (
                <span className="absolute inset-x-0 bottom-1 text-center text-[9px] font-black text-sabz-900/70">
                  ★
                </span>
              )}
            </div>
            <span
              className={cn(
                "tabular text-[10px] font-semibold",
                isToday
                  ? "rounded-md bg-gold-300/50 px-1.5 text-sabz-900 dark:bg-gold-500/25 dark:text-gold-300"
                  : "text-sabz-800/45 dark:text-cream-100/35"
              )}
              title={`${j.jd} ${J_MONTHS_SHORT[j.jm - 1]}`}
            >
              {WEEK_DAYS_SHORT[dow]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** نمودار روند (سطحی) — درصد تکمیل */
export function TrendChart({
  data,
  height = 150,
  labels,
}: {
  data: number[];
  height?: number;
  labels: string[];
}) {
  const W = 600;
  const H = 200;
  const pad = { t: 14, b: 8, l: 4, r: 4 };
  const max = 100;
  const n = Math.max(data.length, 2);
  const stepX = (W - pad.l - pad.r) / (n - 1);
  const scaleY = (v: number) => H - pad.b - (Math.max(v, 0) / max) * (H - pad.t - pad.b);
  const pts = data.map((v, i) => [pad.l + i * stepX, scaleY(v)] as const);

  const path = pts
    .map((p, i) => {
      if (i === 0) return `M${p[0]},${p[1]}`;
      const prev = pts[i - 1];
      const cx = (prev[0] + p[0]) / 2;
      return `C${cx},${prev[1]} ${cx},${p[1]} ${p[0]},${p[1]}`;
    })
    .join(" ");
  const area = `${path} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height }}
        role="img"
      >
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3a8b67" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#3a8b67" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 25, 50, 75, 100].map((g) => (
          <line
            key={g}
            x1={0}
            x2={W}
            y1={scaleY(g)}
            y2={scaleY(g)}
            className="stroke-sabz-900/8"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <path d={area} fill="url(#trendFill)" />
        <path
          d={path}
          fill="none"
          stroke="#3a8b67"
          strokeWidth={2.4}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {pts.map((p, i) => (
          <circle
            key={i}
            cx={p[0]}
            cy={p[1]}
            r={4}
            fill="#fdfbf6"
            stroke="#2a7052"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <div className="mt-1 flex gap-1">
        {labels.map((l, i) => (
          <span
            key={i}
            className="tabular min-w-0 flex-1 truncate text-center text-[10px] font-medium text-sabz-800/45 dark:text-cream-100/35"
          >
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

/** تفکیک آماری پنج نماز */
export function PrayerBreakdownChart({
  stats,
  spanDays,
}: {
  stats: { key: PrayerKey; done: number; rate: number }[];
  spanDays: number;
}) {
  return (
    <div className="space-y-3">
      {stats.map((s) => {
        const Icon = PrayerIcon[s.key];
        const pct = Math.max(0, Math.min(100, s.rate));
        return (
          <div key={s.key} className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sabz-100 text-sabz-700 dark:bg-sabz-900/70 dark:text-sabz-300">
              <Icon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-bold text-sabz-900 dark:text-cream-100">
                  {PRAYER_LABEL[s.key]}
                </span>
                <span className="tabular text-[11px] font-semibold text-sabz-800/55 dark:text-cream-100/45">
                  {faNum(s.done)} از {faNum(Math.max(spanDays, 1))} · {faNum(pct)}٪
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-sabz-900/8 dark:bg-white/10">
                <div
                  className={cn(
                    "h-full rounded-full bg-gradient-to-l transition-[width] duration-700",
                    pct >= 80
                      ? "from-sabz-400 to-sabz-600"
                      : pct >= 50
                        ? "from-sabz-300 to-sabz-500"
                        : "from-gold-300 to-gold-500"
                  )}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** نقشه‌ی حرارتی سال (فعالیت ماهانه) */
export function HeatYear({ weeks }: { weeks: { key: string; count: number }[][] }) {
  return (
    <div className="no-scrollbar overflow-x-auto pb-1">
      <div className="flex gap-[3px]">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {week.map((d) => (
              <span
                key={d.key}
                title={`${d.key} — ${faNum(d.count)} نماز`}
                className={cn(
                  "size-[9px] rounded-[3px] transition-colors sm:size-[11px]",
                  d.count === 0 && "bg-sabz-900/8 dark:bg-white/8",
                  d.count === 1 && "bg-sabz-200 dark:bg-sabz-900",
                  d.count === 2 && "bg-sabz-300 dark:bg-sabz-800",
                  d.count === 3 && "bg-sabz-400 dark:bg-sabz-700",
                  d.count === 4 && "bg-sabz-600 dark:bg-sabz-500",
                  d.count === 5 && "bg-gold-500"
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export const PRAYERS_META = PRAYERS;
