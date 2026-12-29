import { useQuery } from '@tanstack/react-query'
import { type KeyboardEvent, type RefObject, useState } from 'react'
import { peopleQuery } from '~/features/people/queries'
import type { Person } from '~/features/people/types'
import { caretPoint } from './caret'
import { apply, mentionAt } from './edits'

type Search = { term: string; from: number; x: number; y: number }
type Boxes = { box: RefObject<HTMLTextAreaElement | null>; mirror: RefObject<HTMLDivElement | null> }

export function useMention({ box, mirror }: Boxes) {
  const [search, setSearch] = useState<Search | null>(null)
  const [active, setActive] = useState(0)
  const { data } = useQuery(peopleQuery(search?.term ?? ''))
  const people = search ? (data ?? []).slice(0, 5) : []
  const close = () => setSearch(null)

  const look = () => {
    const area = box.current
    const found = area && area.selectionStart === area.selectionEnd ? mentionAt(area.value, area.selectionStart) : null
    if (!found || !mirror.current) return close()
    if (found.term !== search?.term) setActive(0)
    setSearch({ ...found, ...caretPoint(mirror.current, found.from - 1) })
  }

  const choose = (person: Person) => {
    const area = box.current
    if (!area || !search) return
    const after = area.value.slice(area.selectionStart)
    const text = `${person.username}${after.startsWith(' ') ? '' : ' '}`
    const caret = search.from + person.username.length + 1
    apply(area, { value: area.value.slice(0, search.from) + text + after, start: caret, end: caret })
    close()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const person = people[active]
    if (!person) return false
    if (event.key === 'ArrowDown') setActive((active + 1) % people.length)
    else if (event.key === 'ArrowUp') setActive((active - 1 + people.length) % people.length)
    else if ((event.key === 'Enter' && !event.ctrlKey && !event.metaKey) || event.key === 'Tab') choose(person)
    else if (event.key === 'Escape') close()
    else return false
    event.preventDefault()
    return true
  }

  return { people, active, search, look, choose, close, onKeyDown }
}
