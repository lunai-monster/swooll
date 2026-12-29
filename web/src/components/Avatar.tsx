import { hash } from './Dither'
import type { Person } from '~/lib/types'

const SKIES = [
  'from-[#59cbff] to-[#2048e8]',
  'from-[#3b6bff] to-[#1a2fa8]',
  'from-[#7f8cff] to-[#2a3fe0]',
  'from-[#2f9dff] to-[#0f2c9c]',
  'from-[#8fb4ff] to-[#3a4fd8]',
]

export function Avatar({ person, className = 'size-11 text-base' }: { person: Person; className?: string }) {
  if (person.avatar_url)
    return <img src={person.avatar_url} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  return (
    <span
      aria-hidden="true"
      className={`${className} grid shrink-0 place-items-center rounded-full bg-linear-to-br leading-none font-bold text-white ${SKIES[hash(person.username) % SKIES.length]}`}
    >
      {[...person.name][0]}
    </span>
  )
}
