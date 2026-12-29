import { Link, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import type { Soul } from '~/features/floor/crowd'
import { talkQuery } from '~/features/floor/queries'
import { ICONS, TOPICS, type Topic } from '~/features/floor/topics'
import { type Circle, isUnread } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import type { Echo } from '../useFloor'
import { useStep } from '../useStep'
import { ViewSwitch } from '../ViewSwitch'

const FACES = 3

type Props = { circles: Circle[]; souls: Soul[]; echoes: Record<string, Echo>; chosen: string | null; topic: Topic; onLeave: () => void }

export function Topics({ circles, souls, echoes, chosen, topic, onLeave }: Props) {
  const { t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate({ from: '/floor' })
  const rail = useRef<HTMLElement>(null)
  useStep([...TOPICS], TOPICS.indexOf(topic), (next) => {
    onLeave()
    void navigate({ search: { topic: next }, viewTransition: false })
  })
  useEffect(() => {
    const picked = rail.current?.querySelector('[aria-current]')
    if (rail.current && picked instanceof HTMLElement)
      rail.current.scrollTo({ left: picked.offsetLeft - (rail.current.clientWidth - picked.offsetWidth) / 2, behavior: 'smooth' })
  }, [topic])
  return (
    <div className="flex min-h-0 flex-col md:flex-1">
      <div className="px-4 md:pr-5 md:pl-2">
        <ViewSwitch crowd={souls.length} />
      </div>
      <nav
        ref={rail}
        aria-label={t('floor.topics')}
        className="relative flex min-h-0 overflow-auto overscroll-contain [scrollbar-width:none] max-md:mt-1 max-md:px-6 md:flex-col md:py-4 [&::-webkit-scrollbar]:hidden"
      >
        {TOPICS.map((name) => {
          const inside = circles.filter((circle) => circle.topic === name)
          const home = inside.find((circle) => circle.home)
          const fresh = inside.filter((circle) => circle.id !== chosen && isUnread(circle)).length
          const here = souls.filter(({ circle_id }) => inside.some(({ id }) => id === circle_id))
          const echo = home && echoes[home.id]
          const last = home?.last_remark
          return (
            <Link
              key={name}
              from="/floor"
              to="/floor"
              search={{ topic: name }}
              viewTransition={false}
              aria-current={topic === name || undefined}
              onClick={onLeave}
              onPointerEnter={() => home && void client.query({ ...talkQuery(home.id), staleTime: 'static' }).catch(() => {})}
              className="folder group relative isolate flex shrink-0 items-center gap-2.5 px-4 text-mute hover:text-ink aria-[current]:text-ink max-md:h-12 md:min-h-15 md:gap-3.5 md:pr-5 md:pl-3"
            >
              <Icon name={ICONS[name]} className="size-5.5 transition-colors group-aria-[current]:text-glow" />
              <span className="min-w-0 leading-snug md:flex-1">
                <span className={`block whitespace-nowrap ${fresh > 0 ? 'font-semibold text-ink' : 'font-medium'} group-aria-[current]:font-semibold`}>{t(`floor.topic.${name}`)}</span>
                <span key={echo?.remark_id} className={`block truncate text-sm max-md:hidden ${echo ? 'drop text-glow' : 'text-mute'}`}>
                  {last ? `${last.user.name.split(' ')[0]}: ${plain(last.body ?? '').replaceAll('\n', ' ') || t('floor.attached')}` : t(`floor.ask.${name}`)}
                </span>
              </span>
              {here.length > 0 && (
                <span role="img" aria-label={t('floor.people', { count: here.length })} className="flex shrink-0 -space-x-1 max-md:hidden">
                  {here.slice(0, FACES).map(({ user }) => (
                    <Avatar key={user.id} person={user} className="pop size-6 text-[0.688rem] outline-2 outline-page group-aria-[current]:outline-card" />
                  ))}
                </span>
              )}
              {fresh > 0 && (
                <i className="pop size-2.5 shrink-0 rounded-full bg-glow">
                  <span className="sr-only">{t('floor.unread')}</span>
                </i>
              )}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
