import { type RefObject, useLayoutEffect } from 'react'
import { play } from './play'

export function useBirth(card: RefObject<HTMLElement | null>, id: string, still = false) {
  useLayoutEffect(() => {
    if (card.current) play(card.current, id, still)
  }, [id])
}
