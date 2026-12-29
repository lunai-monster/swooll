const HOOK = 'M-37.73 -88.36L11.92 -95.34A17.55 17.55 0 0 1 16.8 -60.59L-32.85 -53.61A32.59 32.59 0 0 0 -23.78 10.94L25.87 3.96A17.55 17.55 0 0 1 30.76 38.71L-18.89 45.69A67.69 67.69 0 0 1 -37.73 -88.36Z'
const DOTS =
  'M-75.07 -36.67h6.14v6.14h-6.14zM-94.27 -17.47h6.14v6.14h-6.14zM-75.07 -17.47h6.14v6.14h-6.14zM-84.67 -7.87h6.14v6.14h-6.14zM-75.07 1.73h6.14v6.14h-6.14zM-65.47 11.33h6.14v6.14h-6.14zM-75.07 20.93h6.14v6.14h-6.14zM-55.87 20.93h6.14v6.14h-6.14zM-36.67 20.93h6.14v6.14h-6.14zM-17.47 20.93h6.14v6.14h-6.14zM-46.27 30.53h6.14v6.14h-6.14zM-27.07 30.53h6.14v6.14h-6.14z'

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
    <svg viewBox="-96 -96 192 192" className="logo size-11" aria-hidden="true">
      <Hook className="fill-current" turn={0} />
      <Hook className="fill-glow" turn={180} />
    </svg>
  )
}
