import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import { dropRemark } from '~/features/floor/cache'
import { deleteRemark } from '~/features/floor/floor.functions'
import type { Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { readBlocks } from '~/features/text/parse'
import { RichText } from '~/features/text/RichText'
import { ago } from '~/lib/format'
import { useAction } from '~/lib/useAction'
import { Reasons } from './Reasons'

const ACTION = 'press flex min-h-9 items-center gap-1.5 rounded-lg bg-page/50 px-3 text-sm font-semibold hover:bg-line'

export function Words({ remark, follows, onBranch }: { remark: Remark; follows: boolean; onBranch: () => void }) {
  const { t, account, locale } = useSession()
  const client = useQueryClient()
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  const blocks = useMemo(() => readBlocks(remark.body), [remark.body])
  const remove = useAction(
    () => deleteRemark({ data: remark.id }),
    () => dropRemark(client, remark.circle_id, remark.id),
  )
  const { user } = remark
  return (
    <li data-remark={remark.id} className={`land group relative flex gap-3 rounded-xl px-2 py-0.5 hover:bg-soft/60 ${follows ? '' : 'mt-3'} ${open ? 'bg-soft/60' : ''}`}>
      <span className="w-9 shrink-0">
        {!follows && (
          <Link to="/@{$username}" params={{ username: user.username }} aria-label={user.name}>
            <Avatar person={user} className="size-9 text-sm" />
          </Link>
        )}
      </span>
      <div className="min-w-0 flex-1">
        {!follows && (
          <p className="flex items-baseline gap-2 pr-8">
            <span className="truncate font-semibold">{user.name}</span>
            <time dateTime={remark.created_at} suppressHydrationWarning className="shrink-0 text-xs text-mute">
              {ago(remark.created_at, locale)}
            </time>
          </p>
        )}
        <RichText blocks={blocks} className="pr-8 has-[strong]:font-normal" />
        {open && (
          <div className="drop flex flex-wrap gap-1.5 py-2">
            <button type="button" onClick={onBranch} className={ACTION}>
              <Icon name="branch" className="size-4" />
              {t('floor.branch')}
            </button>
            {user.id === account?.id ? (
              <button type="button" disabled={remove.pending} onClick={() => remove.run()} className={`${ACTION} text-danger`}>
                <Icon name="trash" className="size-4" />
                {t('floor.erase')}
              </button>
            ) : (
              <button type="button" aria-expanded={asking} onClick={() => setAsking(!asking)} className={ACTION}>
                <Icon name="flag" className="size-4" />
                {t('floor.report')}
              </button>
            )}
          </div>
        )}
        {open && asking && <Reasons target={{ kind: 'remark', id: remark.id }} onDone={() => setAsking(false)} />}
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-label={t('floor.options')}
        onClick={() => setOpen(!open)}
        className="press absolute top-0 right-1 grid size-8 place-items-center rounded-lg text-mute hover:bg-line hover:text-ink focus-visible:opacity-100 aria-expanded:opacity-100 md:opacity-0 md:group-hover:opacity-100"
      >
        <Icon name="more" className="size-5" />
      </button>
    </li>
  )
}
