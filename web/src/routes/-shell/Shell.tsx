import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Icon } from '~/components/Icon'
import { LanguageSelect } from '~/features/session/LanguageSelect'
import { useSession } from '~/features/session/useSession'
import { FeedSwitch } from './FeedSwitch'
import { Inbox } from './Inbox'
import { Logo } from './Logo'
import { Navigation } from './Navigation'
import { TOOL } from './styles'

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
        <Navigation />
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
