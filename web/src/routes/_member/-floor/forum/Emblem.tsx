import { Dither } from '~/components/dither/Dither'
import { maskOf } from '~/components/Icon'
import { ICONS, type Topic } from '~/features/floor/topics'

export function Emblem({ topic }: { topic: Topic }) {
  const mask = maskOf(ICONS[topic])
  return (
    <div key={topic} aria-hidden="true" className="pop absolute right-0 bottom-0 aspect-square h-full max-h-88 max-w-full" style={{ maskImage: mask, WebkitMaskImage: mask, maskSize: 'contain', maskRepeat: 'no-repeat', maskPosition: 'right bottom' }}>
      <Dither frame="emblem" kind="ripple" seed={topic} level={0.95} bright className="relative size-full" />
    </div>
  )
}
