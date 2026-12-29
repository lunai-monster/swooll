import { useState } from 'react'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { PrBadge } from '~/features/workouts/Badges'
import { Loadout } from '~/features/workouts/Loadout'
import { number } from '~/lib/format'
import { platesPerSide, rack } from '~/lib/weight'

function Plates() {
  const { t, unit, locale } = useSession()
  const { bar } = rack(unit)
  const [total, setTotal] = useState(unit === 'kg' ? 142.5 : 315)
  const plates = platesPerSide(total, unit)
  const heaviest = unit === 'kg' ? 25 : 45
  return (
    <section className="panel flex flex-col justify-between gap-8 p-6 md:p-8 lg:col-span-7">
      <div>
        <h3 className="title text-3xl">{t('tour.plates')}</h3>
        <p className="mt-2 max-w-[40ch] text-lg/snug text-mute">{t('tour.platesBody')}</p>
      </div>
      <div className="flex h-44 items-center" aria-hidden="true">
        <i className="h-2.5 w-16 rounded-l-full bg-mute md:w-28" />
        <i className="h-6 w-2.5 rounded-sm bg-ink" />
        {plates.map((plate, index) => (
          <span
            key={`${plate}-${index}`}
            className="plate ml-1 grid place-items-center rounded-md bg-volt text-xs font-semibold text-white"
            style={{ height: `${30 + 70 * Math.sqrt(plate / heaviest)}%`, width: `${1.500 + (plate / heaviest) * 1.200}rem` }}
          >
            <b className="-rotate-90 whitespace-nowrap">{number(plate, locale)}</b>
          </span>
        ))}
        <i className="ml-1 h-2.5 min-w-6 flex-1 rounded-r-full bg-mute" />
      </div>
      <div>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <Loadout total={total} unit={unit} />
          <p className="figure text-5xl">
            {number(total, locale)}
            <span className="text-[0.42em] font-medium opacity-75"> {unit}</span>
          </p>
        </div>
        <input
          type="range"
          aria-label={t('tour.slide')}
          min={bar}
          max={unit === 'kg' ? 260 : 585}
          step={unit === 'kg' ? 2.5 : 5}
          value={total}
          onChange={(event) => setTotal(Number(event.target.value))}
          className="slide w-full"
        />
      </div>
    </section>
  )
}

function Records() {
  const { t, unit, locale } = useSession()
  return (
    <section className="panel relative isolate flex min-h-110 flex-col justify-between overflow-hidden p-6 md:p-8 lg:col-span-5">
      <Dither frame="panel" kind="vortex" seed="nova" level={0.62} at={[0.6, 0.6]} clear="top" moving nova className="absolute inset-0 -z-10" />
      <div>
        <h3 className="title text-3xl">{t('tour.records')}</h3>
        <p className="mt-2 max-w-[34ch] text-lg/snug">{t('tour.recordsBody')}</p>
      </div>
      <p className="flex items-end justify-between gap-3">
        <span className="figure text-6xl">
          {number(unit === 'kg' ? 142.5 : 315, locale)}
          <span className="text-[0.42em] font-medium opacity-75"> {unit}</span>
        </span>
        <PrBadge />
      </p>
    </section>
  )
}

function Chat() {
  const { t } = useSession()
  return (
    <section className="panel flex min-h-96 flex-col justify-between gap-8 p-6 md:p-8 lg:col-span-5">
      <div>
        <h3 className="title text-3xl">{t('tour.chat')}</h3>
        <p className="mt-2 max-w-[36ch] text-lg/snug text-mute">{t('tour.chatBody')}</p>
      </div>
      <ul className="grid gap-2 text-lg">
        {(['a', 'b', 'c'] as const).map((line, index) => (
          <li
            key={line}
            className={`reveal max-w-[85%] rounded-2xl px-4 py-2.5 ${index % 2 ? 'justify-self-end bg-volt' : 'justify-self-start bg-line'}`}
          >
            {t(`tour.line_${line}`)}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Photos() {
  const { t } = useSession()
  return (
    <section className="panel flex min-h-96 flex-col overflow-hidden lg:col-span-7">
      <div className="relative min-h-64 flex-1">
        <Dither still="curl" src="/photos/curl.webp" focus="48% 20%" className="absolute inset-0" />
      </div>
      <div className="p-6 md:p-8">
        <h3 className="title text-3xl">{t('tour.photos')}</h3>
        <p className="mt-2 max-w-[44ch] text-lg/snug text-mute">{t('tour.photosBody')}</p>
      </div>
    </section>
  )
}

export function Bento() {
  return (
    <div className="grid gap-3 lg:grid-cols-12">
      <Plates />
      <Records />
      <Chat />
      <Photos />
    </div>
  )
}
