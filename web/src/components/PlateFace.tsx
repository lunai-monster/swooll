export function PlateFace({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true">
      <defs>
        <path id="plate-top" d="M 72 200 A 128 128 0 0 1 328 200" />
        <path id="plate-bottom" d="M 56 200 A 144 144 0 0 0 344 200" />
        <linearGradient id="plate-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <circle cx="200" cy="200" r="198" fill="var(--color-red)" />
      <circle cx="200" cy="200" r="186" fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="3" />
      <circle cx="200" cy="200" r="102" fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="3" />
      <circle cx="200" cy="200" r="198" fill="url(#plate-sheen)" />
      <g fill="#fff" fontFamily="Anton" fontSize="50">
        <text textAnchor="middle" letterSpacing="4">
          <textPath href="#plate-top" startOffset="50%">SWOOLL</textPath>
        </text>
        <text textAnchor="middle" letterSpacing="4" fontSize="38">
          <textPath href="#plate-bottom" startOffset="50%">25 KG</textPath>
        </text>
      </g>
      <circle cx="200" cy="200" r="62" fill="#aeb5bc" />
      <circle cx="200" cy="200" r="62" fill="url(#plate-sheen)" />
      <circle cx="200" cy="200" r="30" fill="var(--color-ink)" />
    </svg>
  )
}
