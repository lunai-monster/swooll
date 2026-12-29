import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { byActivity } from '~/features/gyms/gyms'
import { gymsQuery } from '~/features/gyms/queries'
import { useSession } from '~/features/session/useSession'

export function Gyms() {
  const { t } = useSession()
  const { data } = useQuery(gymsQuery(''))
  const busy = byActivity(data ?? []).slice(0, 4)
  if (busy.length === 0) return null
  return (
    <section className="max-lg:hidden">
      <h2 className="mb-3 font-semibold">{t('gyms.now')}</h2>
      <ul className="grid gap-2">
        {busy.map((gym) => (
          <li key={gym.id}>
            <Link to="/gyms/$id" params={{ id: gym.id }} className="flex items-center gap-4 rounded-2xl bg-card px-4 py-3 hover:bg-soft">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{gym.name}</span>
                <span className="block truncate text-sm text-mute">{gym.city}</span>
              </span>
              {gym.active_count > 0 && (
                <>
                  <span className="figure text-3xl" aria-hidden="true">
                    {gym.active_count}
                  </span>
                  <span className="sr-only">
                    {gym.active_count} {t('gyms.here', { count: gym.active_count })}
                  </span>
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
