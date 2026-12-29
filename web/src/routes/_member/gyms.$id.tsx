import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/dither/Dither'
import { FormError } from '~/components/form/FormError'
import { byActivity, placeOf } from '~/features/gyms/gyms'
import { setCheckin } from '~/features/gyms/gyms.functions'
import { GymTile } from '~/features/gyms/GymTile'
import { gymKey, gymsKey } from '~/features/gyms/keys'
import { gymQuery, gymsQuery } from '~/features/gyms/queries'
import { privateHead } from '~/features/session/head'
import { useSession } from '~/features/session/useSession'
import { useChannel } from '~/lib/channel/useChannel'
import { ago } from '~/lib/format'
import { useAction } from '~/lib/useAction'
import { useRefresh } from '~/lib/useRefresh'

export const Route = createFileRoute('/_member/gyms/$id')({
  loader: ({ context: { queryClient }, params }) => queryClient.query({ ...gymQuery(params.id), staleTime: 'static' }),
  head: privateHead('nav.gyms'),
  component: GymPage,
})

function GymPage() {
  const { id } = Route.useParams()
  const { t, account, locale } = useSession()
  const refresh = useRefresh()
  const { data } = useSuspenseQuery(gymQuery(id))
  const reload = () =>
    refresh(gymKey(id), gymsKey)
  useChannel(`gym:${id}`, { on: { 'checkin.created': reload, 'checkin.ended': reload, 'gym.occupancy': reload } })
  const { gym, checkins } = data
  const { data: all = [] } = useQuery(gymsQuery(''))
  const others = byActivity(all.filter((other) => other.id !== id)).slice(0, 4)
  const here = checkins.some(({ user }) => user.id === account?.id)
  const presence = useAction((active: boolean) => setCheckin({ data: { id, active } }), reload)
  return (
    <div className="flex flex-1 flex-col">
      <section data-morph={`gym-${gym.id}`} data-hero className="relative isolate flex min-h-[min(34rem,62dvh)] flex-col justify-end gap-8 overflow-hidden px-4 pt-24 pb-8 md:px-8">
        <Dither frame="banner"
          kind="ripple"
          seed={gym.id}
          level={0.25 + gym.active_count / 8}
          at={[0.76, 0.62]}
          clear="half top"
          className="absolute inset-0 -z-10"
        />
        <div>
          <p className="quiet text-xl">{placeOf(gym)}</p>
          <h1 className="quiet display mt-2 max-w-[12ch] text-hero break-words">{gym.name}</h1>
        </div>
        <div className="flex flex-wrap items-end gap-x-10 gap-y-6">
          <p>
            {gym.active_count > 0 && <span className="quiet figure mb-2 block text-8xl">{gym.active_count}</span>}
            <span className="quiet block">{gym.active_count > 0 ? t('gyms.here', { count: gym.active_count }) : t('gyms.calm')}</span>
          </p>
          <div className="max-w-xs">
            <button
              type="button"
              aria-busy={presence.pending} disabled={presence.pending}
              onClick={() => presence.run(!here)}
              className={`btn min-h-13 px-7 text-lg ${here ? 'btn-soft' : 'btn-white'}`}
            >
              {here ? t('gyms.checkOut') : t('gyms.checkIn')}
            </button>
            <p className="quiet mt-3 text-sm">{t('gyms.note')}</p>
            <FormError error={presence.error} />
          </div>
        </div>
      </section>
      <section className="px-4 pt-6 pb-12 md:px-8">
        {checkins.length === 0 && gym.active_count > 0 && <p className="text-lg text-mute">{t('gyms.nobody')}</p>}
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-3">
          {checkins.map((checkin) => (
            <li key={checkin.id}>
              <Link to="/@{$username}" params={{ username: checkin.user.username }} className="panel flex items-center gap-4 p-5 hover:bg-soft">
                <Avatar person={checkin.user} className="size-16 text-2xl" />
                <span className="min-w-0">
                  <span className="block truncate text-lg font-semibold">{checkin.user.name}</span>
                  <time dateTime={checkin.created_at} className="text-sm text-mute" suppressHydrationWarning>
                    {ago(checkin.created_at, locale)}
                  </time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {others.length > 0 && (
          <>
            <h2 className="title mt-10 mb-4 text-3xl">{t('gyms.other')}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {others.map((other) => (
                <li key={other.id}>
                  <GymTile gym={other} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
