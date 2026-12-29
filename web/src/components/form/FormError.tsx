import { useTranslation } from 'react-i18next'
import type { ApiError } from '~/lib/result'

export function FormError({ error }: { error: ApiError | null | undefined }) {
  const { t } = useTranslation()
  if (!error || error.fields) return null
  return (
    <p role="alert" className="shake rounded-lg bg-danger/10 px-4.5 py-3">
      {error.message || t('error.offline')}
    </p>
  )
}

export const fieldError = (error: ApiError | null | undefined, field: string) => error?.fields?.[field]?.[0]?.message
