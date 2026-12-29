import { hash } from '~/lib/hash'
import { Gravity } from './Gravity'
import { Pattern, type Props } from './Pattern'

export function Dither({ pulse, nova, ...given }: Props) {
  const props = { ...given, level: Math.round((given.level ?? 0.5) * 50) / 50 }
  if (props.kind !== 'vortex') return <Pattern {...props} />
  const { frame, seed = '', level, clear = '', at, moving = false, className = '' } = props
  return (
    <Gravity
      code={hash(seed)}
      level={level}
      clear={clear}
      at={at}
      moving={moving}
      pulse={pulse}
      nova={nova}
      frame={frame}
      className={className}
      fallback={<Pattern {...props} />}
    />
  )
}
