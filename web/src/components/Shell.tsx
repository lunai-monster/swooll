import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useMatchRoute } from '@tanstack/react-router'
import { type ReactNode, useRef } from 'react'
import { conversationsQuery, unreadQuery } from '~/lib/queries'
import { useFeedStyle } from '~/lib/useFeedStyle'
import { useSession } from '~/lib/session'
import { useChannel } from '~/lib/useChannel'
import { Icon } from './Icon'
import { LanguageSelect } from './Language'

const ARC = 'M100-14A101 101 0 0 0-100-10C-99 14-62 40-10 41C-40 36-60 14-60-12C-60-44-32-64 2-64C42-64 78-48 100-14Z'

export function Logo() {
  return (
    <span className="group flex items-center gap-2.5">
      <svg
        viewBox="-104 -114 208 228"
        className="size-9 transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:rotate-180"
        aria-hidden="true"
      >
        <path fill="currentColor" d={ARC} />
        <path transform="rotate(180)" d={ARC} className="fill-glow" />
      </svg>
      <span className="text-2xl font-semibold tracking-[-0.025em]">Swooll</span>
    </span>
  )
}

const ITEM =
  'relative flex items-center gap-2 font-medium whitespace-nowrap transition-opacity hover:opacity-100 max-md:min-h-14 max-md:flex-1 max-md:flex-col max-md:justify-center max-md:gap-1 max-md:text-xs md:min-h-11 md:opacity-80 aria-[current=page]:opacity-100 aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-current max-md:aria-[current=page]:text-glow max-md:aria-[current=page]:after:inset-x-6 max-md:aria-[current=page]:after:top-0 md:aria-[current=page]:after:bottom-1.5'
const TOOL = 'relative grid size-11 place-items-center rounded-lg hover:bg-white/15 has-focus-visible:outline-2 has-focus-visible:outline-glow'

function Inbox() {
  const { t } = useSession()
  const client = useQueryClient()
  const { data: unread } = useQuery(unreadQuery)
  const { data: conversations } = useQuery(conversationsQuery)
  const waiting = conversations?.some((conversation) => conversation.unread_count > 0)
  const count = (value: number) => client.setQueryData(unreadQuery.queryKey, value)
  useChannel('me', {
    onJoin: (reply) => count(reply.unread_notifications),
    onEvent: (event, payload) => {
      if (event.startsWith('notification')) count(payload.unread_count)
      if (event === 'notification.created') void client.invalidateQueries({ queryKey: ['notifications'] })
      if (event.startsWith('message') || event.startsWith('conversation'))
        void client.invalidateQueries({ queryKey: ['conversations'] })
      if (event.startsWith('post') || event.startsWith('workout') || event.startsWith('relations'))
        void client.invalidateQueries({ queryKey: ['home'] })
    },
  })
  return (
    <>
      <Link to="/messages" aria-label={t('nav.messages')} title={t('nav.messages')} className={TOOL}>
        <Icon name="comment" />
        {waiting && <i className="absolute top-1.5 right-1.5 size-3 rounded-full border-2 border-page bg-glow" />}
      </Link>
      <Link to="/activity" aria-label={t('nav.activity')} title={t('nav.activity')} className={TOOL}>
        <Icon name="bell" />
        {unread > 0 && (
          <b className="absolute top-0.5 right-0 min-w-5 rounded-md bg-white px-1 text-center text-xs/5 font-semibold text-page">
            {Math.min(unread, 99)}
          </b>
        )}
      </Link>
    </>
  )
}

function FeedSwitch() {
  const { t, feed } = useSession()
  const change = useFeedStyle()
  const menu = useRef<HTMLDivElement>(null)
  const home = useMatchRoute()({ to: '/' })
  if (!home) return null
  return (
    <>
      <button type="button" popoverTarget="feed-style" aria-label={t('feed.style')} title={t('feed.style')} className={TOOL}>
        <Icon name={feed} />
      </button>
      <div
        ref={menu}
        id="feed-style"
        popover="auto"
        className="fixed inset-auto top-18 right-4 w-60 rounded-3xl bg-soft p-2 text-ink md:right-8"
      >
        {(['list', 'line', 'stage'] as const).map((style) => (
          <button
            key={style}
            type="button"
            aria-pressed={feed === style}
            onClick={() => {
              menu.current?.hidePopover()
              if (style !== feed) change(style)
            }}
            className="flex min-h-13 w-full items-center gap-3.5 rounded-2xl px-3.5 text-lg font-medium hover:bg-line aria-pressed:bg-volt"
          >
            <Icon name={style} />
            {t(`feed.${style}`)}
            {feed === style && <Icon name="check" className="ml-auto size-5" />}
          </button>
        ))}
      </div>
    </>
  )
}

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
        <nav className="flex border-line max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:border-t max-md:bg-page md:ml-auto md:items-center md:gap-8">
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
