import type { ReactNode } from 'react'
import { plateColor, rack, type Unit } from '~/lib/weight'

type Props = { plates: number[]; unit: Unit; label: string; size?: 'hero' | 'card'; className?: string; children?: ReactNode }

const SIZES = {
  hero: { height: 'clamp(11rem, 25vw, 21rem)', plate: 'clamp(0.85rem, 2.7vw, 2.4rem)', bar: 'clamp(0.6rem, 1.25vw, 1.1rem)', text: true },
  card: { height: '5.5rem', plate: '0.8rem', bar: '0.4rem', text: false },
}

export function Barbell({ plates, unit, label, size = 'card', className = '', children }: Props) {
  const { height, plate: width, bar, text } = SIZES[size]
  const heaviest = rack(unit).plates[0]!

  const steel = (
    <span
      className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-[linear-gradient(#dfe3e6,#8f979f_40%,#4d545b)]"
      style={{ height: bar }}
    />
  )

  const sleeve = (side: 'left' | 'right') => (
    <div
      className={`relative flex flex-1 items-center gap-[2px] ${side === 'left' ? 'flex-row-reverse' : ''}`}
      style={{ height: '100%' }}
    >
      {steel}
      <span
        className="relative shrink-0 rounded-[2px] bg-[linear-gradient(#e4e7ea,#8b939b_45%,#596068)]"
        style={{ width: `calc(${width} * 0.55)`, height: `calc(${bar} * 2.6)` }}
      />
      {plates.map((plate, index) => (
        <span
          key={`${index}-${plate}`}
          className="plate relative grid shrink-0 place-items-center overflow-hidden rounded-[0.28em]"
          style={{
            width: `calc(${width} * ${plate >= 10 ? 1 : 0.62})`,
            height: `${38 + 62 * Math.sqrt(plate / heaviest)}%`,
            backgroundColor: plateColor(plate, unit),
            backgroundImage:
              'linear-gradient(rgb(255 255 255 / 0.28), transparent 14%, transparent 72%, rgb(0 0 0 / 0.38)), linear-gradient(90deg, rgb(0 0 0 / 0.22), transparent 30%, transparent 70%, rgb(0 0 0 / 0.22))',
            ['--from' as string]: side === 'left' ? '-5rem' : '5rem',
          }}
        >
          {text && plate >= 10 && (
            <span className="display -rotate-90 max-sm:hidden text-[clamp(0.55rem,1.35vw,1.15rem)] whitespace-nowrap text-black/60">
              {plate}
            </span>
          )}
        </span>
      ))}
    </div>
  )

  return (
    <div role="group" aria-label={label} className={`relative flex items-center ${className}`} style={{ height }}>
      {sleeve('left')}
      <span className={`flex items-center self-stretch ${size === 'hero' ? 'w-[46%] sm:w-[48%]' : 'w-[42%]'}`}>
        <span className="relative h-full flex-1">{steel}</span>
        {children}
        {children && <span className="relative h-full flex-1">{steel}</span>}
      </span>
      {sleeve('right')}
    </div>
  )
}
