import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/dither/Dither'
import { Fist, Icon } from '~/components/Icon'
import { type Bundle, bundlesOf } from '~/features/notifications/bundles'
import { notificationsKey } from '~/features/notifications/keys'
import { NotificationLink } from '~/features/notifications/NotificationLink'
import { readNotifications } from '~/features/notifications/notifications.functions'
import { notificationsQuery, unreadQuery } from '~/features/notifications/queries'
import { privateHead } from '~/features/session/head'
import { useSession } from '~/features/session/useSession'
import { ago } from '~/lib/format'
import { useRefresh } from '~/lib/useRefresh'

export const Route = createFileRoute('/_member/activity')({
  loader: ({ context: { queryClient } }) => queryClient.query({ ...notificationsQuery, staleTime: 'static' }),
  head: privateHead('nav.activity'),
  component: Activity,
})

const SIGNS = { follow: 'person', comment: 'comment', remark_reply: 'reply', remark_mention: 'circles' } as const
const FACES = 4

function Row({ bundle: { lead, actors, fresh } }: { bundle: Bundle }) {
  const { t, locale } = useSession()
  const rest = actors.length > 3 ? actors.length - 2 : 0
  const names = [...actors.slice(0, rest ? 2 : 3).map(({ name }) => name), ...(rest > 0 ? [t('activity.more', { count: rest })] : [])]
  return (
    <NotificationLink notification={lead} className="press flex items-center gap-4 rounded-2xl p-3 hover:bg-card md:px-4">
      <span className="relative shrink-0">
        <Avatar person={lead.actor} className="size-13 text-lg" />
        <span className={`absolute -right-1.5 -bottom-1 grid size-7 place-items-center rounded-full border-3 border-page ${lead.kind === 'respect' ? 'bg-white text-page' : 'bg-volt text-white'}`}>
          {lead.kind === 'respect' ? <Fist filled={false} className="size-3.5" /> : <Icon name={SIGNS[lead.kind]} className="size-3.5" />}
        </span>
      </span>
      <span className="min-w-0 flex-1 text-lg/snug">
        {new Intl.ListFormat(locale).formatToParts(names).map(({ type, value }, index) =>
          type === 'element' ? (
            <b key={index} className="font-semibold">
              {value}
            </b>
          ) : (
            value
          ),
        )}{' '}
        <span className="text-ink/85">{actors.length > 1 ? t(`activity.${lead.kind}_all`) : t(`activity.${lead.kind}`)}</span>
        <time dateTime={lead.created_at} className="block text-sm text-mute" suppressHydrationWarning>
          {ago(lead.created_at, locale)}
        </time>
      </span>
      {actors.length > 1 && (
        <span aria-hidden="true" className="flex shrink-0 -space-x-1 max-sm:hidden">
          {actors.slice(1, FACES).map((person) => (
            <Avatar key={person.id} person={person} className="size-8 text-xs outline-2 outline-page" />
          ))}
        </span>
      )}
      {fresh && <i className="size-2.5 shrink-0 rounded-full bg-glow" />}
    </NotificationLink>
  )
}

function Group({ title, bundles }: { title: string; bundles: Bundle[] }) {
  if (bundles.length === 0) return null
  return (
    <section>
      <h2 className="mb-1 px-3 font-semibold text-mute md:px-4">{title}</h2>
      <ul>
        {bundles.map((bundle) => (
          <li key={bundle.lead.id}>
            <Row bundle={bundle} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function Activity() {
  const { t } = useSession()
  const client = useQueryClient()
  const refresh = useRefresh()
  const { data } = useSuspenseQuery(notificationsQuery)
  const newest = data[0]?.id
  const bundles = bundlesOf(data)
  useEffect(() => {
    if (!newest) return
    void readNotifications().then(() => client.setQueryData(unreadQuery.queryKey, 0))
    return () => void refresh(notificationsKey)
  }, [client, newest])
  return (
    <div className="grid content-start gap-x-10 gap-y-5 px-4 pt-22 pb-12 md:px-8 lg:grid-cols-[22rem_minmax(0,52rem)] xl:gap-x-16">
      <header className="lg:sticky lg:top-22 lg:self-start">
        <h1 className="display text-headline">{t('nav.activity')}</h1>
        <Dither frame="aside" kind="ripple" seed="activity" level={0.5} at={[0.5, 0.5]} className="relative mt-6 aspect-square rounded-3xl max-lg:hidden" />
      </header>
      <div className="-mx-3 grid content-start gap-7 lg:mx-0 lg:pt-3">
        {data.length === 0 && <p className="max-w-[34ch] px-3 text-2xl/snug">{t('activity.empty')}</p>}
        <Group title={t('activity.fresh')} bundles={bundles.filter(({ fresh }) => fresh)} />
        <Group title={t('activity.seen')} bundles={bundles.filter(({ fresh }) => !fresh)} />
      </div>
    </div>
  )
}
