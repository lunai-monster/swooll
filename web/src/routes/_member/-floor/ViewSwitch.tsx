import { useQueryClient } from '@tanstack/react-query'
import { sessionQuery } from '~/features/session/queries'
import { type FloorView, setFloorView } from '~/features/session/session.functions'
import { useSession } from '~/features/session/useSession'

export function ViewSwitch({ crowd }: { crowd: number }) {
  const { t, floor } = useSession()
  const client = useQueryClient()
  const change = (view: FloorView) => {
    client.setQueryData(sessionQuery.queryKey, (session) => session && { ...session, floor: view })
    void setFloorView({ data: view })
  }
  return (
    <div className="flex items-end justify-between gap-3">
      <div role="group" aria-label={t('floor.view')} className="flex gap-4">
        {(['forum', 'map'] as const).map((view) => (
          <button
            key={view}
            type="button"
            aria-pressed={floor === view}
            onClick={() => floor !== view && change(view)}
            className="press display min-h-11 origin-bottom-left text-[1.75rem] text-mute/70 hover:text-ink aria-pressed:text-ink"
          >
            {t(`floor.${view}`)}
          </button>
        ))}
      </div>
      <p className="flex items-center gap-2 pb-2.5 text-sm font-medium text-mute" title={t('floor.now', { count: crowd })}>
        <i aria-hidden="true" className="beat size-2 rounded-full bg-glow" />
        <span className="tabular-nums" aria-hidden="true">
          {crowd}
        </span>
        <span className="sr-only">{t('floor.now', { count: crowd })}</span>
      </p>
    </div>
  )
}
