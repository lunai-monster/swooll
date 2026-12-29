import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { setFollow } from '~/features/people/functions'
import type { Profile } from '~/features/people/types'
import { useSession } from '~/features/session/useSession'

export function FollowButton({ profile }: { profile: Profile }) {
  const { account, t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const follow = useMutation({
    mutationFn: async (active: boolean) => {
      const result = await setFollow({ data: { id: profile.username, active } })
      if (!result.ok) throw new Error(result.error.code)
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['profile', profile.username] }),
        client.invalidateQueries({ queryKey: ['home'] }),
      ]),
  })
  if (account?.id === profile.id)
    return (
      <Link to="/settings" className="btn btn-white">
        {t('settings.edit')}
      </Link>
    )
  const active = follow.isPending ? follow.variables : profile.followed_by_me
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={follow.isPending}
      onClick={() => (account ? follow.mutate(!profile.followed_by_me) : navigate({ to: '/login' }))}
      className={`btn ${active ? 'bg-page/80 hover:bg-page' : 'btn-white'}`}
    >
      {active ? t('profile.following') : t('profile.follow')}
    </button>
  )
}
