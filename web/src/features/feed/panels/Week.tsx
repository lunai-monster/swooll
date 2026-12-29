import { useQuery } from '@tanstack/react-query'
import { profileQuery } from '~/features/people/queries'
import type { Account } from '~/features/session/types'
import { useSession } from '~/features/session/useSession'
import { Load } from '~/features/workouts/Load'
import { useDays } from '~/features/workouts/useDays'
import { weight } from '~/lib/format'

export function Week({ account }: { account: Account }) {
  const { t, unit, locale } = useSession()
  const { data } = useQuery(profileQuery(account.username))
  const days = useDays(data?.workouts ?? [], 7)
  if (!data || !days) return <div className="panel h-56 max-lg:hidden" />
  const total = days.reduce((sum, day) => sum + day.total, 0)
  const top = Math.max(1, ...days.map((day) => day.total))
  const letter = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
  const long = new Intl.DateTimeFormat(locale, { weekday: 'long' })
  return (
    <section className="panel p-5 max-lg:hidden">
      <h2 className="font-semibold">{t('calendar.week')}</h2>
      <p className="figure mt-3 text-5xl">
        <Load value={weight(Math.round(total), unit, locale)} />
      </p>
      <ol className="mt-5 grid grid-cols-7">
        {days.map((day) => {
          const label = `${long.format(day.date)}: ${day.count ? weight(Math.round(day.total), unit, locale) : t('calendar.rest')}`
          return (
            <li key={day.key} title={label} aria-label={label} className="grid justify-items-center gap-2">
              <span className="grid size-9 place-items-center">
                <i
                  className={`dot block size-full rounded-full ${day.count ? 'bg-glow' : 'bg-line'}`}
                  style={{ scale: day.count ? 0.4 + 0.6 * Math.sqrt(day.total / top) : 0.22 }}
                />
              </span>
              <span aria-hidden="true" className="text-xs text-mute uppercase">
                {letter.format(day.date)}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
