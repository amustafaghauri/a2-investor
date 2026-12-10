/** Geometric "A2" brand mark — an inline SVG so it stays crisp in PNG exports. */
export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="46"
        height="46"
        rx="13"
        fill="#11141B"
        stroke="#242A38"
        strokeWidth="1"
      />
      <path
        d="M10.5 34.5 L19 13.5 L23.5 23"
        stroke="#00E676"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 26.5 H24"
        stroke="#00E676"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M28 19 C28 14.6 31 12.4 34 12.4 C37.2 12.4 39.5 14.9 39.5 17.9 C39.5 22.4 30 25.4 28 33 H39.8"
        stroke="#F8FAFC"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Full lockup used in the exported video graphics. */
export function BrandLockup({ scale = 1 }: { scale?: number }) {
  return (
    <div className="flex items-center gap-3">
      <BrandMark size={34 * scale} />
      <div>
        <div
          className="font-bold uppercase leading-none text-ink"
          style={{ fontSize: 15 * scale, letterSpacing: `${0.18 * scale}em` }}
        >
          The A2 Investor
        </div>
        <div
          className="mt-1 font-semibold uppercase leading-none text-mint"
          style={{ fontSize: 8.5 * scale, letterSpacing: `${0.28 * scale}em` }}
        >
          PSX Thematic Index Studio
        </div>
      </div>
    </div>
  );
}