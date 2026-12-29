import type { ReactNode, Ref } from 'react'

export function Slide({ ref, children, className = '', morph }: { ref?: Ref<HTMLLIElement>; children: ReactNode; className?: string; morph?: string }) {
  return (
    <li
      ref={ref}
      data-morph={morph}
      className={`relative isolate flex h-[calc(100dvh-3.5rem)] snap-start snap-always flex-col overflow-hidden px-4 pt-20 pb-5 md:h-dvh md:px-8 md:pb-8 ${className}`}
    >
      {children}
    </li>
  )
}
