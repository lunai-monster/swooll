import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import type { Soul } from '~/features/floor/crowd'
import type { Circle } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { Reasons } from './Reasons'

const FACES = 5
const TOOL = 'press grid size-11 shrink-0 place-items-center rounded-xl text-mute hover:bg-soft hover:text-ink'

type Props = { circle: Circle | undefined; present: Soul[]; thoughts: Record<string, number>; onBack: () => void; onClose: (() => void) | null }

export function Header({ circle, present, thoughts, onBack, onClose }: Props) {
  const { t, account } = useSession()
  const [asking, setAsking] = useState(false)
  return (
    <header className="border-b border-line">
      <div className="flex items-center gap-2 px-2 py-2 md:px-3">
        <button type="button" onClick={onBack} aria-label={t('floor.leave')} title={t('floor.leave')} className={TOOL}>
          <Icon name="back" />
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          <h2 className="truncate text-lg font-semibold tracking-[-0.015em]">{circle?.title}</h2>
          <p className="text-sm text-mute">{t('floor.people', { count: present.length })}</p>
        </div>
        <span aria-hidden="true" className="flex shrink-0 -space-x-2">
          {present.slice(0, FACES).map(({ user }) => (
            <span key={user.id} className={thoughts[user.id] ? 'hopping' : ''}>
              <Avatar person={user} className="pop size-9 text-sm outline-3 outline-card" />
            </span>
          ))}
        </span>
        {present.length > FACES && <b className="text-sm font-semibold text-mute">+{present.length - FACES}</b>}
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
