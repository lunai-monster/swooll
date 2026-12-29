import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Fist } from '~/components/Icon'
import { Ticker } from '~/components/Ticker'
import { homesKey } from '~/features/feed/keys'
import { profilesKey } from '~/features/people/keys'
import { useSession } from '~/features/session/useSession'
import { useToggle } from '~/lib/useToggle'
import { ACTION } from './action'
import { postKey } from './keys'
import { setRespect } from './posts.functions'
import type { Post } from './types'

const SPARKS = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2
  const reach = 26 + (index % 4) * 9
  return [Math.round(Math.cos(angle) * reach), Math.round(Math.sin(angle) * reach)] as const
})

export function RespectButton({ post }: { post: Post }) {
  const { account, t } = useSession()
  const navigate = useNavigate()
  const [burst, setBurst] = useState(0)
  const respect = useToggle(post.respected_by_me, (active) => setRespect({ data: { id: post.id, active } }), [
    postKey(post.id),
    profilesKey,
    homesKey,
  ])
  const count = post.respects_count + (Number(respect.active) - Number(post.respected_by_me))
  return (
    <button
      type="button"
      aria-pressed={respect.active}
      disabled={respect.pending}
      onClick={() => {
        if (!account) return navigate({ to: '/login' })
        if (!post.respected_by_me) setBurst((count) => count + 1)
        respect.toggle()
      }}
      className={`relative ${ACTION} ${respect.active ? 'bg-page text-glow' : 'bg-current/10 hover:bg-current/20'}`}
    >
      <Fist key={burst} filled={respect.active} className={burst > 0 ? 'punch size-6' : undefined} />
      {burst > 0 &&
        SPARKS.map(([dx, dy], index) => (
          <i
            key={`${burst}-${index}`}
            className={`spark absolute top-1/2 left-6 size-1.5 ${index % 3 ? 'bg-glow' : 'bg-white'}`}
            style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px` }}
          />
        ))}
      <span className="sr-only">{t('post.respect')} </span>
      <Ticker value={count} />
    </button>
  )
}
