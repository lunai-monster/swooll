import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/dither/Dither'
import { profileQuery } from '~/features/people/queries'
import type { Account } from '~/features/session/types'
import { useSession } from '~/features/session/useSession'
import { Figure } from '~/features/workouts/Figure'
import { number } from '~/lib/format'

export function Me({ account }: { account: Account }) {
  const { t, locale } = useSession()
  const { data } = useQuery(profileQuery(account.username))
  return (
    <Link to="/@{$username}" params={{ username: account.username }} className="tone-volt relative isolate flex min-h-80 flex-1 flex-col overflow-hidden rounded-3xl p-7">
      <Dither frame="portrait" kind="ridge" seed={account.id} level={0.75} clear="top bottom" bright moving className="absolute inset-0 -z-10" />
      <Avatar person={account} className="size-20 text-3xl" />
      <span className="title mt-auto block truncate pb-[0.1em] text-4xl">{account.name}</span>
      <span className="block truncate opacity-80">@{account.username}</span>
      <span className="mt-5 flex min-h-13 gap-8">
        {data && (
          <>
            <Figure
              value={number(data.profile.followers_count, locale)}
              label={t('profile.followers', { count: data.profile.followers_count })}
            />
            <Figure value={number(data.profile.following_count, locale)} label={t('profile.followingCount')} />
          </>
        )}
      </span>
    </Link>
  )
}
