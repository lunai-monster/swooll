import { Link, useRouter } from '@tanstack/react-router'
import { useSession } from '~/lib/session'

export function Missing() {
  const { account, t } = useSession()
  return (
    <section className="grid flex-1 text-white content-center gap-5 p-6 sm:p-12">
      <h1 className="display text-5xl sm:text-7xl">{t('error.missing')}</h1>
      <p className="max-w-[55ch] text-lg text-white/85">
        {t('error.missingBody')} {!account && t('error.missingLogin')}
      </p>
      <p className="flex flex-wrap gap-3">
        <Link to="/" className="btn btn-white">
          {t('error.home')}
        </Link>
        {!account && (
          <Link to="/login" className="btn glass rounded-xl">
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
    <section className="grid flex-1 text-white content-center justify-items-start gap-5 p-6 sm:p-12">
      <h1 className="display text-5xl sm:text-7xl">{t('error.broken')}</h1>
      <p className="max-w-[55ch] text-lg text-white/85">{t('error.brokenBody')}</p>
      <button type="button" className="btn btn-white" onClick={() => router.invalidate()}>
        {t('error.retry')}
      </button>
    </section>
  )
}
