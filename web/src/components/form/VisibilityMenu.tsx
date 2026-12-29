import { type CSSProperties, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { anchor } from '~/components/anchor'
import { Icon } from '~/components/Icon'
import { useDismiss } from '~/components/useDismiss'
import type { Visibility } from '~/lib/visibility'
import { LOOK, VisibilityChoice } from './VisibilityChoice'

type Props = { value: Visibility; onChange: (value: Visibility) => void; className?: string }

export function VisibilityMenu({ value, onChange, className = '' }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [spot, setSpot] = useState<CSSProperties>({})
  useDismiss(panel, open)
  return (
    <>
      <button
        ref={trigger}
        type="button"
        popoverTarget={id}
        aria-expanded={open}
        aria-label={`${t('create.who')}: ${t(`privacy.${value}`)}`}
        className={`press flex h-11 min-w-0 items-center gap-2 rounded-lg bg-soft px-3 font-semibold hover:bg-line ${className}`}
      >
        <Icon key={value} name={LOOK[value].icon} className="pop size-5 text-glow" />
        <span className="min-w-0 flex-1 truncate text-left">{t(`privacy.${value}`)}</span>
        <Icon name="down" className={`size-4 opacity-70 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={t('create.who')}
        onBeforeToggle={(event) => {
          const opening = event.newState === 'open'
          if (opening && trigger.current) setSpot(anchor(trigger.current.getBoundingClientRect(), 232, 320))
          setOpen(opening)
        }}
        style={spot}
        className="unfold fixed inset-auto w-80 rounded-2xl border border-line bg-soft p-3 text-base text-ink shadow-2xl"
      >
        <VisibilityChoice value={value} onChange={onChange} />
      </div>
    </>
  )
}
