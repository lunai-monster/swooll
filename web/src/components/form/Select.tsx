import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type ToggleEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Icon } from '~/components/Icon'
import { matchPrefix } from './matchPrefix'

const ROW = 44
const GAP = 8
const EDGE = 12
const FRAME = 14
const TALLEST = ROW * 7.5 + FRAME

type Props<T extends string> = {
  label: string
  value: T | ''
  options: readonly (readonly [T, string])[]
  onChange: (value: T) => void
  placeholder?: string
  className: string
  children?: ReactNode
}

function place(trigger: DOMRect, count: number): CSSProperties {
  const wanted = Math.min(TALLEST, count * ROW + FRAME)
  const below = innerHeight - trigger.bottom - GAP - EDGE
  const above = trigger.top - GAP - EDGE
  const up = below < wanted && above > below
  const right = trigger.left + trigger.width / 2 > innerWidth / 2
  return {
    minWidth: Math.max(trigger.width, 208),
    maxWidth: innerWidth - EDGE * 2,
    maxHeight: Math.min(wanted, up ? above : below),
    transformOrigin: `${right ? '100%' : '0'} ${up ? '100%' : '0'}`,
    ...(up ? { bottom: innerHeight - trigger.top + GAP } : { top: trigger.bottom + GAP }),
    ...(right ? { right: Math.max(EDGE, document.documentElement.clientWidth - trigger.right) } : { left: Math.max(EDGE, trigger.left) }),
  }
}

export function Select<T extends string>({ label, value, options, onChange, placeholder = '', className, children }: Props<T>) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const pointing = useRef(false)
  const typed = useRef({ text: '', at: -Infinity })
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [spot, setSpot] = useState<CSSProperties>({})
  const picked = options.findIndex(([key]) => key === value)

  useEffect(() => {
    if (open && !pointing.current) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  useEffect(() => {
    if (!open) return
    const close = () => list.current?.hidePopover()
    window.addEventListener('scroll', close)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close)
      window.removeEventListener('resize', close)
    }
  }, [open])

  const choose = (index: number) => {
    const option = options[index]
    typed.current.at = -Infinity
    list.current?.hidePopover()
    if (option && option[0] !== value) onChange(option[0])
  }

  const prepare = (event: ToggleEvent) => {
    if (event.newState !== 'open') return setOpen(false)
    setSpot(place(trigger.current!.getBoundingClientRect(), options.length))
    pointing.current = false
    setActive(Math.max(0, picked))
    setOpen(true)
    trigger.current!.focus()
  }

  const search = (letter: string, now: number) => {
    const text = now - typed.current.at < 700 ? typed.current.text + letter : letter
    typed.current = { text, at: now }
    const names = options.map(([, name]) => name)
    const found = matchPrefix(names, text, open ? active : picked)
    if (found < 0) return
    if (!open) list.current?.showPopover()
    setActive(found)
  }

  const steer = (event: KeyboardEvent) => {
    const { key } = event
    pointing.current = false
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const searching = event.timeStamp - typed.current.at < 700
    const moves: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      PageDown: active + 6,
      PageUp: active - 6,
      Home: 0,
      End: options.length - 1,
    }
    if (key in moves) {
      event.preventDefault()
      if (open) setActive(Math.max(0, Math.min(options.length - 1, moves[key]!)))
      else list.current?.showPopover()
    } else if (open && (key === 'Enter' || (key === ' ' && !searching))) {
      event.preventDefault()
      choose(active)
    } else if (open && key === 'Tab') {
      list.current?.hidePopover()
    } else if (key.length === 1 && (key !== ' ' || searching)) {
      event.preventDefault()
      search(key, event.timeStamp)
    }
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        popoverTarget={`${id}-list`}
        onKeyDown={steer}
        className={children ? className : `press flex items-center gap-2 text-left ${className}`}
      >
        {children ?? (
          <>
            <span className={`min-w-0 flex-1 truncate ${picked < 0 ? 'text-mute' : ''}`}>{options[picked]?.[1] ?? placeholder}</span>
            <Icon name="down" className={`size-5 ${open ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>
      <ul
        ref={list}
        id={`${id}-list`}
        popover="auto"
        role="listbox"
        aria-label={label}
        onBeforeToggle={prepare}
        onMouseDown={(event) => event.preventDefault()}
        style={spot}
        className="unfold fixed inset-auto overflow-y-auto overscroll-contain scroll-p-1.5 rounded-2xl border border-line bg-soft p-1.5 text-ink shadow-2xl"
      >
        {options.map(([key, name], index) => (
          <li
            key={key}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === picked}
            onPointerMove={() => {
              pointing.current = true
              setActive(index)
            }}
            onClick={() => choose(index)}
            style={{ ['--i' as string]: Math.min(index, 7) }}
            className="relative z-10 flex h-11 cursor-pointer items-center gap-3 px-3 font-medium aria-selected:font-semibold aria-selected:text-glow"
          >
            <span className="min-w-0 flex-1 truncate">{name}</span>
            {index === picked && open && <Icon name="check" className="size-5" />}
          </li>
        ))}
        <li
          role="presentation"
          style={{ transform: `translateY(${active * ROW}px)` }}
          className="pointer-events-none absolute inset-x-1.5 top-1.5 h-11 rounded-[0.625rem] bg-line transition-transform duration-200 ease-(--ease-glide)"
        />
      </ul>
    </>
  )
}
