import { useTranslation } from 'react-i18next'

export function Typing({ names, className = '' }: { names: string[]; className?: string }) {
  const { t } = useTranslation()
  return (
    <p aria-live="polite" className={`flex h-6 items-center gap-2 text-sm text-mute ${className}`}>
      {names.length > 0 && (
        <>
          <span className="flex gap-1" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <i key={dot} className="bob size-1.5 rounded-full bg-glow" style={{ animationDelay: `${dot * 140}ms` }} />
            ))}
          </span>
          <span className="truncate">{names.length === 1 ? t('live.typing', { name: names[0] }) : t('live.typingMany')}</span>
        </>
      )}
    </p>
  )
}
