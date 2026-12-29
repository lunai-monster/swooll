import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Fist } from '~/components/Icon'
import { Ticker } from '~/components/Ticker'
import { useSession } from '~/features/session/useSession'
import { ACTION } from './action'
import type { Post } from './types'
import { useRespect } from './useRespect'

const SPARKS = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2
  const reach = 26 + (index % 4) * 9
  return [Math.round(Math.cos(angle) * reach), Math.round(Math.sin(angle) * reach)] as const
})

export function RespectButton({ post }: { post: Post }) {
  const { account, t } = useSession()
  const navigate = useNavigate()
  const [burst, setBurst] = useState(0)
  const respect = useRespect(post.id)
  const active = post.respected_by_me
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => {
        if (!account) return navigate({ to: '/login' })
        if (!active) setBurst((count) => count + 1)
        respect(!active)
      }}
      className={`relative ${ACTION} ${active ? 'bg-page text-glow' : 'bg-current/10 hover:bg-current/20'}`}
    >
      <Fist key={burst} filled={active} className={burst > 0 ? 'punch size-6' : undefined} />
      {burst > 0 &&
        SPARKS.map(([dx, dy], index) => (
          <i
            key={`${burst}-${index}`}
            className={`spark absolute top-1/2 left-6 size-1.5 ${index % 3 ? 'bg-glow' : 'bg-white'}`}
            style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px` }}
          />
        ))}
      <span className="sr-only">{t('post.respect')} </span>
      <Ticker value={post.respects_count} />
    </button>
  )
}
