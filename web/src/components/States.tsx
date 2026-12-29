import { Link, useRouter } from '@tanstack/react-router'
import { useSession } from '~/lib/session'
import { Barbell } from './Barbell'

export function Missing() {
  const { account, t } = useSession()
  return (
    <section className="wrap grid flex-1 content-center gap-6 py-16">
      <Barbell plates={[]} unit="kg" label="" className="max-w-xl" />
      <h1 className="display text-5xl sm:text-7xl">{t('error.missing')}</h1>
      <p className="max-w-[55ch] text-lg text-mute">
        {t('error.missingBody')} {!account && t('error.missingLogin')}
      </p>
      <p className="flex flex-wrap gap-3">
        <Link to="/" className="btn btn-main">
          {t('error.home')}
        </Link>
        {!account && (
          <Link to="/login" className="btn btn-line">
            {t('nav.login')}
          </Link>
        )}
      </p>
    </section>
  )
}

export function Broken() {
  const { t } = useSession()
  const router = useRouter()
  return (
    <section className="wrap grid flex-1 content-center justify-items-start gap-6 py-16">
      <h1 className="display text-5xl sm:text-7xl">{t('error.broken')}</h1>
      <p className="max-w-[55ch] text-lg text-mute">{t('error.brokenBody')}</p>
      <button type="button" className="btn btn-main" onClick={() => router.invalidate()}>
        {t('error.retry')}
      </button>
    </section>
  )
}
