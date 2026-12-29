const ARC = 'M84-22A82 82 0 0 0-79.5-13C-79.5 1-72 10-57 11L-25.2 13A38 38 0 1 1 39.4-22Z'

export function Logo() {
  return (
    <svg
      viewBox="-98 -98 196 196"
      className="size-11 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:rotate-180"
      aria-hidden="true"
    >
      <path fill="currentColor" d={ARC} />
      <path transform="rotate(180)" d={ARC} className="fill-glow" />
    </svg>
  )
}
