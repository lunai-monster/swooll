import { Icon } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'
import { type State, toggleStyle } from './doc'
import { runCommand } from './useMenu'

const TOOLS = [
  ['lift', (unit: string) => runCommand('lift', unit)],
  ['bold', () => (state: State) => toggleStyle(state, 'bold')],
  ['italic', () => (state: State) => toggleStyle(state, 'italic')],
  ['mark', () => (state: State) => toggleStyle(state, 'mark')],
  ['title', (unit: string) => runCommand('title', unit)],
  ['bullets', (unit: string) => runCommand('bullets', unit)],
  ['todo', (unit: string) => runCommand('todo', unit)],
] as const

export function Tools({ onEdit }: { onEdit: (edit: (state: State) => State) => void }) {
  const { t, unit } = useSession()
  return (
    <div role="toolbar" aria-label={t('format.tools')} className="-ml-2 flex max-sm:w-full max-sm:justify-between sm:gap-0.5">
      {TOOLS.map(([name, edit], index) => (
        <button
          key={name}
          type="button"
          title={t(`format.${name}`)}
          aria-label={t(`format.${name}`)}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => onEdit(edit(unit))}
          style={{ animationDelay: `${index * 28}ms` }}
          className={`press drop flex h-10 min-w-8 items-center justify-center gap-1.5 rounded-lg px-1.5 hover:bg-line sm:min-w-10 sm:px-2 ${name === 'lift' ? 'pr-3 font-semibold text-glow' : 'text-mute hover:text-ink'}`}
        >
          <Icon name={name === 'lift' ? 'gym' : name} className="size-5" />
          {name === 'lift' && t('format.lift')}
        </button>
      ))}
    </div>
  )
}
