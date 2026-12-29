import { Icon } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'
import type { Kind, Style } from '../parse'
import type { State } from './doc'
import { runCommand } from './useMenu'

const TOOLS = ['lift', 'bold', 'italic', 'mark', 'title', 'bullets', 'todo'] as const
const KINDS: Partial<Record<Kind, string>> = { title: 'title', bullet: 'bullets', todo: 'todo' }

type Props = { kind: Kind | null; styles: Style[]; onStyle: (style: Style) => void; onEdit: (edit: (state: State) => State) => void; className?: string }

export function Tools({ kind, styles, onStyle, onEdit, className = '' }: Props) {
  const { t, unit } = useSession()
  return (
    <div role="toolbar" aria-label={t('format.tools')} className={`-ml-2 flex max-sm:w-full max-sm:justify-between sm:gap-0.5 ${className}`}>
      {TOOLS.map((name, index) => (
        <button
          key={name}
          type="button"
          title={t(`format.${name}`)}
          aria-label={t(`format.${name}`)}
          onPointerDown={(event) => event.preventDefault()}
          aria-pressed={name === 'lift' ? undefined : (kind !== null && KINDS[kind] === name) || styles.some((style) => style === name)}
          onClick={() => (name === 'bold' || name === 'italic' || name === 'mark' ? onStyle(name) : onEdit(runCommand(name, unit)))}
          style={{ animationDelay: `${index * 28}ms` }}
          className={`press drop flex h-10 min-w-8 items-center justify-center gap-1.5 rounded-lg px-1.5 hover:bg-line sm:min-w-10 sm:px-2 ${name === 'lift' ? 'pr-3 font-semibold text-glow' : 'text-mute hover:text-ink aria-pressed:bg-volt aria-pressed:text-ink'}`}
        >
          <Icon name={name === 'lift' ? 'gym' : name} className="size-5" />
          {name === 'lift' && t('format.lift')}
        </button>
      ))}
    </div>
  )
}
