// Leash mark: an "L" that ends in a ring, the ring on a leash.
export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="tile">
      <rect width="32" height="32" rx="8" fill="#111110" />
      <path d="M9.5 7V20.5H18" stroke="#ffffff" strokeWidth="3" strokeLinecap="square" />
      <circle cx="22" cy="20.5" r="3.8" stroke="#c6ff3a" strokeWidth="3" />
    </svg>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className={`logo ${dark ? "logo-dark" : ""}`}>
      <Mark />
      <span>Leash</span>
    </span>
  );
}
