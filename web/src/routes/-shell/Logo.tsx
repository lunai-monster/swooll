const HOOK = 'M-43.17 -84.27L5.16 -94.54A17.29 17.29 0 0 1 12.35 -60.71L-35.98 -50.44A32.11 32.11 0 0 0 -22.62 12.39L25.7 2.11A17.29 17.29 0 0 1 32.9 35.94L-15.43 46.21A66.7 66.7 0 0 1 -43.17 -84.27Z'
const DOTS =
  'M-94.27 -17.47h6.14v6.14h-6.14zM-75.07 -17.47h6.14v6.14h-6.14zM-84.67 -7.87h6.14v6.14h-6.14zM-75.07 1.73h6.14v6.14h-6.14zM-84.67 11.33h6.14v6.14h-6.14zM-65.47 11.33h6.14v6.14h-6.14zM-75.07 20.93h6.14v6.14h-6.14zM-55.87 20.93h6.14v6.14h-6.14zM-36.67 20.93h6.14v6.14h-6.14zM-17.47 20.93h6.14v6.14h-6.14zM-65.47 30.53h6.14v6.14h-6.14zM-46.27 30.53h6.14v6.14h-6.14zM-27.07 30.53h6.14v6.14h-6.14zM-36.67 40.13h6.14v6.14h-6.14z'

function Hook({ className, turn }: { className: string; turn: number }) {
  return (
    <g transform={`rotate(${turn})`}>
      <path d={HOOK} className={className} />
      <path d={DOTS} className="fill-volt" />
    </g>
  )
}

export function Logo() {
  return (
    <svg viewBox="-98 -98 196 196" className="logo size-11" aria-hidden="true">
      <Hook className="fill-current" turn={0} />
      <Hook className="fill-glow" turn={180} />
    </svg>
  )
}
