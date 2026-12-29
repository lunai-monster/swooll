import { type RefObject, useEffect } from 'react'

const SLACK = 32

export function useDismiss(panel: RefObject<HTMLElement | null>, open: boolean) {
  useEffect(() => {
    if (!open) return
    const top = window.scrollY
    const width = window.innerWidth
    const close = () => panel.current?.hidePopover()
    const scroll = () => Math.abs(window.scrollY - top) > SLACK && close()
    const resize = () => window.innerWidth !== width && close()
    window.addEventListener('scroll', scroll)
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', resize)
    }
  }, [open, panel])
}
