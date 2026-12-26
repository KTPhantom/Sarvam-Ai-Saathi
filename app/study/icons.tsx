const icon = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export const Mic = () => (
  <svg {...icon}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);

export const Camera = () => (
  <svg {...icon}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);

export const Stop = () => (
  <svg {...icon}>
    <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />
  </svg>
);

export const Speaker = ({ off = false }: { off?: boolean }) => (
  <svg {...icon}>
    <path d="M4 9h4l5-4v14l-5-4H4z" />
    <path d={off ? "m17 10 4 4m0-4-4 4" : "M17 9a4 4 0 0 1 0 6"} />
  </svg>
);

export const Check = () => (
  <svg {...icon}>
    <path d="m5 13 4 4L19 7" />
  </svg>
);
