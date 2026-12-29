import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Icon } from '~/components/Icon'
import { LanguageSelect } from '~/features/session/LanguageSelect'
import { useSession } from '~/features/session/useSession'
import { FeedSwitch } from './FeedSwitch'
import { Inbox } from './Inbox'
import { Logo } from './Logo'
import { ITEM, TOOL } from './styles'

export function Shell({ children }: { children: ReactNode }) {
  const { account, t } = useSession()

  return (
    <div className="relative min-h-dvh">
      <a href="#content" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0">
        {t('nav.skip')}
      </a>
      <header id="top" style={{ viewTransitionName: 'header' }} className="absolute inset-x-0 top-0 z-30 flex h-18 items-center justify-between gap-6 px-4 md:px-8">
        <Link to="/" aria-label={t('nav.home')}>
          <Logo />
        </Link>
        <nav className="flex border-line max-md:[view-transition-name:tabs] max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:border-t max-md:bg-page md:ml-auto md:items-center md:gap-8">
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
              <Link
                to="/new"
                className={`${ITEM} md:order-last md:rounded-lg md:bg-white md:px-5 md:font-semibold md:text-page md:opacity-100 md:after:hidden`}
              >
                <Icon name="join" className="size-5" />
                {t('nav.new')}
              </Link>
              <Link to="/gyms" className={ITEM}>
                <Icon name="gym" className="size-5 md:hidden" />
                {t('nav.gyms')}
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
        <div className="flex items-center md:ml-2">
          {account ? (
            <>
              <FeedSwitch />
              <Inbox />
            </>
          ) : (
            <label className={TOOL} title={t('nav.language')}>
              <Icon name="globe" />
              <LanguageSelect className="absolute inset-0 w-full cursor-pointer opacity-0" />
            </label>
          )}
        </div>
      </header>
      <main id="content" className="flex min-h-dvh flex-col max-md:pb-14">
        {children}
      </main>
    </div>
  )
}
