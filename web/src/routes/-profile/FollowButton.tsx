import { Link, useNavigate } from '@tanstack/react-router'
import { homesKey } from '~/features/feed/keys'
import { profileKey } from '~/features/people/keys'
import { setFollow } from '~/features/people/people.functions'
import type { Profile } from '~/features/people/types'
import { useSession } from '~/features/session/useSession'
import { useToggle } from '~/lib/useToggle'

export function FollowButton({ profile }: { profile: Profile }) {
  const { account, t } = useSession()
  const navigate = useNavigate()
  const follow = useToggle(profile.followed_by_me, (active) => setFollow({ data: { id: profile.username, active } }), [
    profileKey(profile.username),
    homesKey,
  ])
  if (account?.id === profile.id)
    return (
      <Link to="/settings" className="btn btn-white">
        {t('settings.edit')}
      </Link>
    )
  return (
    <button
      type="button"
      aria-pressed={follow.active}
      disabled={follow.pending}
      onClick={() => (account ? follow.toggle() : navigate({ to: '/login' }))}
      className={`btn ${follow.active ? 'bg-page/80 hover:bg-page' : 'btn-white'}`}
    >
      {follow.active ? t('profile.following') : t('profile.follow')}
    </button>
  )
}
