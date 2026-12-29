import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Icon } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'

const ITEM =
  'press aria-[current=page]:stretch relative flex items-center gap-2 font-medium whitespace-nowrap hover:opacity-100 max-md:min-h-14 max-md:flex-1 max-md:flex-col max-md:justify-center max-md:gap-1 max-md:text-xs md:min-h-11 md:opacity-80 aria-[current=page]:opacity-100 aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-current max-md:aria-[current=page]:text-glow max-md:aria-[current=page]:after:inset-x-6 max-md:aria-[current=page]:after:top-0 md:aria-[current=page]:after:bottom-1.5'
const HIGHLIGHT = 'md:order-last md:rounded-lg md:bg-white md:px-5 md:font-semibold md:text-page md:opacity-100 md:after:hidden'

function Label({ icon, children }: { icon: 'circles' | 'home' | 'explore' | 'gym' | 'person' | 'login' | 'join'; children: ReactNode }) {
  return (
    <>
      <Icon name={icon} className="size-5 md:hidden" />
      {children}
    </>
  )
}

function MemberLinks({ username }: { username: string }) {
  const { t } = useSession()
  return (
    <>
      <Link to="/explore" className={ITEM}>
        <Label icon="explore">{t('nav.explore')}</Label>
      </Link>
      <Link to="/floor" className={`${ITEM} max-lg:hidden`}>
        <Label icon="circles">{t('nav.floor')}</Label>
      </Link>
      <Link to="/new" className={`${ITEM} ${HIGHLIGHT}`}>
        <Icon name="join" className="size-5" />
        {t('nav.new')}
      </Link>
      <Link to="/gyms" className={ITEM}>
        <Label icon="gym">{t('nav.gyms')}</Label>
      </Link>
      <Link to="/@{$username}" params={{ username }} className={ITEM}>
        <Label icon="person">{t('nav.profile')}</Label>
      </Link>
    </>
  )
}

function GuestLinks() {
  const { t } = useSession()
  return (
    <>
      <Link to="/login" className={ITEM}>
        <Label icon="login">{t('nav.login')}</Label>
      </Link>
      <Link to="/signup" className={ITEM}>
        <Label icon="join">{t('nav.join')}</Label>
      </Link>
    </>
  )
}

export function Navigation() {
  const { account, t } = useSession()
  return (
    <nav className="flex border-line max-md:[view-transition-name:tabs] max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:border-t max-md:bg-page md:ml-auto md:items-center md:gap-8">
      <Link to="/" className={ITEM}>
        <Label icon="home">{t('nav.start')}</Label>
      </Link>
      {account ? <MemberLinks username={account.username} /> : <GuestLinks />}
    </nav>
  )
}
