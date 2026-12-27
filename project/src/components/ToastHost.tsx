import { useStore } from "../lib/store";
import { cn } from "../utils/cn";
import { CheckIcon, CloseIcon, SparkIcon } from "./Icons";

export function ToastHost() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3 sm:top-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            "pointer-events-auto flex w-full max-w-sm animate-toastin items-center gap-2.5 rounded-2xl px-3.5 py-2.5 shadow-lift backdrop-blur",
            t.kind === "success" && "bg-sabz-800/95 text-cream-100",
            t.kind === "error" && "bg-rose-700/95 text-rose-50",
            t.kind === "info" && "bg-sabz-950/92 text-cream-100"
          )}
        >
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-xl",
              t.kind === "error" ? "bg-rose-500/30" : "bg-white/12"
            )}
          >
            {t.kind === "success" ? (
              <CheckIcon className="size-4" />
            ) : t.kind === "error" ? (
              <CloseIcon className="size-4" />
            ) : (
              <SparkIcon className="size-4" />
            )}
          </span>
          <p className="min-w-0 flex-1 text-[12.5px] font-semibold leading-6">{t.text}</p>
          <button
            onClick={() => dismissToast(t.id)}
            className="grid size-7 shrink-0 place-items-center rounded-xl text-cream-100/60 transition-colors hover:bg-white/10"
            aria-label="بستن پیام"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
