import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { peopleQuery } from '~/features/people/queries'
import { useSession } from '~/features/session/useSession'

export function People({ term }: { term: string }) {
  const { t } = useSession()
  const { data: people } = useQuery(peopleQuery(term))
  if (!people) return null
  if (people.length === 0) return <p className="text-xl">{t('search.none', { term })}</p>
  return (
    <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      {people.map((person) => (
        <li key={person.id}>
          <Link to="/@{$username}" params={{ username: person.username }} className="flex items-center gap-3 hover:text-glow">
            <Avatar person={person} className="size-14 text-xl" />
            <span className="min-w-0">
              <span className="block truncate text-lg font-semibold">{person.name}</span>
              <span className="block truncate text-sm text-mute">@{person.username}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
