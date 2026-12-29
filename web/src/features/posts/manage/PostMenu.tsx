import { type CSSProperties, type ReactNode, type ToggleEvent, useId, useRef, useState } from 'react'
import { anchor } from '~/components/anchor'
import { Icon } from '~/components/Icon'
import { useDismiss } from '~/components/useDismiss'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { Audience } from './Audience'
import { Confirm } from './Confirm'
import { EditDialog } from './EditDialog'
import { Report } from './Report'
import { useManage } from './useManage'

type View = 'root' | 'delete' | 'report' | 'block'
type ItemProps = { icon: 'pencil' | 'link' | 'check' | 'trash' | 'flag' | 'ban'; danger?: boolean; onClick: () => void; children: ReactNode }

const HEIGHT = { mine: 336, other: 448 }

function Item({ icon, danger = false, onClick, children }: ItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press group flex min-h-12 w-full items-center gap-3 rounded-xl p-1.5 pr-3 text-left font-semibold ${danger ? 'text-danger hover:bg-danger/12' : 'hover:bg-line'}`}
    >
      <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${danger ? 'bg-danger/12' : 'bg-page/50'}`}>
        <Icon key={icon} name={icon} className={icon === 'check' ? 'pop size-5 text-glow' : 'size-5'} />
      </span>
      <span className="min-w-0 truncate">{children}</span>
    </button>
  )
}

export function PostMenu({ post, className }: { post: Post; className: string }) {
  const { t, account } = useSession()
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  const [view, setView] = useState<View>('root')
  const [moved, setMoved] = useState(false)
  const [copied, setCopied] = useState(false)
  const [editing, setEditing] = useState(false)
  const [spot, setSpot] = useState<CSSProperties>({})
  const { remove, block } = useManage(post, menu)
  const mine = account?.id === post.user.id

  useDismiss(menu, open)

  if (!account) return null

  const prepare = (event: ToggleEvent) => {
    if (event.newState !== 'open') return setOpen(false)
    const height = mine ? HEIGHT.mine : HEIGHT.other
    if (trigger.current) setSpot(anchor(trigger.current.getBoundingClientRect(), height, 320))
    setUsed(true)
    setMoved(false)
    setCopied(false)
    if (!remove.error) setView('root')
    setOpen(true)
  }
  const go = (next: View) => {
    setMoved(true)
    setView(next)
  }
  const back = () => go('root')
  const copy = async () => {
    await navigator.clipboard.writeText(`${location.origin}/p/${post.id}`)
    setCopied(true)
    setTimeout(() => menu.current?.hidePopover(), 900)
  }

  const views: Record<View, () => ReactNode> = {
    root: () => (
      <>
        {mine && <Audience post={post} />}
        {mine && (
          <Item
            icon="pencil"
            onClick={() => {
              menu.current?.hidePopover()
              setEditing(true)
            }}
          >
            {t('post.edit')}
          </Item>
        )}
        <Item icon={copied ? 'check' : 'link'} onClick={() => void copy().catch(() => {})}>
          <span aria-live="polite">{copied ? t('post.copied') : t('post.copyLink')}</span>
        </Item>
        {mine ? (
          <Item icon="trash" danger onClick={() => go('delete')}>
            {t('post.delete')}
          </Item>
        ) : (
          <>
            <Item icon="flag" onClick={() => go('report')}>
              {t('post.report')}
            </Item>
            <Item icon="ban" danger onClick={() => go('block')}>
              {t('post.block', { username: post.user.username })}
            </Item>
          </>
        )}
      </>
    ),
    delete: () => (
      <Confirm
        icon="trash"
        title={t('post.deleteTitle')}
        body={t('post.deleteBody')}
        sure={t('post.deleteSure')}
        pending={remove.pending}
        error={remove.error}
        onSure={() => remove.run()}
        onBack={back}
      />
    ),
    report: () => <Report post={post} onBack={back} />,
    block: () => (
      <Confirm
        icon="ban"
        title={t('post.blockTitle', { name: post.user.name })}
        body={t('post.blockBody')}
        sure={t('post.blockSure')}
        pending={block.pending}
        error={block.error}
        onSure={() => block.run()}
        onBack={back}
      />
    ),
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        popoverTarget={id}
        aria-expanded={open}
        aria-label={t('post.options')}
        title={t('post.options')}
        className={`press grid size-11 shrink-0 place-items-center rounded-xl ${className}`}
      >
        <Icon name="more" />
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={t('post.options')}
        onBeforeToggle={prepare}
        style={spot}
        className="unfold fixed inset-auto w-80 overflow-x-clip overflow-y-auto overscroll-contain rounded-2xl border border-line bg-soft p-1.5 text-base text-ink shadow-2xl"
      >
        {used && (
          <div key={view} className={moved ? 'glide-in' : undefined} style={{ ['--from' as string]: view === 'root' ? '-1.5rem' : '1.5rem' }}>
            {views[view]()}
          </div>
        )}
      </div>
      {editing && <EditDialog post={post} onClose={() => setEditing(false)} />}
    </>
  )
}
