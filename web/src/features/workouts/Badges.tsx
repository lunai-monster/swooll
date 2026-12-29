import { useSession } from '~/features/session/useSession'

export function LiveBadge() {
  const { t } = useSession()
  return (
    <span className="inline-flex items-center gap-2 rounded-md bg-white px-2.5 py-1 text-sm font-semibold whitespace-nowrap text-page">
      <i className="beat size-2 rounded-full bg-page" />
      {t('workout.live')}
    </span>
  )
}

export function PrBadge() {
  const { t } = useSession()
  return (
    <span className="pop inline-block rounded-md bg-nova px-2 py-0.5 text-xs font-bold text-page">{t('workout.pr')}</span>
  )
}
