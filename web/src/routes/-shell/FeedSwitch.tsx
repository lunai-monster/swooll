import { useMatchRoute } from '@tanstack/react-router'
import { useRef } from 'react'
import { Icon } from '~/components/Icon'
import { useFeedStyle } from '~/features/feed/useFeedStyle'
import { useSession } from '~/features/session/useSession'
import { TOOL } from './styles'

export function FeedSwitch() {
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
        className="unfold fixed inset-auto top-18 right-4 w-60 rounded-3xl bg-soft p-2 text-ink md:right-8"
      >
        {(['list', 'line', 'stage'] as const).map((style, index) => (
          <button
            key={style}
            type="button"
            aria-pressed={feed === style}
            onClick={() => {
              menu.current?.hidePopover()
              if (style !== feed) change(style)
            }}
            style={{ ['--i' as string]: index }}
            className="press flex min-h-13 w-full items-center gap-3.5 rounded-2xl px-3.5 text-lg font-medium hover:bg-line aria-pressed:bg-volt"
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
