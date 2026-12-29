import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { type Locale, LOCALES } from '~/lib/locale'
import { setLocale } from './session.functions'
import { useSession } from './useSession'

export function LanguageSelect({ className }: { className: string }) {
  const { t, locale } = useSession()
  const client = useQueryClient()
  const router = useRouter()
  const language = useMutation({
    mutationFn: (value: string) => setLocale({ data: value as Locale }),
    onSuccess: async () => {
      await client.resetQueries()
      await router.invalidate()
    },
  })
  return (
    <select
      aria-label={t('nav.language')}
      value={locale}
      onChange={(event) => language.mutate(event.target.value)}
      className={className}
    >
      {Object.entries(LOCALES).map(([code, name]) => (
        <option key={code} value={code}>
          {name}
        </option>
      ))}
    </select>
  )
}
