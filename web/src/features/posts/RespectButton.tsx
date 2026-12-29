import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Fist } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'
import { ACTION } from './action'
import { setRespect } from './functions'
import type { Post } from './types'

const SPARKS = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2
  const reach = 26 + (index % 4) * 9
  return [Math.round(Math.cos(angle) * reach), Math.round(Math.sin(angle) * reach)] as const
})

export function RespectButton({ post }: { post: Post }) {
  const { account, t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const [burst, setBurst] = useState(0)
  const respect = useMutation({
    mutationFn: async (active: boolean) => {
      const result = await setRespect({ data: { id: post.id, active } })
      if (!result.ok) throw new Error(result.error.code)
      return result.data
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['post', post.id] }),
        client.invalidateQueries({ queryKey: ['profile'] }),
        client.invalidateQueries({ queryKey: ['home'] }),
      ]),
  })
  const active = respect.isPending ? respect.variables : post.respected_by_me
  const count = post.respects_count + (Number(active) - Number(post.respected_by_me))
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={respect.isPending}
      onClick={() => {
        if (!account) return navigate({ to: '/login' })
        if (!post.respected_by_me) setBurst((count) => count + 1)
        respect.mutate(!post.respected_by_me)
      }}
      className={`relative ${ACTION} ${active ? 'bg-page text-glow' : 'bg-current/10 hover:bg-current/20'}`}
    >
      <Fist filled={active} />
      {burst > 0 &&
        SPARKS.map(([dx, dy], index) => (
          <i
            key={`${burst}-${index}`}
            className={`spark absolute top-1/2 left-6 size-1.5 ${index % 3 ? 'bg-glow' : 'bg-white'}`}
            style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px` }}
          />
        ))}
      <span className="sr-only">{t('post.respect')} </span>
      <span>{count}</span>
    </button>
  )
}
