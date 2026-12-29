import { Link } from '@tanstack/react-router'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { EXAMPLE } from './example'
import { LiveTag } from './LiveTag'
import { Privacy } from './Privacy'
import { Story } from './Story'
import { Tour } from './Tour'

export function Welcome() {
  const { t } = useSession()
  return (
    <>
      <section className="relative isolate flex min-h-dvh flex-col justify-end gap-10 overflow-hidden px-4 pt-[42dvh] pb-8 md:px-8 md:pt-24">
        <Dither frame="page" kind="vortex" seed="hero" level={0.95} at={[0.66, 0.4]} clear="half bottom" moving className="absolute inset-0 -z-10" />
        <div className="grid items-end gap-x-6 gap-y-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <h1 className="display max-w-[8ch] text-hero">{t('hero.title')}</h1>
            <div className="mt-8 flex flex-col items-start gap-x-8 gap-y-5 lg:flex-row lg:items-center">
              <Link to="/signup" className="btn btn-white min-h-13 px-7 text-lg">
                {t('hero.join')}
              </Link>
              <p className="max-w-[34ch] text-lg/snug md:max-lg:max-w-[22ch]">{t('hero.body')}</p>
            </div>
          </div>
          <LiveTag />
        </div>
      </section>
      <Story sets={EXAMPLE} />
      <div className="grid gap-3 px-4 pt-3 md:px-8 lg:grid-cols-12">
        <Privacy />
        <section className="panel relative isolate flex min-h-120 flex-col justify-between gap-8 overflow-hidden p-6 md:p-8 lg:col-span-7">
          <Dither frame="panel" kind="ridge" seed="gym" level={0.6} clear="top bottom" bright moving className="absolute inset-0 -z-10" />
          <h2 className="display max-w-[12ch] text-section">{t('gym.title')}</h2>
          <p className="max-w-[40ch] text-xl/snug">{t('gym.body')}</p>
        </section>
      </div>
      <Tour />
      <section className="relative isolate flex min-h-dvh flex-col items-start justify-end gap-8 overflow-hidden px-4 pt-[50dvh] pb-24 md:px-8 md:pb-12">
        <Dither still="end"
          src="/photos/lifter.webp"
          focus="50% 0%"
          clear="left bottom top"
          className="absolute top-0 right-0 -z-10 h-[60dvh] w-full md:h-full md:w-[68%]"
        />
        <h2 className="display max-w-[9ch] text-hero">{t('tour.end')}</h2>
        <Link to="/signup" className="btn btn-white min-h-13 px-7 text-lg">
          {t('hero.join')}
        </Link>
      </section>
    </>
  )
}
