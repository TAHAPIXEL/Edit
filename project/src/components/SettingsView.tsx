import { useMemo, useRef, useState } from "react";
import { useStore } from "../lib/store";
import { PRAYER_LABEL } from "../lib/types";
import { BASE_TIMES, PRAYER_ORDER, prayerTimes } from "../lib/prayertimes";
import { faNum, toEnDigits } from "../lib/jalali";
import { Button, Card, SectionTitle, Switch, Modal, Chip } from "./ui";
import {
  BellIcon,
  ClockIcon,
  DownloadIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
  TrashIcon,
  UploadIcon,
  MosqueIcon,
  SparkIcon,
} from "./Icons";
import { cn } from "../utils/cn";

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: React.ReactNode }[];
}) {
  return (
    <div className="flex rounded-2xl bg-sabz-900/6 p-1 dark:bg-white/8">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[12px] font-bold transition-all",
            value === o.value
              ? "bg-white text-sabz-900 shadow-soft dark:bg-sabz-950 dark:text-cream-100"
              : "text-sabz-800/60 hover:text-sabz-800 dark:text-cream-100/50"
          )}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsView() {
  const {
    settings,
    updateSettings,
    setPrayerTime,
    setPrayerOffset,
    toggleReminderPrayer,
    exportBackup,
    importBackup,
    resetAll,
    toast,
    days,
  } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [confirmText, setConfirmText] = useState("");
  const [notiState, setNotiState] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  const askPermission = async () => {
    if (typeof Notification === "undefined") {
      toast("این مرورگر از اعلان‌ها پشتیبانی نمی‌کند.", "error");
      return;
    }
    const p = await Notification.requestPermission();
    setNotiState(p);
    toast(
      p === "granted" ? "اجازه‌ی اعلان‌ها داده شد." : "اجازه‌ی اعلان‌ها داده نشد.",
      p === "granted" ? "success" : "error"
    );
  };

  const dayCount = Object.keys(days).length;
  const times = useMemo(() => prayerTimes(settings), [settings]);

  return (
    <div className="space-y-4 sm:space-y-5">
      <Card className="p-4 sm:p-5">
        <SectionTitle
          icon={<SettingsIcon className="size-5" />}
          title="تنظیمات"
          subtitle="شخصی‌سازی ظاهر، تاریخ، یادآوری و داده‌ها"
        />

        <div className="space-y-5">
          <div>
            <div className="mb-2 text-[12px] font-bold text-sabz-900 dark:text-cream-100">حالت نمایش</div>
            <Segmented
              value={settings.theme}
              onChange={(v) => updateSettings({ theme: v })}
              options={[
                { value: "light", label: "روشن", icon: <SunIcon className="size-4" /> },
                { value: "dark", label: "تاریک", icon: <MoonIcon className="size-4" /> },
                { value: "system", label: "سیستم" },
              ]}
            />
          </div>

          <div>
            <div className="mb-2 text-[12px] font-bold text-sabz-900 dark:text-cream-100">
              روش نمایش تاریخ
            </div>
            <Segmented
              value={settings.dateStyle}
              onChange={(v) => updateSettings({ dateStyle: v })}
              options={[
                { value: "jalali", label: "شمسی" },
                { value: "both", label: "شمسی + میلادی" },
                { value: "gregorian", label: "میلادی" },
              ]}
            />
            <p className="mt-2 text-[11px] leading-6 text-sabz-800/50 dark:text-cream-100/40">
              منطقه‌ی زمانی از ساعت دستگاه شما خوانده می‌شود؛ تاریخ‌ها بر تقویم شمسی و هفته از شنبه
              آغاز می‌شود.
            </p>
          </div>

          <div className="divide-y divide-sabz-900/6 dark:divide-white/6">
            <Switch
              id="showTimes"
              checked={settings.showTimes}
              onChange={(v) => updateSettings({ showTimes: v })}
              label="نمایش ساعت ثبت هر نماز"
              hint="کنار هر نماز، زمان دقیق ثبت نمایش داده می‌شود."
            />
            <Switch
              id="clock"
              checked={settings.showPrayerClock}
              onChange={(v) => updateSettings({ showPrayerClock: v })}
              label="نمایش ساعت نماز شیراز در داشبورد"
              hint="کادر زنده‌ی مسیر آفتاب، شمارش معکوس تا اذان و ثبت سریع."
            />
            <Switch
              id="planning"
              checked={settings.planningMode}
              onChange={(v) => {
                updateSettings({ planningMode: v });
                toast(
                  v
                    ? "حالت برنامه‌ریزی فعال شد؛ می‌توانید برای روزهای آینده نماز ثبت کنید."
                    : "حالت برنامه‌ریزی خاموش شد.",
                  v ? "success" : "info"
                );
              }}
              label="حالت برنامه‌ریزی"
              hint="اجازه‌ی ثبت نماز برای تاریخ‌های آینده (به‌عنوان برنامه)."
            />
            <Switch
              id="reminders"
              checked={settings.reminders}
              onChange={(v) => {
                updateSettings({ reminders: v });
                if (v) void askPermission();
              }}
              label="یادآوری نمازها"
              hint="در ساعات تعیین‌شده، اعلان نمایش داده می‌شود (در صورت باز بودن سایت)."
            />
          </div>
        </div>
      </Card>

      <Card className="print-block p-4 sm:p-5">
        <SectionTitle
          icon={<ClockIcon className="size-5" />}
          title="ساعت نمازها — به وقت شیراز"
          subtitle="ظهر و مغرب را وارد کنید؛ عصر و عشا به آن‌ها وصله است"
          action={<Chip tone="green">Asia/Tehran · ۳:۳۰+</Chip>}
        />

        <div className="mb-4">
          <div className="mb-2 text-[12px] font-bold text-sabz-900 dark:text-cream-100">
            مبدأ ساعت نمایشی
          </div>
          <Segmented
            value={settings.clockZone}
            onChange={(v) => updateSettings({ clockZone: v })}
            options={[
              { value: "shiraz", label: "شیراز (تهران)", icon: <MosqueIcon className="size-4" /> },
              { value: "device", label: "ساعت دستگاه" },
            ]}
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {BASE_TIMES.map((b) => (
            <label
              key={b.key}
              className="rounded-2xl border border-sabz-900/8 bg-cream-50/70 p-3 dark:border-white/8 dark:bg-white/4"
            >
              <span className="flex items-center justify-between text-[11px] font-bold text-sabz-800 dark:text-cream-100/80">
                {PRAYER_LABEL[b.key]}
                <span className="tabular opacity-50">{b.key === "fajr" ? "صبح" : b.key === "zuhr" ? "ظهر" : "مغرب"}</span>
              </span>
              <input
                type="time"
                dir="ltr"
                value={settings.prayerTimes[b.key]}
                onChange={(e) => setPrayerTime(b.key, toEnDigits(e.target.value) || b.time)}
                className="tabular mt-2 w-full rounded-xl border border-sabz-900/10 bg-white/80 px-2 py-2 text-center text-[17px] font-black text-sabz-900 outline-none focus:border-sabz-400 dark:border-white/10 dark:bg-sabz-950/60 dark:text-cream-100"
              />
              <span className="mt-1.5 block text-center text-[10px] text-sabz-800/50 dark:text-cream-100/40">
                {b.note}
              </span>
            </label>
          ))}
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {(
            [
              ["asr", "عصر", "وصله به ظهر", settings.asrOffset],
              ["isha", "عشا", "وصله به مغرب", settings.ishaOffset],
            ] as [("asr" | "isha"), string, string, number][]
          ).map(([key, label, note, val]) => (
            <div
              key={key}
              className="rounded-2xl border border-gold-500/25 bg-gold-300/15 p-3 dark:border-gold-500/20 dark:bg-gold-500/8"
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-sabz-900 dark:text-gold-300">
                <span>نماز {label}</span>
                <Chip tone="gold">{note}</Chip>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={() => setPrayerOffset(key, val - 1)}
                  className="grid size-8 place-items-center rounded-xl bg-white/70 text-lg font-black text-sabz-800 transition-colors hover:bg-white dark:bg-white/10 dark:text-cream-100"
                  aria-label="کاهش فاصله"
                >
                  −
                </button>
                <div className="flex-1 text-center">
                  <div className="tabular text-lg font-black text-sabz-900 dark:text-cream-100">
                    {faNum(times[key])}
                  </div>
                  <div className="tabular text-[10px] font-bold text-sabz-800/55 dark:text-cream-100/45">
                    {faNum(val)} دقیقه پس از {key === "asr" ? "ظهر" : "مغرب"}
                  </div>
                </div>
                <button
                  onClick={() => setPrayerOffset(key, val + 1)}
                  className="grid size-8 place-items-center rounded-xl bg-white/70 text-lg font-black text-sabz-800 transition-colors hover:bg-white dark:bg-white/10 dark:text-cream-100"
                  aria-label="افزایش فاصله"
                >
                  +
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={val}
                onChange={(e) => setPrayerOffset(key, Number(e.target.value))}
                className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-sabz-900/12 accent-sabz-600 dark:bg-white/12"
                aria-label={`فاصله‌ی ${label}`}
              />
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-sabz-900/8 bg-cream-50/60 p-3 dark:border-white/8 dark:bg-white/4">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-2 text-[12px] font-bold text-sabz-900 dark:text-cream-100">
              <BellIcon className="size-4 text-sabz-600 dark:text-sabz-300" />
              یادآوری در همین ساعت‌ها
            </span>
            <span className="text-[10px] font-semibold text-sabz-800/50 dark:text-cream-100/40">
              {notiState === "granted" ? "اعلان مرورگر اجازه دارد" : "نیاز به اجازه‌ی اعلان"}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {PRAYER_ORDER.map((k) => {
              const on = settings.reminderPrayers[k];
              return (
                <button
                  key={k}
                  onClick={() => toggleReminderPrayer(k)}
                  className={cn(
                    "tabular rounded-xl px-1 py-2 text-center text-[11px] font-bold transition-all",
                    on
                      ? "bg-sabz-600 text-cream-50 shadow-soft"
                      : "bg-sabz-900/6 text-sabz-800/45 dark:bg-white/6 dark:text-cream-100/35"
                  )}
                >
                  {PRAYER_LABEL[k]}
                  <span className="mt-0.5 block text-[9px] font-medium opacity-75">{faNum(times[k])}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[10.5px] leading-5 text-sabz-800/50 dark:text-cream-100/40">
            یادآوری‌ها بر اساس ساعت شیراز محاسبه می‌شوند؛ اگر دستگاه شما در منطقه‌ی دیگری است،
            باز هم در ساعت درست اعلان می‌گیرید (با باز بودن صفحه).
          </p>
        </div>
      </Card>

      <Card className="p-4 sm:p-5">
        <SectionTitle
          icon={<DownloadIcon className="size-5" />}
          title="پشتیبان و بازیابی"
          subtitle="نسخه‌ی پشتیبان JSON شامل همه‌ی ثبت‌ها و یادداشت‌ها است"
        />
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportBackup}>
            <DownloadIcon className="size-4" />
            تهیه‌ی نسخه‌ی پشتیبان
          </Button>
          <Button variant="soft" onClick={() => fileRef.current?.click()}>
            <UploadIcon className="size-4" />
            بازیابی از فایل
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              await importBackup(f);
              e.target.value = "";
            }}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] leading-6 text-sabz-800/55 dark:text-cream-100/45">
          <MosqueIcon className="size-4 text-sabz-500" />
          <span className="tabular">
            داده‌ها در IndexedDB همین دستگاه ذخیره می‌شوند ({faNum(dayCount)} روز) و بدون نیاز به
            اینترنت کار می‌کنند.
          </span>
        </div>
      </Card>

      <Card className="p-4 sm:p-5">
        <SectionTitle
          icon={<TrashIcon className="size-5" />}
          title="بازنشانی آمار"
          subtitle="حذف کامل داده‌ها با تأیید چندمرحله‌ای"
        />
        <Button
          variant="danger"
          onClick={() => {
            setStep(1);
            setConfirmText("");
            setResetOpen(true);
          }}
        >
          <TrashIcon className="size-4" />
          شروع بازنشانی
        </Button>
      </Card>

      <div className="flex items-start gap-2 rounded-3xl border border-sabz-900/8 bg-cream-50/70 p-4 text-[11px] leading-6 text-sabz-800/60 dark:border-white/8 dark:bg-white/4 dark:text-cream-100/45">
        <SparkIcon className="size-4 shrink-0 text-gold-500" />
        <p>
          نمازنگار یک اپلیکیشن تحت وب (PWA) است؛ می‌توانید آن را از منوی مرورگر روی موبایل «نصب»
          کنید و مانند یک برنامه‌ی مستقل استفاده کنید. نسخه‌ی اولیه بدون ثبت‌نام است و اطلاعات
          فقط روی دستگاه شما می‌ماند.
        </p>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="بازنشانی داده‌های نمازنگار"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              انصراف
            </Button>
            {step === 1 && (
              <Button variant="danger" onClick={() => setStep(2)}>
                ادامه
              </Button>
            )}
            {step === 2 && (
              <Button variant="danger" onClick={() => setStep(3)}>
                متوجه‌ام، ادامه
              </Button>
            )}
            {step === 3 && (
              <Button
                variant="danger"
                disabled={confirmText.trim() !== "بازنشانی"}
                onClick={async () => {
                  await resetAll();
                  setResetOpen(false);
                }}
              >
                حذف همیشگی داده‌ها
              </Button>
            )}
          </>
        }
      >
        {step === 1 && (
          <p className="text-[13px] leading-7 text-sabz-800/75 dark:text-cream-100/60">
            با بازنشانی، همه‌ی نمازهای ثبت‌شده، یادداشت‌ها و تاریخچه از حافظه‌ی دستگاه پاک می‌شود.
            پیشنهاد می‌کنیم ابتدا نسخه‌ی پشتیبان بگیرید.
          </p>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <p className="text-[13px] leading-7 text-sabz-800/75 dark:text-cream-100/60">
              این عمل بازگشت‌پذیر نیست. آیا مطمئن هستید؟
            </p>
            <div className="rounded-2xl bg-rose-50 p-3 text-[12px] font-bold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
              {faNum(dayCount)} روز داده‌ی ثبت‌شده حذف خواهد شد.
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-3">
            <p className="text-[13px] leading-7 text-sabz-800/75 dark:text-cream-100/60">
              برای تأیید نهایی، عبارت <span className="font-black">«بازنشانی»</span> را در کادر بنویسید.
            </p>
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="بازنشانی"
              className="w-full rounded-2xl border border-sabz-900/12 bg-white/80 px-3.5 py-2.5 text-[13px] font-bold text-sabz-900 outline-none focus:border-rose-400 dark:border-white/10 dark:bg-white/5 dark:text-cream-100"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
