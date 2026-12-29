const HOOK = 'M-38.91 -79.65L3.15 -88.59A21.5 21.5 0 0 1 12.09 -46.53L-29.97 -37.59A21.5 21.5 0 0 0 -21.03 4.47L21.03 -4.47A21.5 21.5 0 0 1 29.97 37.59L-12.09 46.53A64.5 64.5 0 0 1 -38.91 -79.65Z'
const BACK = 'M-17.88 -84.12L34.69 -95.3A32.25 32.25 0 0 1 48.1 -32.21L-4.47 -21.03Z'
const PIXELS =
  'M-76.8 -19.2h9.6v9.6h-9.6zM-57.6 -19.2h9.6v9.6h-9.6zM-86.4 -9.6h9.6v9.6h-9.6zM-76.8 0h9.6v9.6h-9.6zM-38.4 0h9.6v9.6h-9.6zM-86.4 9.6h9.6v9.6h-9.6zM-67.2 9.6h9.6v9.6h-9.6zM-76.8 19.2h9.6v9.6h-9.6zM-57.6 19.2h9.6v9.6h-9.6zM-38.4 19.2h9.6v9.6h-9.6zM-19.2 19.2h9.6v9.6h-9.6zM-67.2 28.8h9.6v9.6h-9.6zM-48 28.8h9.6v9.6h-9.6zM-38.4 38.4h9.6v9.6h-9.6zM-19.2 38.4h9.6v9.6h-9.6zM0 38.4h9.6v9.6h-9.6z'

function Hook({ className, pixels, turn }: { className: string; pixels: string; turn: number }) {
  return (
    <g transform={`rotate(${turn})`}>
      <path d={HOOK} className={className} />
      <path d={PIXELS} clipPath="url(#logo-hook)" className={pixels} />
    </g>
  )
}

export function Logo() {
  return (
    <svg viewBox="-98 -98 196 196" className="logo size-11" aria-hidden="true">
      <clipPath id="logo-hook">
        <path d={HOOK} />
      </clipPath>
      <g className="fill-volt">
        <path d={BACK} />
        <path d={BACK} transform="rotate(180)" />
      </g>
      <Hook className="fill-current" pixels="fill-glow" turn={0} />
      <Hook className="fill-glow" pixels="fill-volt" turn={180} />
    </svg>
  )
}
