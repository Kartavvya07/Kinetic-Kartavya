import type { ReactNode } from "react";

// Original Kynetic outlines: one 24px grid, rounded terminals, and an inset
// drawing area so small navigation glyphs and larger empty states share a weight.
const glyphs = {
  agent: (
    <>
      <rect x="4" y="7" width="16" height="13" rx="5" />
      <path d="M12 7V4m-2 0h4M1.75 12v3m20.5-3v3M9 16h6" />
      <path d="M8.5 11.5v1m7-1v1" strokeWidth="2.5" />
    </>
  ),
  today: (
    <>
      <path d="M4 16.5h16M6.5 13a5.5 5.5 0 0 1 11 0M12 2.5V5M4.6 5.6l1.7 1.7m11.4 0 1.7-1.7M2.5 11H4m16 0h1.5M8 20h8" />
    </>
  ),
  project: (
    <>
      <path d="M3 8V6a2.5 2.5 0 0 1 2.5-2.5h3.2a2 2 0 0 1 1.4.6l1.8 1.8a2 2 0 0 0 1.4.6h5.2A2.5 2.5 0 0 1 21 9v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18Z" />
      <path d="m9 11-2.5 2.5L9 16m6-5 2.5 2.5L15 16" />
    </>
  ),
  goal: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  roadmap: (
    <>
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M8.5 18H16a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h7.5" />
    </>
  ),
  skills: (
    <>
      <circle cx="12" cy="12" r="3" />
      <circle cx="5" cy="5" r="2" />
      <circle cx="19" cy="5" r="2" />
      <circle cx="5" cy="19" r="2" />
      <circle cx="19" cy="19" r="2" />
      <path d="m6.5 6.5 3.3 3.3m4.4 4.4 3.3 3.3m-11 0 3.3-3.3m4.4-4.4 3.3-3.3" />
    </>
  ),
  quiz: (
    <>
      <path d="M8 4.5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-13a2 2 0 0 0-2-2h-2" />
      <rect x="8" y="2.5" width="8" height="4" rx="1.5" />
      <path d="m7.5 11 1.3 1.3 2.2-2.6M14 11h2.5m-9 6 1.3 1.3 2.2-2.6M14 17h2.5" />
    </>
  ),
  interview: (
    <>
      <path d="M14 14H8l-4.5 3v-3A2.5 2.5 0 0 1 2 11.7V5.5A2.5 2.5 0 0 1 4.5 3h10A2.5 2.5 0 0 1 17 5.5V11a3 3 0 0 1-3 3Z" />
      <path d="M8 17v1a2 2 0 0 0 2 2h6l4.5 2v-3A2.5 2.5 0 0 0 22 16.7V11a2 2 0 0 0-2-2M6.5 7.5h6M6.5 10.5H10" />
    </>
  ),
  bookmark: (
    <>
      <path d="M7 3.5h10A2.5 2.5 0 0 1 19.5 6v15L12 16.5 4.5 21V6A2.5 2.5 0 0 1 7 3.5Z" />
      <path d="M8.5 7.5h7M8.5 11h4" />
    </>
  ),
  profile: (
    <>
      <rect x="3" y="3.5" width="18" height="17" rx="3" />
      <circle cx="8.5" cy="9" r="2" />
      <path d="M5.5 16v-.5a3 3 0 0 1 6 0v.5M15 8h3m-3 4h3m-3 4h2" />
    </>
  ),
  history: (
    <>
      <path d="M3.5 9a9 9 0 1 1 .6 7M3 3.5V9h5.5M12 7v5l3.5 2" />
    </>
  ),
  send: <path d="M12 20V4m-6 6 6-6 6 6" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  spark: (
    <>
      <path d="M10 3.5c1.1 5.1 2.4 6.4 7.5 7.5-5.1 1.1-6.4 2.4-7.5 7.5C8.9 13.4 7.6 12.1 2.5 11 7.6 9.9 8.9 8.6 10 3.5Z" />
      <path d="M19 2.5v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5" />
    </>
  ),
  chart: (
    <>
      <path d="M3.5 3.5v15a2 2 0 0 0 2 2h15M8 16v-4m5 4V6m5 10V9" />
    </>
  ),
  activity: (
    <>
      <path d="M7.5 5h13m-13 7h13m-13 7h9" />
      <circle cx="3.5" cy="5" r=".75" fill="currentColor" stroke="none" />
      <circle cx="3.5" cy="12" r=".75" fill="currentColor" stroke="none" />
      <circle cx="3.5" cy="19" r=".75" fill="currentColor" stroke="none" />
    </>
  ),
  alert: (
    <>
      <path d="m13.7 4.5 7.6 13.2a2 2 0 0 1-1.7 3H4.4a2 2 0 0 1-1.7-3l7.6-13.2a2 2 0 0 1 3.4 0ZM12 9v4" />
      <circle cx="12" cy="16.5" r=".85" fill="currentColor" stroke="none" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M11 11h1v5h1" />
      <circle cx="12" cy="7.5" r=".85" fill="currentColor" stroke="none" />
    </>
  ),
  folder: (
    <path d="M3 8V6a2.5 2.5 0 0 1 2.5-2.5h3.2a2 2 0 0 1 1.4.6l1.8 1.8a2 2 0 0 0 1.4.6h5.2A2.5 2.5 0 0 1 21 9v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18V8h18" />
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M7.5 2.5v5m9-5v5M3 10h18m-13 4h3v3H8Z" />
    </>
  ),
  book: (
    <>
      <path d="M12 6v14.5c-2.4-1.7-5.8-2.2-9-1V4.5c3.2-1.2 6.6-.7 9 1.5Zm0 0c2.4-2.2 5.8-2.7 9-1.5v15c-3.2-1.2-6.6-.7-9 1M6.5 8.5l2 .5m6.5 0 2.5-.5" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="3" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12.5c5.6 3 12.4 3 18 0M10 14v2h4v-2" />
    </>
  ),
  code: <path d="m7.5 7-5 5 5 5m9-10 5 5-5 5M14 3.5l-4 17" />,
  settings: (
    <>
      <path d="m9.5 3-.6 2.5-2 .9-2.3-.7-2 3.6L4.4 11v2l-1.8 1.7 2 3.6 2.3-.7 2 .9.6 2.5h5l.6-2.5 2-.9 2.3.7 2-3.6-1.8-1.7v-2l1.8-1.7-2-3.6-2.3.7-2-.9-.6-2.5Z" />
      <circle cx="12" cy="12" r="3.25" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M4.5 12h15m-5.5-5.5 5.5 5.5-5.5 5.5" />,
  back: <path d="M19.5 12h-15M10 6.5 4.5 12l5.5 5.5" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  list: (
    <>
      <path d="M9 5.5h11m-11 6h11m-11 6h11" />
      <rect x="3" y="4.5" width="2" height="2" rx=".5" />
      <rect x="3" y="10.5" width="2" height="2" rx=".5" />
      <rect x="3" y="16.5" width="2" height="2" rx=".5" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.75" />
      <rect x="14" y="3.5" width="6.5" height="6.5" rx="1.75" />
      <rect x="3.5" y="14" width="6.5" height="6.5" rx="1.75" />
      <rect x="14" y="14" width="6.5" height="6.5" rx="1.75" />
    </>
  ),
  git: (
    <>
      <circle cx="6" cy="5" r="2.5" />
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M6 7.5v9M18 8.5v1a5 5 0 0 1-5 5h-2a5 5 0 0 0-5 4" />
    </>
  ),
  file: (
    <>
      <path d="M13.5 3H7a2.5 2.5 0 0 0-2.5 2.5v13A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5V9l-6-6Zm0 0v4A2 2 0 0 0 15.5 9h4M8.5 13h7m-7 4h4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  check: <path d="m5 12 4.5 4.5L19 7" />,
  circle: <circle cx="12" cy="12" r="8.5" />,
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="11" rx="3" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
    </>
  ),
  chevron: <path d="m6.5 9.5 5.5 5 5.5-5" />,
  up: <path d="m6.5 14.5 5.5-5 5.5 5" />,
  external: (
    <>
      <path d="M14 3.5h6.5V10m0-6.5L11 13M10 5H6a2.5 2.5 0 0 0-2.5 2.5v10A2.5 2.5 0 0 0 6 20h10a2.5 2.5 0 0 0 2.5-2.5v-4" />
    </>
  ),
  terminal: (
    <>
      <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
      <path d="m6.5 9 3 3-3 3m6.5 0h4.5" />
    </>
  ),
  shield: (
    <>
      <path d="m12 2.5 8.5 3v6c0 4.5-4.2 8-8.5 10-4.3-2-8.5-5.5-8.5-10v-6Z" />
      <path d="m8.5 11.5 2.5 2.5 4.5-5" />
    </>
  ),
  edit: (
    <>
      <path d="m14 5 5 5M4 20l5-1 11-11a2.1 2.1 0 0 0 0-3l-2-2a2.1 2.1 0 0 0-3 0L4 14Z" />
    </>
  ),
  dots: (
    <>
      <circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  checklist: (
    <>
      <path d="m3 6 1.5 1.5L7 4.5M10.5 6h10M3 12l1.5 1.5L7 10.5m3.5 1.5h10M3 18l1.5 1.5L7 16.5m3.5 1.5h10" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7.5" r="4" />
      <path d="M4.5 21v-1a7.5 7.5 0 0 1 15 0v1" />
    </>
  ),
  chat: (
    <>
      <path d="M8 19 3 21v-5.5a4 4 0 0 1-1-2.7V7a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8Z" />
      <path d="M7 8.5h10M7 13h6" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Zm-8.5 9.5L12 17l8.5-4.5m-17 4L12 21l8.5-4.5" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof glyphs;

export function Icon({ name, size = 21 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      style={{ flexShrink: 0 }}
    >
      {glyphs[name]}
    </svg>
  );
}
