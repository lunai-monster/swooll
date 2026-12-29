import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { LOCALES, type Locale } from '~/lib/locale'
import { useSession } from '~/lib/session'
import { setLocale, signOut } from '~/server/functions'
import { Avatar } from './Avatar'

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className="flex items-center gap-[3px]">
        <i className="h-3 w-1 rounded-[1px] bg-steel" />
        <i className="h-4.5 w-1.5 rounded-[2px] bg-yellow" />
        <i className="h-7 w-1.5 rounded-[2px] bg-red" />
      </span>
      <span className="display text-2xl leading-none">Swooll</span>
    </span>
  )
}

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
      await router.navigate({ to: '/' })
      await reload()
    },
  })

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#content" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">
        {t('nav.skip')}
      </a>
      <header className="wrap flex h-18 items-center justify-between gap-4">
        <Link to="/" aria-label={t('nav.home')}>
          <Logo />
        </Link>
        <nav className="flex items-center gap-2 sm:gap-3">
          {account ? (
            <>
              <button type="button" className="btn text-mute hover:text-chalk max-sm:px-3" onClick={() => logout.mutate()}>
                {t('nav.logout')}
              </button>
              <Link to="/@{$username}" params={{ username: account.username }} aria-label={t('nav.profile')}>
                <Avatar person={account} />
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="btn hover:bg-rack max-sm:px-3">
                {t('nav.login')}
              </Link>
              <Link to="/signup" className="btn btn-line max-sm:hidden">
                {t('nav.join')}
              </Link>
            </>
          )}
        </nav>
      </header>
      <main id="content" className="flex flex-1 flex-col">
        {children}
      </main>
      <footer className="wrap mt-20 flex flex-wrap items-center justify-between gap-6 border-t border-edge py-8">
        <Logo />
        <label className="flex items-center gap-3 text-sm text-mute">
          {t('nav.language')}
          <select
            value={locale}
            onChange={(event) => language.mutate(event.target.value)}
            className="h-11 rounded-md border border-edge bg-floor px-3 text-chalk"
          >
            {Object.entries(LOCALES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </footer>
    </div>
  )
}
