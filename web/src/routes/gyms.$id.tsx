import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/Dither'
import { FormError } from '~/components/Form'
import { ago } from '~/lib/format'
import { privateHead, requireAccount } from '~/lib/guard'
import { gymQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import { useAction } from '~/lib/useAction'
import { useChannel } from '~/lib/useChannel'
import { setCheckin } from '~/server/functions'

export const Route = createFileRoute('/gyms/$id')({
  beforeLoad: requireAccount,
  loader: ({ context: { queryClient }, params }) => queryClient.ensureQueryData(gymQuery(params.id)),
  head: privateHead('nav.gyms'),
  component: GymPage,
})

function GymPage() {
  const { id } = Route.useParams()
  const { t, account, locale } = useSession()
  const client = useQueryClient()
  const { data } = useSuspenseQuery(gymQuery(id))
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['gym', id] }),
      client.invalidateQueries({ queryKey: ['gyms'] }),
    ])
  useChannel(`gym:${id}`, { onEvent: refresh })
  const { gym, checkins } = data
  const here = checkins.some(({ user }) => user.id === account?.id)
  const presence = useAction((active: boolean) => setCheckin({ data: { id, active } }), refresh)
  return (
    <div className="flex flex-1 flex-col">
      <section className="relative isolate flex min-h-[min(40rem,78dvh)] flex-col justify-end gap-8 overflow-hidden px-4 pt-28 pb-8 md:px-8">
        <Dither
          kind="ripple"
          seed={gym.id}
          level={0.25 + gym.active_count / 8}
          at={[0.76, 0.42]}
          clear="half top"
          moving
          name={`gym-${gym.id}`}
          className="absolute inset-0 -z-10"
        />
        <div>
          <p className="text-xl">{[gym.city, gym.region].filter(Boolean).join(', ')}</p>
          <h1 className="display mt-2 max-w-[12ch] text-[clamp(3.200rem,8vw,8rem)] break-words">{gym.name}</h1>
        </div>
        <div className="flex flex-wrap items-end gap-x-10 gap-y-6">
          <p>
            <span className="led block text-8xl">{gym.active_count}</span>
            <span className="mt-2 block">{t('gyms.here', { count: gym.active_count })}</span>
          </p>
          <div className="max-w-xs">
            <button
              type="button"
              disabled={presence.pending}
              onClick={() => presence.run(!here)}
              className={`btn min-h-13 px-7 text-lg ${here ? 'btn-soft' : 'btn-white'}`}
            >
              {here ? t('gyms.checkOut') : t('gyms.checkIn')}
            </button>
            <p className="mt-3 text-sm">{t('gyms.note')}</p>
            <FormError error={presence.error} />
          </div>
        </div>
      </section>
      <section className="px-4 pt-6 pb-12 md:px-8">
        {checkins.length === 0 && <p className="text-lg text-mute">{t('gyms.nobody')}</p>}
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {checkins.map((checkin) => (
            <li key={checkin.id}>
              <Link to="/@{$username}" params={{ username: checkin.user.username }} className="flex items-center gap-3 hover:text-glow">
                <Avatar person={checkin.user} className="size-14 text-xl" />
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
      </section>
    </div>
  )
}
