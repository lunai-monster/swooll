import { Link } from '@tanstack/react-router'
import type { Circle } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { dayAndMonth } from '~/lib/format'
import { Emblem } from '../forum/Emblem'

export function Intro({ circle, empty }: { circle: Circle; empty: boolean }) {
  const { t, locale } = useSession()
  const date = dayAndMonth(new Date(circle.created_at), locale)
  const parent = circle.origin?.circle_id
  return (
    <div className={`px-3 pt-8 pb-3 ${!circle.home ? '' : empty ? 'flex flex-1 flex-col justify-between' : 'flex flex-row-reverse items-end justify-between gap-4'}`}>
      {circle.home && <Emblem topic={circle.topic} large={empty} />}
      <div>
        <h3 className={`display max-w-[18ch] [overflow-wrap:anywhere] ${circle.home && empty ? 'mt-5' : ''} ${empty ? 'text-4xl md:text-6xl' : 'text-3xl'}`}>{circle.home ? t(`floor.ask.${circle.topic}`) : circle.title}</h3>
        <p className="mt-3 text-pretty text-mute">
          {circle.home ? t(`floor.about.${circle.topic}`) : circle.user ? t('floor.opened', { name: circle.user.name, date }) : date}
          {empty && !circle.home && ` ${t('floor.first')}`}
        </p>
      </div>
      {circle.origin && (
        <Link from="/floor" to="/floor" search={(place) => ({ ...place, c: parent })} viewTransition={false} className="group/origin mt-5 block max-w-xl border-l-4 border-glow pl-4">
          <span className="line-clamp-3 [overflow-wrap:anywhere]">{plain(circle.origin.body ?? '') || t('floor.attached')}</span>
          <span className="mt-1 block text-sm text-mute group-hover/origin:text-glow">{t('floor.born', { name: circle.origin.user.name })}</span>
        </Link>
      )}
    </div>
  )
}
