import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { LOCALES, type Locale } from '~/lib/locale'
import { sessionQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import { setLocale, signOut } from '~/server/functions'
import { Icon } from './Icon'

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-white">
      <svg viewBox="0 0 32 32" className="size-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <path d="M16 5a11 11 0 1 1-11 11" />
        <path d="M16 11.500a4.500 4.500 0 1 1-4.500 4.500" />
      </svg>
      <span className="text-2xl font-bold tracking-[-0.03em]">Swooll</span>
    </span>
  )
}

const ITEM =
  'flex items-center justify-center gap-2 rounded-xl px-4 font-semibold whitespace-nowrap text-white/85 transition-colors hover:text-white aria-[current=page]:bg-white aria-[current=page]:text-ink max-md:min-h-13 max-md:flex-1 max-md:flex-col max-md:gap-0.5 max-md:px-1 max-md:text-xs md:min-h-10'

export function Shell({ children }: { children: ReactNode }) {
  const { account, locale, t } = useSession()
  const router = useRouter()
  const path = useLocation({ select: (location) => location.pathname })
  const sharp = !account && ['/', '/login', '/signup'].includes(path)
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
    <div className="relative isolate flex min-h-dvh flex-col">
      <div className="fixed inset-0 -z-10 bg-stage" aria-hidden="true">
        <img src="/photos/stage.webp" alt="" width={1600} height={1067} fetchPriority="high" className={`size-full object-cover object-[44%_30%] ${sharp ? '' : 'scale-125 blur-3xl'}`} />
        <div className={`absolute inset-0 ${sharp ? 'bg-linear-to-r from-stage/80 via-stage/25 to-stage/15' : 'bg-stage/45'}`} />
      </div>
      <a href="#content" className="btn btn-white fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">
        {t('nav.skip')}
      </a>
      <header className="mx-auto grid w-full max-w-[90rem] grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 md:grid-cols-[1fr_auto_1fr] md:px-7">
        <Link to="/" aria-label={t('nav.home')} className="justify-self-start">
          <Logo />
        </Link>
        <nav className="glass flex gap-1 p-1 max-md:fixed max-md:inset-x-3 max-md:bottom-3 max-md:z-40 max-md:bg-stage/85">
          <Link to="/" className={ITEM}>
            <Icon name="home" className="size-5" />
            {t('nav.start')}
          </Link>
          {account ? (
            <>
              <Link to="/explore" className={ITEM}>
                <Icon name="explore" className="size-5" />
                {t('nav.explore')}
              </Link>
              <Link to="/@{$username}" params={{ username: account.username }} className={ITEM}>
                <Icon name="person" className="size-5" />
                {t('nav.profile')}
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className={ITEM}>
                <Icon name="login" className="size-5" />
                {t('nav.login')}
              </Link>
              <Link to="/signup" className={ITEM}>
                <Icon name="join" className="size-5" />
                {t('nav.join')}
              </Link>
            </>
          )}
        </nav>
        <div className="flex items-center gap-2 justify-self-end">
          <label>
            <span className="sr-only">{t('nav.language')}</span>
            <select
              value={locale}
              onChange={(event) => language.mutate(event.target.value)}
              className="glass h-11 rounded-xl px-3 text-sm font-semibold *:text-ink"
            >
              {Object.entries(LOCALES).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {account && (
            <button
              type="button"
              aria-label={t('nav.logout')}
              title={t('nav.logout')}
              onClick={() => logout.mutate()}
              className="glass grid size-11 place-items-center rounded-xl"
            >
              <Icon name="logout" className="size-5" />
            </button>
          )}
        </div>
      </header>
      <main id="content" className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col px-3 pt-2 pb-24 md:px-7 md:pb-7">
        {children}
      </main>
    </div>
  )
}
