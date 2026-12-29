import { hash } from '~/lib/hash'

type Face = { name: string; username: string; avatar_url: string | null }

const SKIES = [
  'bg-glow text-page',
  'bg-[#3d62ff] text-white',
  'bg-ice text-volt',
  'bg-[#0f7fd6] text-white',
  'bg-[#8fb0ff] text-page',
]

export function Avatar({ person, className = 'size-11 text-base' }: { person: Face; className?: string }) {
  if (person.avatar_url)
    return <img data-face src={person.avatar_url} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  return (
    <span
      data-face
      aria-hidden="true"
      className={`${className} grid shrink-0 place-items-center rounded-full leading-none font-bold ${SKIES[hash(person.username) % SKIES.length]}`}
    >
      {[...person.name][0]}
    </span>
  )
}
