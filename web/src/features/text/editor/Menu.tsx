import { useEffect, useRef } from 'react'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'
import type { Item } from './useMenu'

type Props = { id: string; items: Item[]; active: number; x: number; y: number; onChoose: (item: Item) => void }

function Content({ item }: { item: Item }) {
  const { t } = useSession()
  if (item.kind === 'person')
    return (
      <>
        <Avatar person={item.person} className="size-9 text-sm" />
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-semibold">{item.person.name}</span>
          <span className="block truncate text-sm opacity-70">@{item.person.username}</span>
        </span>
      </>
    )
  const [name, hint] = item.command
  return (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-page/50">
        <Icon name={name === 'lift' ? 'gym' : name} className="size-5" />
      </span>
      <span className="flex-1 font-semibold">{t(`format.${name}`)}</span>
      <span className="text-sm opacity-60">{hint}</span>
    </>
  )
}

export function Menu({ id, items, active, x, y, onChoose }: Props) {
  const { t } = useSession()
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    void list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active])
  return (
    <ul
      ref={list}
      id={id}
      role="listbox"
      aria-label={t('format.menu')}
      className="drop absolute z-20 max-h-72 w-72 max-w-full overflow-y-auto rounded-xl border border-line bg-soft p-1.5 shadow-2xl [scrollbar-width:none]"
      style={{ top: y + 6, left: `min(${x}px, max(0px, 100% - 18rem))` }}
    >
      {items.map((item, index) => (
        <li
          key={item.kind === 'person' ? item.person.id : item.command[0]}
          id={`${id}-${index}`}
          role="option"
          aria-selected={index === active}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => onChoose(item)}
          className="flex cursor-pointer items-center gap-3 rounded-lg p-1.5 pr-3 text-base hover:bg-line aria-selected:bg-volt"
        >
          <Content item={item} />
        </li>
      ))}
    </ul>
  )
}
