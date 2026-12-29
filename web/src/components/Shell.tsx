import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { LOCALES, type Locale } from '~/lib/locale'
import { sessionQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import { setLocale, signOut } from '~/server/functions'
import { Avatar } from './Avatar'
import { Icon } from './Icon'

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 text-glow" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <path d="M16 5a11 11 0 1 1-11 11" />
        <path d="M16 11.500a4.500 4.500 0 1 1-4.500 4.500" />
      </svg>
      <span className="text-2xl font-bold tracking-[-0.03em] md:max-xl:hidden">Swooll</span>
    </span>
  )
}

const ITEM =
  'relative flex min-h-12 items-center gap-4 rounded-lg px-3 text-base whitespace-nowrap transition-colors hover:bg-soft has-focus-visible:outline-2 has-focus-visible:outline-glow aria-[current=page]:font-bold aria-[current=page]:text-glow max-xl:justify-center'
const LABEL = 'max-xl:sr-only'

export function Shell({ children }: { children: ReactNode }) {
  const { account, locale, t } = useSession()
  const router = useRouter()
  const client = useQueryClient()
  const reload = async () => {
    await client.resetQueries()
    await router.invalidate()
  }
  const language = useMutation({
    mutationFn: (value: string) => setLocale({ data: value as Locale }),
    onSuccess: reload,
  })
  const logout = useMutation({
    mutationFn: () => signOut(),
    onSuccess: async () => {
      client.setQueryData(sessionQuery.queryKey, (session) => session && { ...session, account: null })
      await router.invalidate()
      await router.navigate({ to: '/' })
      client.removeQueries({ queryKey: ['home'] })
      await reload()
    },
  })

  return (
    <div className="min-h-dvh md:pl-[4.5rem] xl:pl-60">
      <a href="#content" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">
        {t('nav.skip')}
      </a>
      <header className="z-40 flex items-center border-line bg-page max-md:sticky max-md:top-0 max-md:h-14 max-md:border-b max-md:px-4 md:fixed md:inset-y-0 md:left-0 md:w-[4.5rem] md:flex-col md:items-stretch md:border-r md:px-3 md:py-6 xl:w-60">
        <Link to="/" aria-label={t('nav.home')} className="max-md:mr-auto md:mb-8 md:px-2 xl:px-3">
          <Logo />
        </Link>
        <nav className="grid gap-1 border-line bg-page max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:grid-cols-3 max-md:border-t max-md:px-2 max-md:py-1">
          <Link to="/" className={ITEM}>
            <Icon name="home" />
            <span className={LABEL}>{t('nav.start')}</span>
          </Link>
          {account ? (
            <>
              <Link to="/explore" className={ITEM}>
                <Icon name="explore" />
                <span className={LABEL}>{t('nav.explore')}</span>
              </Link>
              <Link to="/@{$username}" params={{ username: account.username }} className={ITEM}>
                <Avatar person={account} className="size-6 text-xs" />
                <span className={LABEL}>{t('nav.profile')}</span>
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className={ITEM}>
                <Icon name="login" />
                <span className={LABEL}>{t('nav.login')}</span>
              </Link>
              <Link to="/signup" className={ITEM}>
                <Icon name="join" />
                <span className={LABEL}>{t('nav.join')}</span>
              </Link>
            </>
          )}
        </nav>
        <div className="flex md:mt-auto md:flex-col md:gap-1">
          <label className={ITEM}>
            <Icon name="globe" />
            <span className="sr-only">{t('nav.language')}</span>
            <span className="max-xl:hidden" aria-hidden="true">
              {LOCALES[locale]}
            </span>
            <select
              value={locale}
              onChange={(event) => language.mutate(event.target.value)}
              className="absolute inset-0 w-full cursor-pointer opacity-0"
            >
              {Object.entries(LOCALES).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {account && (
            <button type="button" onClick={() => logout.mutate()} className={ITEM}>
              <Icon name="logout" />
              <span className={LABEL}>{t('nav.logout')}</span>
            </button>
          )}
        </div>
      </header>
      <main id="content" className="flex min-h-[calc(100dvh-3.5rem)] flex-col max-md:pb-16 md:min-h-dvh">
        {children}
      </main>
    </div>
  )
}
