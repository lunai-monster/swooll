import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { LOCALES, type Locale } from '~/lib/locale'
import { sessionQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import { setLocale, signOut } from '~/server/functions'
import { Icon } from './Icon'

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <path d="M16 5a11 11 0 1 1-11 11" />
        <path d="M16 11.500a4.500 4.500 0 1 1-4.500 4.500" />
      </svg>
      <span className="text-2xl font-semibold tracking-[-0.03em]">Swooll</span>
    </span>
  )
}

const ITEM =
  'relative flex items-center gap-2 font-medium whitespace-nowrap transition-opacity hover:opacity-100 max-md:min-h-14 max-md:flex-1 max-md:flex-col max-md:justify-center max-md:gap-1 max-md:text-xs md:min-h-11 md:opacity-80 aria-[current=page]:opacity-100 aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-current max-md:aria-[current=page]:text-glow max-md:aria-[current=page]:after:inset-x-6 max-md:aria-[current=page]:after:top-0 md:aria-[current=page]:after:bottom-1.5'
const TOOL = 'relative grid size-11 place-items-center rounded-lg hover:bg-white/15 has-focus-visible:outline-2 has-focus-visible:outline-glow'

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
    <div className="relative min-h-dvh">
      <a href="#content" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">
        {t('nav.skip')}
      </a>
      <header className="absolute inset-x-0 top-0 z-30 flex h-18 items-center justify-between gap-6 px-4 md:px-8">
        <Link to="/" aria-label={t('nav.home')}>
          <Logo />
        </Link>
        <nav className="flex border-line max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:border-t max-md:bg-page md:ml-auto md:gap-8">
          <Link to="/" className={ITEM}>
                <Icon name="home" className="size-5 md:hidden" />
                {t('nav.start')}
              </Link>
          {account ? (
            <>
              <Link to="/explore" className={ITEM}>
                <Icon name="explore" className="size-5 md:hidden" />
                {t('nav.explore')}
              </Link>
              <Link to="/@{$username}" params={{ username: account.username }} className={ITEM}>
                <Icon name="person" className="size-5 md:hidden" />
                {t('nav.profile')}
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className={ITEM}>
                <Icon name="login" className="size-5 md:hidden" />
                {t('nav.login')}
              </Link>
              <Link to="/signup" className={ITEM}>
                <Icon name="join" className="size-5 md:hidden" />
                {t('nav.join')}
              </Link>
            </>
          )}
        </nav>
        <div className="flex md:ml-2">
          <label className={TOOL} title={t('nav.language')}>
            <Icon name="globe" />
            <span className="sr-only">{t('nav.language')}</span>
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
            <button type="button" aria-label={t('nav.logout')} title={t('nav.logout')} onClick={() => logout.mutate()} className={TOOL}>
              <Icon name="logout" />
            </button>
          )}
        </div>
      </header>
      <main id="content" className="flex min-h-dvh flex-col max-md:pb-14">
        {children}
      </main>
    </div>
  )
}
