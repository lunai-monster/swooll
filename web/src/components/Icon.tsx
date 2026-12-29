const PATHS = {
  home: 'M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z',
  explore: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.8-12.8-2.3 5.3-5.3 2.3 2.3-5.3z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8c.8-3.6 3.8-5.5 7.5-5.5s6.700 1.900 7.500 5.500',
  login: 'M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l4 4-4 4M14 12H4',
  logout: 'M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M16 8l4 4-4 4M20 12H10',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3.500 12h17M12 3c2.500 2.600 3.600 5.600 3.600 9s-1.100 6.400-3.600 9c-2.500-2.600-3.600-5.600-3.600-9S9.500 5.600 12 3Z',
  comment: 'M20.500 12a8.500 8.500 0 1 0-3.600 6.900l3.600 1.100-1.100-3.400a8.400 8.400 0 0 0 1.100-4.600Z',
  bell: 'M6 16.500V11a6 6 0 1 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4',
  photo: 'M4 6h16v12H4zM4 15.500l4.500-4 4 3.500 2.500-2 5 4M15.500 9.500h.01',
  close: 'M6 6l12 12M18 6 6 18',
  back: 'M19 12H5M11 6l-6 6 6 6',
  gym: 'M3 12h18M6 7v10M9 5v14M15 5v14M18 7v10',
  list: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  line: 'M7 3.500h10v7H7zM7 13.500h10v7H7z',
  check: 'M5 12.500l4.500 4.500L19 7.500',
  stage: 'M4.500 7.500h15v9h-15zM8 3.500h8M8 20.500h8',
  down: 'M6 9.5l6 6 6-6',
  up: 'M12 19V5M6 11l6-6 6 6',
  bold: 'M7 4.500h6a3.700 3.700 0 0 1 0 7.500H7zM7 12h7a3.800 3.800 0 0 1 0 7.500H7z',
  italic: 'M10 4.500h7M7 19.500h7M13.500 4.500l-3 15',
  mark: 'M4 20.500h16M8.500 13.500l7-9 4 3.200-7 8.800H8.500zM8.500 13.500v3',
  title: 'M6 5v14M18 5v14M6 12h12',
  bullets: 'M9.500 6H20M9.500 12H20M9.500 18H20M4.500 6h.01M4.500 12h.01M4.500 18h.01',
  quote: 'M5 5v14M10 8h9M10 12h9M10 16h5',
  paragraph: 'M5 6h14M12 6v13',
  heading: 'M5 7v11M14 7v11M5 12.500h9M18.500 12v6',
  number: 'M10 6h10M10 12h10M10 18h10M4.500 4.500 5.500 4v4M4 14.500h2.500M4 16.500h2.500v3H4',
  todo: 'M5 5h14v14H5zM8.500 12l2.500 2.500 4.500-5',
  divider: 'M4 12h16M7 7h10M7 17h10',
  more: 'M4.750 12a.75.75 0 1 0 1.500 0a.75.75 0 1 0-1.500 0M11.250 12a.75.75 0 1 0 1.500 0a.75.75 0 1 0-1.500 0M17.750 12a.75.75 0 1 0 1.500 0a.75.75 0 1 0-1.500 0',
  pencil: 'M4.500 19.500l.9-4.200L16 4.700a1.800 1.800 0 0 1 2.600 0l.7.7a1.800 1.800 0 0 1 0 2.600L8.700 18.600zM14 6.700l3.300 3.300',
  trash: 'M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10.200 10.800v5M13.800 10.800v5',
  link: 'M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1',
  flag: 'M5.500 21V4M5.500 4.500h12.500l-2.500 4.250 2.500 4.250H5.500',
  ban: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM5.700 5.700l12.600 12.600',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  people: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 19.500c.7-3.200 3.200-5 6.500-5s5.800 1.800 6.500 5M15.500 5a3.300 3.300 0 0 1 0 6.200M18 14.800c1.900.7 3.100 2.400 3.500 4.700',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',
  join: 'M12 5v14M5 12h14',
  circles: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 3.200h.01M19.600 7.600h.01M19.600 16.400h.01M12 20.800h.01M4.400 16.400h.01M4.400 7.600h.01',
  reply: 'M9.500 6 4 11.500 9.500 17M4 11.500h9a7 7 0 0 1 7 7',
  smile: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.500 14.500c1.800 2.300 5.200 2.300 7 0M9 9.500v.01M15 9.500v.01',
  letters: 'M3.500 18 8 6l4.500 12M5 14h6M20 11v7M20 14.500a2.800 3.200 0 1 1-5.600 0 2.800 3.200 0 0 1 5.600 0Z',
  poll: 'M5 20V11M12 20V4M19 20v-6',
  find: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM20 20l-4.800-4.800',
  timer: 'M12 21a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15ZM12 13.500V10M9.500 3h5M18 6.500l1.500 1.500',
  sprout: 'M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6ZM12 14.500c0-3.500 2.500-5.500 7-5.500 0 4-3 5.500-7 5.500M7 20h10',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 12h.01',
  bowl: 'M4 12h16a8 8 0 0 1-16 0ZM9 20.500h6M9.500 8.500c-1-1.500 1-2.500 0-4M14.500 8.500c-1-1.500 1-2.500 0-4',
  moon: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z',
  rise: 'M4 20h16M5 15l4.500-5 4 3L19 6M15 6h4v4',
  bag: 'M5 9h14l1 11H4zM9 9V7a3 3 0 0 1 6 0v2',
  pin: 'M12 15v6M8 4h8l-1 6 3 3.500V15H6v-1.500L9 10z',
  branch: 'M7 4v9a4 4 0 0 0 4 4h7M14.500 13.500 18 17l-3.500 3.500M7 4 4 7M7 4l3 3',
}

export const maskOf = (name: keyof typeof PATHS) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="1 1 22 22" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${PATHS[name]}"/></svg>`)}")`

export function Icon({ name, className = 'size-6' }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg
      data-icon={name}
      viewBox="0 0 24 24"
      className={`${className} shrink-0`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} pathLength={name === 'check' ? 1 : undefined} />
    </svg>
  )
}

export function Fist({ filled, className = 'size-6' }: { filled: boolean; className?: string }) {
  return (
    <svg data-icon="fist" viewBox="0 0 24 24" className={`${className} shrink-0`} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <g fill={filled ? 'currentColor' : 'none'} stroke="currentColor">
        <path d="M4 11v3.500a6 6 0 0 0 6 6h4a6 6 0 0 0 6-6V8.500a2 2 0 0 0-4 0V6a2 2 0 0 0-4 0V5.500a2 2 0 0 0-4 0V8a2 2 0 0 0-4 0z" />
      </g>
      <path
        d="M8 8v3.500M12 6v5.500M16 8.500v3M4.200 11.500h8a2.200 2.200 0 0 1 0 4.400H9.500"
        fill="none"
        stroke={filled ? 'var(--color-page)' : 'currentColor'}
      />
    </svg>
  )
}
