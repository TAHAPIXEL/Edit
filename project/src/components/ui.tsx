import type { ReactNode, ButtonHTMLAttributes } from "react";
import { useEffect } from "react";
import { cn } from "../utils/cn";
import { CloseIcon } from "./Icons";
import { faNum } from "../lib/jalali";

export function Card({
  className,
  children,
  as: _as,
  ...rest
}: { className?: string; children?: ReactNode; as?: string } & Record<string, unknown>) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-sabz-900/8 bg-white/85 shadow-soft backdrop-blur-sm",
        "dark:border-white/8 dark:bg-sabz-950/55",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function SectionTitle({
  icon,
  title,
  subtitle,
  action,
}: {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon && (
          <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-2xl bg-sabz-100 text-sabz-700 dark:bg-sabz-900/70 dark:text-sabz-300">
            {icon}
          </span>
        )}
        <div>
          <h2 className="text-lg font-bold text-sabz-900 dark:text-cream-100 sm:text-xl">{title}</h2>
          {subtitle && (
            <p className="mt-0.5 text-[13px] leading-6 text-sabz-800/60 dark:text-cream-100/50">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "soft" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
};

export function Button({ variant = "primary", size = "md", className, ...rest }: BtnProps) {
  return (
    <button
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-2xl font-semibold transition-all duration-200",
        "focus-visible:ring-2 focus-visible:ring-sabz-400/70 focus-visible:ring-offset-2 focus-visible:outline-none",
        "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        size === "sm" && "px-3.5 py-2 text-[13px]",
        size === "md" && "px-4 py-2.5 text-sm",
        size === "lg" && "px-5 py-3 text-base",
        variant === "primary" &&
          "bg-sabz-700 text-cream-50 shadow-soft hover:bg-sabz-600 dark:bg-sabz-600 dark:hover:bg-sabz-500",
        variant === "soft" &&
          "bg-sabz-100 text-sabz-800 hover:bg-sabz-200/80 dark:bg-sabz-900/70 dark:text-sabz-200 dark:hover:bg-sabz-900",
        variant === "outline" &&
          "border border-sabz-800/15 bg-white/60 text-sabz-800 hover:border-sabz-500/40 hover:bg-sabz-50 dark:border-white/10 dark:bg-transparent dark:text-cream-100/80 dark:hover:bg-white/5",
        variant === "ghost" &&
          "text-sabz-800/70 hover:bg-sabz-100 dark:text-cream-100/70 dark:hover:bg-white/5",
        variant === "danger" &&
          "bg-rose-600/95 text-white hover:bg-rose-600 dark:bg-rose-600/90 dark:hover:bg-rose-500",
        className
      )}
      {...rest}
    />
  );
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  id?: string;
}) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-3 py-2.5 transition-colors hover:bg-sabz-50/80 dark:hover:bg-white/5"
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-sabz-900 dark:text-cream-100">{label}</span>
        {hint && (
          <span className="mt-0.5 block text-xs leading-5 text-sabz-800/55 dark:text-cream-100/45">
            {hint}
          </span>
        )}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300",
          "focus-visible:ring-2 focus-visible:ring-sabz-400/70 focus-visible:ring-offset-2 focus-visible:outline-none",
          checked
            ? "bg-sabz-600 dark:bg-sabz-500"
            : "bg-sabz-900/15 dark:bg-white/15"
        )}
      >
        <span
          className={cn(
            "absolute top-1 size-5 rounded-full bg-white shadow transition-all duration-300",
            checked ? "right-1" : "right-6"
          )}
        />
      </button>
    </label>
  );
}

export function ProgressBar({
  value,
  className,
  tone = "green",
}: {
  value: number;
  className?: string;
  tone?: "green" | "gold" | "muted";
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-sabz-900/8 dark:bg-white/10",
        className
      )}
    >
      <div
        className={cn(
          "growbar-origin h-full rounded-full animate-growbar transition-[width] duration-500",
          tone === "green" && "bg-gradient-to-l from-sabz-400 to-sabz-600",
          tone === "gold" && "bg-gradient-to-l from-gold-300 to-gold-500",
          tone === "muted" && "bg-sabz-900/25 dark:bg-white/25"
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Ring({
  value,
  size = 56,
  stroke = 6,
  children,
  tone,
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  tone?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-sabz-900/10 dark:stroke-white/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className={cn(
            "transition-[stroke-dashoffset] duration-700 ease-out",
            !tone && (pct >= 100 ? "stroke-gold-500" : "stroke-sabz-500"),
            tone
          )}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export function Stat({
  label,
  value,
  unit,
  icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  unit?: string;
  icon?: ReactNode;
  tone?: "default" | "gold" | "dark";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-0.5",
        tone === "gold" &&
          "border-gold-500/25 bg-gradient-to-tl from-gold-300/25 to-cream-50/60 dark:from-gold-500/10 dark:to-transparent",
        tone === "dark" &&
          "border-sabz-800/20 bg-gradient-to-tl from-sabz-800 to-sabz-900 text-cream-100 dark:border-white/10",
        tone === "default" &&
          "border-sabz-900/8 bg-white/70 dark:border-white/8 dark:bg-sabz-950/50"
      )}
    >
      <div className="flex items-center gap-2 text-sabz-800/60 dark:text-cream-100/50">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span
          className={cn(
            "tabular text-2xl font-extrabold",
            tone === "dark" ? "text-cream-50" : "text-sabz-900 dark:text-cream-100"
          )}
        >
          {typeof value === "number" ? faNum(value) : value}
        </span>
        {unit && (
          <span
            className={cn(
              "text-[11px] font-medium",
              tone === "dark" ? "text-cream-100/60" : "text-sabz-800/50 dark:text-cream-100/40"
            )}
          >
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-sabz-950/45 backdrop-blur-sm animate-fadein"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md animate-rise overflow-hidden rounded-3xl border border-sabz-900/10 bg-cream-50 shadow-lift dark:border-white/10 dark:bg-sabz-950">
        <div className="flex items-center justify-between gap-3 border-b border-sabz-900/8 px-5 py-4 dark:border-white/8">
          <h3 className="font-bold text-sabz-900 dark:text-cream-100">{title}</h3>
          <button
            onClick={onClose}
            className="grid size-9 place-items-center rounded-xl text-sabz-800/60 transition-colors hover:bg-sabz-100 dark:text-cream-100/60 dark:hover:bg-white/10"
            aria-label="بستن"
          >
            <CloseIcon className="size-5" />
          </button>
        </div>
        <div className="max-h-[65vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-row-reverse gap-2 border-t border-sabz-900/8 bg-white/40 px-5 py-4 dark:border-white/8 dark:bg-white/3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Chip({
  children,
  tone = "default",
  className,
}: {
  children: ReactNode;
  tone?: "default" | "green" | "gold" | "rose" | "muted";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        tone === "default" && "bg-sabz-100 text-sabz-800 dark:bg-sabz-900/70 dark:text-sabz-200",
        tone === "green" && "bg-sabz-600 text-cream-50",
        tone === "gold" && "bg-gold-300/40 text-gold-600 dark:bg-gold-500/20 dark:text-gold-300",
        tone === "rose" && "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
        tone === "muted" && "bg-sabz-900/8 text-sabz-800/70 dark:bg-white/10 dark:text-cream-100/60",
        className
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({ icon, title, hint }: { icon?: ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-sabz-900/12 px-6 py-10 text-center dark:border-white/10">
      <span className="grid size-14 place-items-center rounded-2xl bg-sabz-100/70 text-sabz-600 dark:bg-white/5 dark:text-sabz-300">
        {icon}
      </span>
      <p className="font-bold text-sabz-900 dark:text-cream-100">{title}</p>
      {hint && <p className="max-w-xs text-[13px] leading-6 text-sabz-800/55 dark:text-cream-100/45">{hint}</p>}
    </div>
  );
}
