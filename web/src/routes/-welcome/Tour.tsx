import { Dither } from '~/components/dither/Dither'
import { Words } from '~/features/posts/Words'
import { useSession } from '~/features/session/useSession'
import { Load } from '~/features/workouts/Load'
import { weight } from '~/lib/format'
import { pick } from '~/lib/weight'
import { Bento } from './Bento'
import { EXAMPLE } from './example'

const SAMPLES = [
  { text: 'tour.one', color: 'tone-volt' },
  { text: 'tour.two', color: 'tone-ice' },
  { text: 'tour.three', color: 'tone-night' },
] as const

export function Tour() {
  const { t, unit, locale } = useSession()
  const last = EXAMPLE.at(-1)!
  return (
    <section className="px-4 pt-16 pb-12 md:px-8 md:pt-28">
      <h2 className="mb-5 text-lg">{t('tour.samples')}</h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SAMPLES.map(({ text, color }) => (
          <li key={text} className="reveal">
            <Words text={t(text)} className={`aspect-square ${color}`} />
          </li>
        ))}
        <li className="@container relative isolate flex aspect-square flex-col justify-end overflow-hidden rounded-card">
          <Dither kind="vortex" seed="sample" level={0.6} clear="bottom" moving className="absolute inset-0 -z-10" />
          <p className="px-[6cqw] text-[6cqw] font-medium">{t('live.squat')}</p>
          <p className="figure px-[6cqw] pb-[6cqw] text-[20cqw]">
            <Load value={weight(pick(last, unit), unit, locale)} />
          </p>
        </li>
      </ul>
      <h2 className="display mt-24 mb-10 max-w-[12ch] text-hero md:mt-36">{t('tour.title')}</h2>
      <Bento />
    </section>
  )
}
