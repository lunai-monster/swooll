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
  share: 'M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',
  join: 'M12 5v14M5 12h14',
}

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
