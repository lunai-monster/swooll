import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import type { Soul } from '~/features/floor/crowd'
import { pinCircle } from '~/features/floor/floor.functions'
import { ICONS, titleOf } from '~/features/floor/topics'
import type { Circle } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { Reasons } from './Reasons'

const FACES = 5
const TOOL = 'press grid size-11 shrink-0 place-items-center rounded-xl text-mute hover:bg-soft hover:text-ink'

type Props = { circle: Circle | undefined; present: Soul[]; thoughts: Record<string, number>; onBack: (() => void) | null; shelf: { count: number; open: () => void } | null; onFind: () => void; onClose: (() => void) | null }

export function Header({ circle, present, thoughts, onBack, shelf, onFind, onClose }: Props) {
  const { t, account } = useSession()
  const pin = useAction((active: boolean) => pinCircle({ data: { id: circle?.id ?? '', active } }))
  const [asking, setAsking] = useState(false)
  return (
    <header className="border-b border-line">
      <div className="flex items-center gap-2 px-2 py-2 md:px-3">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label={t('post.back')} title={t('post.back')} className={TOOL}>
            <Icon name="back" />
          </button>
        ) : (
          <span className="grid size-11 shrink-0 place-items-center text-glow">{circle && <Icon name={ICONS[circle.topic]} className="size-6.5" />}</span>
        )}
        <div className="min-w-0 flex-1 leading-tight">
          <h2 className="truncate text-lg font-semibold tracking-[-0.015em]">{circle && titleOf(t, circle)}</h2>
          <p className="truncate text-sm text-mute">
            {circle && !circle.home && `${t(`floor.topic.${circle.topic}`)} · `}
            {t('floor.people', { count: present.length })}
          </p>
        </div>
        <button type="button" onClick={onFind} aria-label={t('floor.find')} title={t('floor.find')} className={TOOL}>
          <Icon name="find" className="size-5.5" />
        </button>
        {shelf && (
          <button type="button" onClick={shelf.open} className="press flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 font-semibold text-glow hover:bg-soft xl:hidden">
            <Icon name="branch" className="size-5" />
            <span className="max-sm:sr-only">{t('floor.discussions')}</span>
            {shelf.count > 0 && <span className="tabular-nums">{shelf.count}</span>}
          </button>
        )}
        <span aria-hidden="true" className="flex shrink-0 max-sm:hidden xl:hidden -space-x-2">
          {present.slice(0, FACES).map(({ user }) => (
            <span key={user.id} className={thoughts[user.id] ? 'hopping' : ''}>
              <Avatar person={user} className="pop size-9 text-sm outline-3 outline-card" />
            </span>
          ))}
        </span>
        {present.length > FACES && <b className="text-sm font-semibold text-mute">+{present.length - FACES}</b>}
        {circle && !circle.home && account?.role === 'moderator' && (
          <button type="button" aria-pressed={circle.pinned} disabled={pin.pending} onClick={() => pin.run(!circle.pinned)} aria-label={t('floor.pin')} title={t('floor.pin')} className={`${TOOL} aria-pressed:text-glow`}>
            <Icon name="pin" className="size-5" />
          </button>
        )}
        {circle?.user && circle.user.id !== account?.id && (
          <button type="button" aria-expanded={asking} onClick={() => setAsking(!asking)} aria-label={t('floor.reportCircle')} title={t('floor.reportCircle')} className={TOOL}>
            <Icon name="flag" className="size-5" />
          </button>
        )}
        {onClose && (
          <button type="button" onClick={onClose} aria-label={t('floor.close')} title={t('floor.close')} className={`${TOOL} hover:text-danger`}>
            <Icon name="trash" className="size-5" />
          </button>
        )}
      </div>
      {asking && circle && <Reasons target={{ kind: 'circle', id: circle.id }} onDone={() => setAsking(false)} />}
    </header>
  )
}
