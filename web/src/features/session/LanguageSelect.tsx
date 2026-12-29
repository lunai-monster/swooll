import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Select } from '~/components/form/Select'
import { type Locale, LOCALES } from '~/lib/locale'
import { setLocale } from './session.functions'
import { useSession } from './useSession'

export function LanguageSelect({ className, children }: { className: string; children?: ReactNode }) {
  const { t, locale } = useSession()
  const client = useQueryClient()
  const router = useRouter()
  const language = useMutation({
    mutationFn: (value: Locale) => setLocale({ data: value }),
    onSuccess: async () => {
      await client.resetQueries()
      await router.invalidate()
    },
  })
  return (
    <Select
      label={t('nav.language')}
      value={locale}
      options={Object.entries(LOCALES) as [Locale, string][]}
      onChange={language.mutate}
      className={className}
    >
      {children}
    </Select>
  )
}
