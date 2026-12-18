// MSKM mark: two exchange arrows forming a coin, navy and gold.
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="mskm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd54a" />
          <stop offset="1" stopColor="#e9a400" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill="#0b1b4d" />
      <path d="M13 21a11.5 11.5 0 0 1 20.5-5.5" fill="none" stroke="url(#mskm-g)" strokeWidth="4" strokeLinecap="round" />
      <path d="M35 10v7h-7" fill="none" stroke="url(#mskm-g)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M35 27a11.5 11.5 0 0 1-20.5 5.5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M13 38v-7h7" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ name, light = false }: { name: string; light?: boolean }) {
  return (
    <span className={`logo ${light ? "logo-light" : ""}`}>
      <LogoMark />
      <span className="logo-text">
        <strong>{name}</strong>
        <small>Money Changer</small>
      </span>
    </span>
  );
}
