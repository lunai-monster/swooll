import { Dither } from '~/components/dither/Dither'
import { maskOf } from '~/components/Icon'
import { ICONS, type Topic } from '~/features/floor/topics'

export function Emblem({ topic, large }: { topic: Topic; large: boolean }) {
  const mask = maskOf(ICONS[topic])
  return (
    <div key={`${topic} ${large}`} aria-hidden="true" className={`pop shrink-0 ${large ? 'size-56 self-end md:mr-4 md:size-[min(22rem,100dvh-28.5rem)]' : 'size-24 md:size-28'}`} style={{ maskImage: mask, WebkitMaskImage: mask, maskSize: '100%' }}>
      <Dither frame={large ? 'emblem' : 'badge'} kind="ripple" seed={topic} level={0.95} bright className="relative size-full" />
    </div>
  )
}
