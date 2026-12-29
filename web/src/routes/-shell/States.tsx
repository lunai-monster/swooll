import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Link, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'

export function Missing() {
  const { account, t } = useSession()
  return (
    <section className="relative isolate grid flex-1 content-end pb-16 gap-5 px-4 pt-28 md:px-8">
      <Dither frame="screen" kind="ripple" seed="lost" level={0.6} at={[0.72, 0.36]} clear="left bottom top" moving className="absolute inset-0 -z-10" />
      <h1 className="display max-w-[12ch] text-headline">{t('error.missing')}</h1>
      <p className="max-w-[55ch] text-lg text-mute">
        {t('error.missingBody')} {!account && t('error.missingLogin')}
      </p>
      <p className="flex flex-wrap gap-3">
        <Link to="/" className="btn btn-main">
          {t('error.home')}
        </Link>
        {!account && (
          <Link to="/login" className="btn btn-soft">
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
  const { reset } = useQueryErrorResetBoundary()
  useEffect(reset, [reset])
  return (
    <section className="relative isolate grid flex-1 content-end pb-16 justify-items-start gap-5 px-4 pt-28 md:px-8">
      <Dither frame="screen" kind="ripple" seed="lost" level={0.6} at={[0.72, 0.36]} clear="left bottom top" moving className="absolute inset-0 -z-10" />
      <h1 className="display max-w-[12ch] text-headline">{t('error.broken')}</h1>
      <p className="max-w-[55ch] text-lg text-mute">{t('error.brokenBody')}</p>
      <button type="button" className="btn btn-main" onClick={() => router.invalidate()}>
        {t('error.retry')}
      </button>
    </section>
  )
}
