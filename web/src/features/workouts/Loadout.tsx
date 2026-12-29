import { useSession } from '~/features/session/useSession'
import { number } from '~/lib/format'
import { platesPerSide, rack, type Unit } from '~/lib/weight'

export function Loadout({ total, unit }: { total: number; unit: Unit }) {
  const { t, locale } = useSession()
  const plates = platesPerSide(total, unit).map((plate) => number(plate, locale)).join(' + ')
  const text =
    total + 0.01 < rack(unit).bar ? t('workout.under') : plates ? t('workout.perSide', { plates }) : t('workout.barOnly')
  return <p>{text}</p>
}
