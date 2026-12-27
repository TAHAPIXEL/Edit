import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

const base = (props: P) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  ...props,
});

/* ---------- آیکون‌های نماز ---------- */

export const FajrIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3v3" />
    <path d="M5.2 6.2l1.7 1.7M18.8 6.2l-1.7 1.7" />
    <path d="M2 18h20" />
    <path d="M6 18a6 6 0 0112 0" />
    <path d="M2 14h3M19 14h3" />
  </svg>
);

export const ZuhrIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="11" r="4" />
    <path d="M12 2v2M12 18v2M4 11H2M22 11h-2M5.6 5.6L4.2 4.2M18.4 5.6l1.4-1.4M2 21h20" />
  </svg>
);

export const AsrIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="8" cy="12" r="3.6" />
    <path d="M8 4.5v1.6M2.5 12H1M4.2 6.4L3.1 5.3" />
    <path d="M11.6 12H14" />
    <path d="M14 18l4-9 4 9" />
    <path d="M15.6 15h4.8" />
  </svg>
);

export const MaghribIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 17a5 5 0 0110 0" />
    <path d="M2 17h3M19 17h3M6 10.5l1.5 1.5M18 10.5L16.5 12M12 8v3" />
    <path d="M2 21h20" />
  </svg>
);

export const IshaIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M18.5 14.5A6.5 6.5 0 1112 5a5.2 5.2 0 006.5 9.5z" />
    <path d="M16.2 4.2l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z" />
  </svg>
);

export const PrayerIcon = {
  fajr: FajrIcon,
  zuhr: ZuhrIcon,
  asr: AsrIcon,
  maghrib: MaghribIcon,
  isha: IshaIcon,
} as const;

/* ---------- آیکون‌های عمومی ---------- */

export const CheckIcon = (p: P) => (
  <svg {...base(p)} strokeWidth={2.6}>
    <path d="M4.5 12.5l5 5 10-11" />
  </svg>
);

export const ChevronRight = (p: P) => (
  <svg {...base(p)} strokeWidth={2}>
    <path d="M9 6l6 6-6 6" />
  </svg>
);

export const ChevronLeft = (p: P) => (
  <svg {...base(p)} strokeWidth={2}>
    <path d="M15 6l-6 6 6 6" />
  </svg>
);

export const HomeIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 10.5L12 3.5l8.5 7" />
    <path d="M5.5 9.6V20h13V9.6" />
    <path d="M10 20v-5h4v5" />
  </svg>
);

export const CalendarIcon = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="5" width="17" height="16" rx="3" />
    <path d="M8 3v4M16 3v4M3.5 10h17" />
  </svg>
);

export const ChartIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
);

export const HistoryIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M3.5 12a8.5 8.5 0 108.5-8.5A8.5 8.5 0 005.5 7.3" />
    <path d="M3.5 3.5v4h4" />
    <path d="M12 8v4.4l3 1.8" />
  </svg>
);

export const SettingsIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.5v2.2M12 19.3v2.2M4.2 7l1.9 1.1M17.9 15.9l1.9 1.1M4.2 17l1.9-1.1M17.9 8.1l1.9-1.1" />
  </svg>
);

export const MoonIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z" />
  </svg>
);

export const SunIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
  </svg>
);

export const NoteIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 4.5h14v15H5z" />
    <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4" />
  </svg>
);

export const ClockIcon = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

export const DownloadIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5v11M7.5 10.5L12 15l4.5-4.5" />
    <path d="M4.5 19.5h15" />
  </svg>
);

export const UploadIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 15.5v-11M7.5 8.5L12 4l4.5 4.5" />
    <path d="M4.5 19.5h15" />
  </svg>
);

export const TrashIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />
    <path d="M10.5 11v5.5M13.5 11v5.5" />
  </svg>
);

export const BellIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M18 16V11a6 6 0 10-12 0v5l-1.5 2.5h15z" />
    <path d="M10 19.5a2 2 0 004 0" />
  </svg>
);

export const SparkIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
    <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
  </svg>
);

export const CloseIcon = (p: P) => (
  <svg {...base(p)} strokeWidth={2}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const FlameIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3c2.5 3 5.5 5.2 5.5 9a5.5 5.5 0 11-11 0c0-1.6.6-2.9 1.6-4.2.4 1.2 1.2 2 2.4 2.3-.4-2.7.2-5 1.5-7.1z" />
  </svg>
);

export const MosqueIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 20V12M20 20v-8" />
    <path d="M6.5 12V8.5C6.5 6 9 4.5 12 3c3 1.5 5.5 3 5.5 5.5V12" />
    <path d="M2.5 20h19" />
    <path d="M10 20v-4a2 2 0 014 0v4" />
    <path d="M12 3V1.8" />
  </svg>
);

export const ListIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
  </svg>
);

export const PencilIcon = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 20l1-4 11-11 3 3-11 11z" />
    <path d="M14.5 6.5l3 3" />
  </svg>
);
