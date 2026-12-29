import { useQuery } from '@tanstack/react-query'
import { type KeyboardEvent, useState } from 'react'
import { peopleQuery } from '~/features/people/queries'
import type { Person } from '~/features/people/types'
import { useSession } from '~/features/session/useSession'
import type { Kind } from '../parse'
import { insertDivider, insertLift, type Query, queryAt, replace, type State, toggleKind } from './doc'
import type { EditorHandle } from './mount'
import { pixelOf } from './surface'

const COMMANDS = [
  ['lift', '100kg x 5'],
  ['title', '#'],
  ['heading', '##'],
  ['bullets', '-'],
  ['number', '1.'],
  ['todo', '[]'],
  ['quote', '>'],
  ['divider', '---'],
  ['paragraph', ''],
] as const

export type Command = (typeof COMMANDS)[number]
export type Item = { kind: 'command'; command: Command } | { kind: 'person'; person: Person }
type Open = { query: Query; caret: State['to']; x: number; y: number }

const KIND: Partial<Record<Command[0], Kind>> = { title: 'title', heading: 'heading', bullets: 'bullet', number: 'number', todo: 'todo', quote: 'quote', paragraph: 'plain' }
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function runCommand(name: Command[0], unit: string) {
  return (state: State): State => {
    if (name === 'lift') return insertLift(state, unit)
    if (name === 'divider') return insertDivider(state)
    return toggleKind(state, KIND[name] ?? 'plain')
  }
}

export function useMenu(editor: () => EditorHandle | null) {
  const { t, unit } = useSession()
  const [open, setOpen] = useState<Open | null>(null)
  const [active, setActive] = useState(0)
  const query = open?.query
  const { data } = useQuery(peopleQuery(query?.kind === 'mention' ? query.term : ''))
  const items: Item[] =
    query?.kind === 'mention'
      ? (data ?? []).slice(0, 5).map((person) => ({ kind: 'person', person }))
      : query
        ? COMMANDS.filter(([name]) => fold(t(`format.${name}`)).split(' ').some((word) => word.startsWith(fold(query.term)))).map((command) => ({
            kind: 'command',
            command,
          }))
        : []

  const close = () => setOpen(null)

  const look = (root: HTMLElement, state: State | null) => {
    const found = state && queryAt(state)
    if (!found) return close()
    setOpen((before) => {
      if (before?.query.term !== found.term || before.query.kind !== found.kind) setActive(0)
      return { query: found, caret: state.to, ...pixelOf(root, found.from) }
    })
  }

  const choose = (item: Item) => {
    if (!open) return
    const { query, caret } = open
    editor()?.change(({ doc }) => {
      const typed = { doc, from: query.from, to: caret }
      if (item.kind === 'person') return replace(typed, `@${item.person.username} `)
      return runCommand(item.command[0], unit)(replace(typed, ''))
    })
    close()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const item = items[active]
    if (!item || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown') setActive((active + 1) % items.length)
    else if (event.key === 'ArrowUp') setActive((active - 1 + items.length) % items.length)
    else if (event.key === 'Enter' || event.key === 'Tab') choose(item)
    else if (event.key === 'Escape') close()
    else return
    event.preventDefault()
  }

  return { open, items, active, look, choose, onKeyDown }
}
