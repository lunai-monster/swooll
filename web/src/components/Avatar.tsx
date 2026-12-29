import type { Person } from '~/lib/types'

export function Avatar({ person, className = 'size-11 text-base rounded-xl' }: { person: Person; className?: string }) {
  if (person.avatar_url) return <img src={person.avatar_url} alt="" className={`${className} shrink-0 object-cover`} />
  return (
    <span
      aria-hidden="true"
      className={`${className} grid shrink-0 place-items-center bg-deep leading-none font-semibold text-white`}
    >
      {[...person.name][0]}
    </span>
  )
}
