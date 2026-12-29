import { useEffect, useState } from 'react'
import { lastDays, type Day } from '~/lib/calendar'
import { weight } from '~/lib/format'
import { useSession } from '~/lib/session'
import type { Workout } from '~/lib/types'

export function useDays(workouts: Workout[], length: number) {
  const { unit } = useSession()
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => setNow(new Date()), [])
  return now && lastDays(workouts, length, unit, now)
}

export function Calendar({ workouts, full }: { workouts: Workout[]; full: boolean }) {
  const { t, locale, unit } = useSession()
  const [now, setNow] = useState<Date | null>(null)
  const [picked, setPicked] = useState<Day | null>(null)
  useEffect(() => setNow(new Date()), [])
  if (!now) return <div className="h-64" />
  const oldest = workouts.at(-1)
  const reach = full && oldest ? Math.floor((now.getTime() - Date.parse(oldest.started_at)) / 604_800_000) : 26
  const weeks = Math.max(4, Math.min(26, reach))
  const days = lastDays(workouts, (weeks - 1) * 7 + now.getDay() + 1, unit, now)
  const top = Math.max(1, ...days.map((day) => day.total))
  const trained = days.filter((day) => day.count > 0)
  const total = trained.reduce((sum, day) => sum + day.total, 0)
  const label = (day: Day) =>
    `${new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(day.date)}: ${day.count ? weight(Math.round(day.total), unit, locale) : t('calendar.rest')}`
  const month = (index: number) => {
    const day = days[index * 7]!
    const before = days[(index - 1) * 7]
    return !before || before.date.getMonth() !== day.date.getMonth()
      ? new Intl.DateTimeFormat(locale, { month: 'short' }).format(day.date)
      : ''
  }
  return (
    <section className="panel overflow-hidden p-5 md:p-7">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <h2 className="title text-2xl">{t('calendar.title')}</h2>
        <p className="text-mute" aria-live="polite">
          {picked ? label(picked) : t('calendar.sum', { count: trained.length, total: weight(Math.round(total), unit, locale), weeks })}
        </p>
      </header>
      <div className="mt-6 flex justify-end overflow-hidden">
        <div className="min-w-[36rem] flex-1">
          <div className="mb-2 grid text-xs text-mute" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }} aria-hidden="true">
            {Array.from({ length: weeks }, (_, index) => (
              <span key={index} className="whitespace-nowrap">
                {month(index)}
              </span>
            ))}
          </div>
          <ol
            className="grid grid-flow-col grid-rows-7"
            style={{ gridAutoColumns: 'minmax(0, 1fr)' }}
            onPointerLeave={() => setPicked(null)}
          >
            {days.map((day, index) => {
              const part = day.count ? 0.36 + 0.64 * Math.sqrt(day.total / top) : 0.14
              return (
                <li
                  key={day.key}
                  aria-label={label(day)}
                  onPointerEnter={() => setPicked(day)}
                  className="group grid h-6 place-items-center md:h-7"
                >
                  <i
                    className={`dot block aspect-square h-[88%] rounded-full transition-colors group-hover:bg-white ${day.count ? 'bg-glow' : 'bg-line'}`}
                    style={{ scale: part, animationDelay: `${Math.floor(index / 7) * 18}ms` }}
                  />
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
