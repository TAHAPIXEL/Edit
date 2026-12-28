import { useEffect, useMemo, useState } from "react";
import { cn } from "../utils/cn";
import { useStore } from "../lib/store";
import { PRAYERS, PRAYER_LABEL, dayCount } from "../lib/types";
import { CITY_ZONE_LABEL, buildDayClock, clockString, countdown, prayerTimes, skyColors } from "../lib/prayertimes";
import { faNum, formatJalali, jOf, J_MONTHS, todayKey } from "../lib/jalali";
import { PrayerIcon, CheckIcon, ClockIcon, FlameIcon, MosqueIcon } from "./Icons";

/**
 * ساعت نماز شیراز — کادر زنده با مسیر خورشید، شمارش معکوس تا اذان بعدی
 * و امکان ثبت همان لحظه‌ای هر نماز.
 */
export function PrayerClock({ onSelectDay }: { onSelectDay?: () => void }) {
  const { days, settings, togglePrayer } = useStore();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTick((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, []);

  const times = useMemo(
    () => prayerTimes(settings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.prayerTimes, settings.prayerEnds]
  );
  const clock = useMemo(() => buildDayClock(times, settings.clockZone, settings.prayerEnds), [times, settings.clockZone, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const sky = useMemo(() => skyColors(clock.mins), [clock.mins]);
  const today = todayKey();
  const doneToday = dayCount(days[today]);
  const j = jOf(today);

  // موقعیت خورشید/ماه روی کمان
  const arc = useMemo(() => {
    const W = 100;
    const H = 44;
    const horizon = 34;
    const fajr = clock.daySpan.start;
    const maghrib = clock.moments.find((m) => m.key === "maghrib")!.mins;
    const end = clock.daySpan.end;
    const xOf = (mins: number) => {
      const t = (mins - fajr) / Math.max(1, end - fajr);
      return W - 4 - t * (W - 8); // راست → چپ
    };
    const yOf = (mins: number) => {
      if (mins <= maghrib) {
        const t = (mins - fajr) / Math.max(1, maghrib - fajr);
        return horizon - Math.sin(Math.PI * Math.max(0, Math.min(1, t))) * 24;
      }
      const t = (mins - maghrib) / Math.max(1, end - maghrib);
      return horizon + Math.sin(Math.PI * Math.max(0, Math.min(1, t))) * 7;
    };
    const pts: string[] = [];
    for (let m = fajr; m <= end; m += 8) pts.push(`${xOf(m).toFixed(2)},${yOf(m).toFixed(2)}`);
    return {
      W,
      H,
      horizon,
      path: `M${pts.join(" L")}`,
      sun: { x: xOf(Math.min(Math.max(clock.mins, fajr), end)), y: yOf(clock.mins) },
      xOf,
      yOf,
    };
  }, [clock]);

  const nextLabel = PRAYERS.find((p) => p.key === clock.next.key)?.name ?? "";
  const NextIcon = PrayerIcon[clock.next.key];
  const msUntil =
    (clock.next.mins - clock.mins + (clock.next.mins < clock.mins ? 1440 : 0)) * 60 * 1000 -
    clock.now.s * 1000;
  const isNextAdhan = clock.next.minutesUntil === 0;

  return (
    <section
      className="relative overflow-hidden rounded-[28px] shadow-lift"
      style={{
        background: `linear-gradient(180deg, ${sky.top} 0%, ${sky.bottom} 100%)`,
      }}
      aria-label={`ساعت نماز به وقت ${CITY_ZONE_LABEL[settings.clockZone]}`}
    >
      {/* ستاره‌ها در شب */}
      {clock.isNight && (
        <div className="pointer-events-none absolute inset-0 opacity-70">
          {Array.from({ length: 26 }, (_, i) => {
            const x = ((i * 37) % 100) + (i % 5);
            const y = ((i * 53) % 60) + 4;
            const s = 1 + (i % 3) * 0.6;
            return (
              <span
                key={i}
                className="absolute rounded-full bg-cream-50"
                style={{
                  left: `${x % 100}%`,
                  top: `${y}%`,
                  width: s,
                  height: s,
                  opacity: 0.25 + ((i * 7) % 60) / 100,
                }}
              />
            );
          })}
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_120%,rgba(0,0,0,0.45),transparent_60%)]" />

      <div className="relative p-4 sm:p-6">
        {/* بالای کادر: ساعت زنده + نماز بعدی */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-wide text-cream-100/65">
              <ClockIcon className="size-3.5" />
              {CITY_ZONE_LABEL[settings.clockZone]}
              <span className="opacity-50">·</span>
              <span className="tabular">{faNum(`${j.jd} ${J_MONTHS[j.jm - 1]} ${j.jy}`)}</span>
            </div>
            <div className="tabular mt-1 text-4xl font-black leading-none text-cream-50 sm:text-5xl">
              {clockString(clock.now)}
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold text-cream-100/60">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
                  clock.active.length ? "bg-gold-400/25 text-gold-300" : "bg-white/10 text-cream-100/70"
                )}
              >
                <MosqueIcon className="size-3.5" />
                {clock.active.length
                  ? `وقت ${clock.active.map((k) => PRAYER_LABEL[k]).join(" و ")}`
                  : clock.mins < clock.daySpan.start
                    ? "پیش از اذان صبح"
                    : clock.mins > clock.daySpan.end
                      ? "پایان وقت امروز"
                      : "بین دو نماز"}
              </span>
              <span className="tabular rounded-full bg-white/10 px-2 py-0.5">
                {faNum(doneToday)} از ۵ امروز
              </span>
            </div>
          </div>

          <div
            className={cn(
              "relative rounded-3xl border px-4 py-3 text-left backdrop-blur-sm transition-all duration-500",
              isNextAdhan
                ? "border-gold-300/70 bg-gold-400/25 shadow-soft"
                : "border-white/15 bg-black/20"
            )}
          >
            {isNextAdhan && (
              <span className="absolute inset-0 animate-ripple rounded-3xl bg-gold-300/40" />
            )}
            <div className="text-[10px] font-bold text-cream-100/60">
              {isNextAdhan ? "اکنون اذان است" : "تا اذان بعدی"}
            </div>
            <div className="tabular mt-0.5 text-2xl font-black tracking-tight text-cream-50 sm:text-3xl">
              {isNextAdhan ? clockString(clock.now, false) : countdown(msUntil)}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[12px] font-extrabold text-gold-300">
              <NextIcon className="size-4" />
              {nextLabel}
              <span className="tabular text-cream-100/55">— {faNum(clock.next.time)}</span>
            </div>
          </div>
        </div>

        {/* کمان مسیر آفتاب */}
        <div className="mt-5">
          <svg viewBox={`0 0 ${arc.W} ${arc.H}`} preserveAspectRatio="none" className="h-24 w-full sm:h-28">
            <defs>
              <linearGradient id="arcLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#e8c76a" stopOpacity="0.25" />
                <stop offset="45%" stopColor="#f6e2a8" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#cfa74a" stopOpacity="0.35" />
              </linearGradient>
              <radialGradient id="sunGlow">
                <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.95" />
                <stop offset="60%" stopColor="#e8c76a" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#e8c76a" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* خط افق */}
            <line
              x1="1"
              x2={arc.W - 1}
              y1={arc.horizon}
              y2={arc.horizon}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="0.3"
              strokeDasharray="1.5 1.5"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={arc.path}
              fill="none"
              stroke="url(#arcLine)"
              strokeWidth="1.6"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            {/* نشانگر نمازها روی کمان */}
            {clock.moments.map((m) => {
              const x = arc.xOf(m.mins);
              const y = arc.yOf(m.mins);
              const rec = days[today]?.prayers[m.key]?.done;
              return (
                <g key={m.key}>
                  <line
                    x1={x}
                    x2={x}
                    y1={arc.horizon - 1}
                    y2={y}
                    stroke={m.passed ? "rgba(232,199,106,0.5)" : "rgba(255,255,255,0.16)"}
                    strokeWidth="0.25"
                    vectorEffect="non-scaling-stroke"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={m.isNext ? 2.1 : 1.5}
                    fill={rec ? "#3a8b67" : m.passed ? "#e8c76a" : "rgba(255,255,255,0.35)"}
                    stroke="rgba(8,21,15,0.55)"
                    strokeWidth="0.4"
                    vectorEffect="non-scaling-stroke"
                  />
                  {rec && (
                    <path
                      d={`M${x - 0.9},${y} l0.7,0.7 1.2,-1.4`}
                      fill="none"
                      stroke="#f1f9f4"
                      strokeWidth="0.45"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                </g>
              );
            })}
            {/* خورشید / ماه */}
            <g style={{ transition: "transform 1s linear" }} transform={`translate(${arc.sun.x} ${arc.sun.y})`}>
              <circle r="5" fill="url(#sunGlow)" />
              {clock.isNight ? (
                <path
                  d="M1.6 -0.2A2 2 0 110.4 -2.3 1.6 1.6 0 001.6 -0.2z"
                  fill="#f6e2a8"
                  stroke="rgba(8,21,15,0.35)"
                  strokeWidth="0.2"
                />
              ) : (
                <circle r="1.9" fill="#fff2cf" stroke="#e8c76a" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
              )}
            </g>
          </svg>
          <div className="tabular mt-1 flex justify-between text-[9.5px] font-semibold text-cream-100/45">
            {clock.moments.map((m) => (
              <span key={m.key} className={cn(m.passed && "text-gold-300/80")}>
                {PRAYER_LABEL[m.key]} {faNum(m.time)}
              </span>
            ))}
          </div>
        </div>

        {/* ردیف ثبت سریع نمازها */}
        <div className="mt-4 grid gap-2 sm:grid-cols-5">
          {clock.moments.map((m) => {
            const meta = PRAYERS.find((p) => p.key === m.key)!;
            const Icon = PrayerIcon[m.key];
            const rec = days[today]?.prayers[m.key];
            const done = Boolean(rec?.done);
            const isActive = m.active && !done; // اکنون در وقت شرعی این نماز است
            const expired = m.expired && !done; // وقتش گذشته؛ ثبت همچنان ممکن است
            return (
              <button
                key={m.key}
                onClick={() => {
                  togglePrayer(today, m.key);
                  onSelectDay?.();
                }}
                className={cn(
                  "group relative flex flex-col gap-1.5 overflow-hidden rounded-2xl border p-3 text-right transition-all duration-300",
                  "hover:-translate-y-0.5 active:scale-[0.97]",
                  done
                    ? "border-sabz-300/40 bg-sabz-500/25 backdrop-blur-sm"
                    : isActive
                      ? "border-gold-300/80 bg-gold-400/20 shadow-soft backdrop-blur-sm"
                      : "border-white/12 bg-black/20 backdrop-blur-sm hover:bg-black/30"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "grid size-8 place-items-center rounded-xl transition-colors",
                      done
                        ? "bg-sabz-400/90 text-sabz-950"
                        : m.isNext || isActive
                          ? "bg-gold-300/90 text-sabz-950"
                          : "bg-white/12 text-cream-100/80"
                    )}
                  >
                    {done ? <CheckIcon className="size-4 animate-pop" /> : <Icon className="size-4" />}
                  </span>
                  <span className="tabular text-[11px] font-black text-cream-50">{faNum(m.time)}</span>
                </div>
                <div className="text-[13px] font-extrabold text-cream-50">{meta.name}</div>
                <div className="flex items-center gap-1.5 text-[9.5px] font-bold">
                  {meta.joined ? (
                    <span className="rounded-full bg-gold-300/25 px-1.5 py-[1px] text-gold-300">{meta.hint}</span>
                  ) : (
                    <span className="rounded-full bg-white/10 px-1.5 py-[1px] text-cream-100/55">{meta.hint}</span>
                  )}
                  {m.isNext && !done && (
                    <span className="tabular flex items-center gap-1 rounded-full bg-cream-50/15 px-1.5 py-[1px] text-cream-50">
                      <FlameIcon className="size-3 text-gold-300" />
                      {countdown(msUntil).slice(0, 5)}
                    </span>
                  )}
                  {isActive && !m.isNext && (
                    <span className="rounded-full bg-gold-300/30 px-1.5 py-[1px] text-gold-200">در وقت است</span>
                  )}
                  {expired && !m.isNext && (
                    <span className="rounded-full bg-white/10 px-1.5 py-[1px] text-cream-100/55">وقت گذشت · ثبت ممکن</span>
                  )}
                </div>
                <span
                  className={cn(
                    "absolute inset-x-0 bottom-0 h-[3px] transition-colors",
                    done ? "bg-sabz-400" : m.isNext || isActive ? "bg-gold-300" : "bg-transparent"
                  )}
                />
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-medium text-cream-100/45">
          <span>
            {formatJalali(today, { style: "full" })} — ثبت‌ها برای همین روز ذخیره می‌شود.
          </span>
          <span className="tabular">
            ساعت‌های شیراز: صبح {faNum(times.fajr)} · ظهر {faNum(times.zuhr)} · عصر {faNum(times.asr)} · مغرب{" "}
            {faNum(times.maghrib)} · عشا {faNum(times.isha)}
          </span>
        </div>
      </div>
    </section>
  );
}

/** تراشه‌ی کوچک «تا اذان بعدی» برای سربرگ — همیشه زنده */
export function NextPrayerChip({ onClick, className }: { onClick?: () => void; className?: string }) {
  const { days, settings } = useStore();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTick((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  const times = useMemo(
    () => prayerTimes(settings),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.prayerTimes, settings.prayerEnds]
  );
  const clock = useMemo(() => buildDayClock(times, settings.clockZone, settings.prayerEnds), [times, settings.clockZone, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const label = PRAYER_LABEL[clock.next.key];
  const ms =
    (clock.next.mins - clock.mins + (clock.next.mins < clock.mins ? 1440 : 0)) * 60 * 1000 -
    clock.now.s * 1000;
  const adhan = clock.next.minutesUntil === 0;
  const done = Boolean(days[todayKey()]?.prayers[clock.next.key]?.done);

  return (
    <button
      onClick={onClick}
      title={`اذان ${label} — ساعت ${faNum(clock.next.time)} به وقت ${CITY_ZONE_LABEL[settings.clockZone]}`}
      className={cn(
        "tabular flex items-center gap-1.5 rounded-2xl px-3 py-2 text-[11px] font-bold transition-colors",
        className,
        adhan
          ? "bg-gold-400/85 text-sabz-950"
          : "bg-sabz-900/6 text-sabz-800/75 hover:bg-sabz-900/10 dark:bg-white/8 dark:text-cream-100/65 dark:hover:bg-white/12"
      )}
    >
      <span
        className={cn(
          "relative grid size-5 place-items-center rounded-full",
          adhan ? "text-sabz-950" : "text-sabz-500 dark:text-sabz-300"
        )}
      >
        {adhan ? (
          <MosqueIcon className="size-4" />
        ) : (
          <span className="absolute inline-flex size-2 animate-ping rounded-full bg-sabz-400/60" />
        )}
        {!adhan && <span className="relative size-1.5 rounded-full bg-sabz-500 dark:bg-sabz-300" />}
      </span>
      {adhan ? `اذان ${label}` : `تا ${label}`}
      {!adhan && <span className="text-sabz-900 dark:text-cream-100/85">{countdown(ms).slice(0, 5)}</span>}
      <span className="opacity-45">·</span>
      <span className={cn(done ? "text-sabz-600 dark:text-sabz-300" : "opacity-60")}>{faNum(clock.next.time)}</span>
    </button>
  );
}
