import { useRef, useState } from 'react'
import { useSession } from '~/features/session/useSession'
import { LiveBadge } from '~/features/workouts/Badges'
import { Load } from '~/features/workouts/Load'
import { weight } from '~/lib/format'
import { pick } from '~/lib/weight'
import { EXAMPLE } from './example'

const CHEERS = ['💪', '🔥', '👏', '🚀']

export function LiveTag() {
  const { t, unit, locale } = useSession()
  const [flying, setFlying] = useState<{ id: number; emoji: string }[]>([])
  const next = useRef(0)
  const last = EXAMPLE.at(-1)!
  return (
    <section className="relative w-full max-w-88 panel p-5">
      <header className="flex items-start justify-between gap-3">
        <h2 className="leading-tight font-semibold">
          {t('live.squat')}
          <span className="mt-1 block text-sm font-normal text-mute">{t('live.example')}</span>
        </h2>
        <LiveBadge />
      </header>
      <p className="figure mt-6 text-8xl"><Load value={weight(pick(last, unit), unit, locale)} /></p>
      <div role="group" aria-label={t('workout.cheer')} className="mt-6 grid grid-cols-4 gap-2">
        {CHEERS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={t('workout.cheerWith', { emoji })}
            onClick={() => {
              const id = next.current++
              setFlying((list) => [...list.slice(-11), { id, emoji }])
            }}
            className="grid h-13 place-items-center rounded-lg bg-volt text-2xl transition hover:bg-glow active:scale-90"
          >
            {emoji}
          </button>
        ))}
      </div>
      {flying.map(({ id, emoji }) => (
        <span
          key={id}
          aria-hidden="true"
          className="cheer pointer-events-none absolute bottom-20 text-5xl"
          style={{ left: `${10 + ((id * 23) % 75)}%`, ['--turn' as string]: `${((id * 17) % 40) - 20}deg` }}
        >
          {emoji}
        </span>
      ))}
    </section>
  )
}
