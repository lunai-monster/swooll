import { useQuery } from '@tanstack/react-query'
import { Avatar } from '~/components/Avatar'
import { homesKey } from '~/features/feed/keys'
import { blockedKey, profilesKey } from '~/features/people/keys'
import { setBlock } from '~/features/people/people.functions'
import { blockedQuery } from '~/features/people/queries'
import type { Person } from '~/features/people/types'
import { useSession } from '~/features/session/useSession'
import { useToggle } from '~/lib/useToggle'
import { Panel } from './Panel'

function Row({ person }: { person: Person }) {
  const { t } = useSession()
  const block = useToggle(true, (active) => setBlock({ data: { id: person.username, active } }), [blockedKey, homesKey, profilesKey])
  return (
    <li className="flex items-center gap-3">
      <Avatar person={person} className="size-10 text-base" />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-semibold">{person.name}</span>
        <span className="block truncate text-sm text-mute">@{person.username}</span>
      </span>
      <button type="button" aria-busy={block.pending} disabled={block.pending} onClick={block.toggle} className="btn btn-soft px-4">
        {t('settings.unblock')}
      </button>
    </li>
  )
}

export function Blocked() {
  const { t } = useSession()
  const { data } = useQuery(blockedQuery)
  if (!data?.length) return null
  return (
    <Panel title={t('settings.blocked')}>
      <ul className="grid gap-3">
        {data.map((person) => (
          <Row key={person.id} person={person} />
        ))}
      </ul>
    </Panel>
  )
}
