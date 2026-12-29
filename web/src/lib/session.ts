import { useSuspenseQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { sessionQuery } from './queries'
import type { Unit } from './weight'

export function useSession() {
  const { data } = useSuspenseQuery(sessionQuery)
  const { t } = useTranslation()
  const unit: Unit = data.account?.unit_system === 'imperial' ? 'lb' : 'kg'
  return { ...data, t, unit }
}
