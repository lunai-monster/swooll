import type { Person } from '~/lib/types'

const COLORS = ['var(--color-red)', 'var(--color-blue)', 'var(--color-yellow)', 'var(--color-green)']

export function Avatar({ person, className = 'size-11 text-base' }: { person: Person; className?: string }) {
  const code = [...person.username].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)
  const color = COLORS[code % COLORS.length]
  if (person.avatar_url)
    return <img src={person.avatar_url} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  return (
    <span
      aria-hidden="true"
      className={`${className} display grid shrink-0 place-items-center rounded-full border-[0.28em] bg-rack leading-none`}
      style={{ borderColor: color }}
    >
      {[...person.name][0]}
    </span>
  )
}
