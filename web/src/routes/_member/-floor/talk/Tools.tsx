import { useState } from 'react'
import { Icon } from '~/components/Icon'
import type { Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { EmojiPicker } from './EmojiPicker'
import type { Deeds } from './useTalk'

const QUICK = ['💪', '🔥', '😂']
const TOOL = 'press grid size-9 place-items-center rounded-lg text-mute hover:bg-line hover:text-ink'

type Props = { remark: Remark; mine: boolean; deeds: Deeds; onReport: () => void }

export function Tools({ remark, mine, deeds, onReport }: Props) {
  const { t } = useSession()
  const [sure, setSure] = useState(false)
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(`${location.origin}/floor?c=${remark.circle_id}&m=${remark.id}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const act = [
    { icon: 'reply', label: t('floor.reply'), run: () => deeds.reply(remark) },
    { icon: 'branch', label: t('floor.branch'), run: () => deeds.branch(remark) },
    { icon: copied ? 'check' : 'link', label: copied ? t('post.copied') : t('post.copyLink'), run: () => void copy().catch(() => {}) },
    ...(mine ? (remark.poll ? [] : [{ icon: 'pencil', label: t('floor.edit'), run: () => deeds.edit(remark.id) } as const]) : [{ icon: 'flag', label: t('floor.report'), run: onReport } as const]),
  ] as const
  return (
    <div
      role="toolbar"
      aria-label={t('floor.options')}
      onPointerLeave={() => setSure(false)}
      onClick={(event) => event.stopPropagation()}
      className="absolute -top-4 right-2 z-10 flex rounded-xl border border-line bg-soft p-0.5 opacity-0 shadow-xl transition-opacity duration-100 not-group-hover:not-group-focus-within:not-group-data-open:pointer-events-none group-focus-within:opacity-100 group-hover:opacity-100 group-data-open:opacity-100"
    >
      {QUICK.map((emoji) => (
        <button key={emoji} type="button" aria-label={t('floor.cheer', { emoji })} onClick={() => deeds.react(remark, emoji)} className={`${TOOL} text-lg`}>
          {emoji}
        </button>
      ))}
      <EmojiPicker onPick={(emoji) => deeds.react(remark, emoji)} className={TOOL} />
      {act.map(({ icon, label, run }) => (
        <button key={icon} type="button" aria-label={label} title={label} onClick={run} className={TOOL}>
          <Icon name={icon} className="size-5" />
        </button>
      ))}
      {mine && (
        <button
          type="button"
          aria-label={sure ? t('floor.eraseSure') : t('floor.erase')}
          title={t('floor.erase')}
          onClick={() => (sure ? deeds.erase(remark) : setSure(true))}
          className={sure ? 'press rounded-lg bg-danger px-3 text-sm font-semibold text-page' : `${TOOL} hover:text-danger`}
        >
          {sure ? t('floor.eraseSure') : <Icon name="trash" className="size-5" />}
        </button>
      )}
    </div>
  )
}
