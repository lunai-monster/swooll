import { Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Composer } from '~/features/posts/Composer'
import type { Account } from '~/features/session/types'
import { useSession } from '~/features/session/useSession'

export function Opening({ account, suggested, empty, narrow = false }: { account: Account; suggested: boolean; empty: boolean; narrow?: boolean }) {
  const { t } = useSession()
  return (
    <>
      <div data-piece className={`panel flex gap-3 p-4 ${narrow ? 'md:p-8' : 'md:px-6'}`}>
        <Avatar person={account} className="size-11 text-base max-sm:hidden" />
        <div className="min-w-0 flex-1">
          <Composer compact narrow={narrow} />
        </div>
      </div>
      {(suggested || empty) && (
        <div data-piece className="panel flex flex-wrap items-center justify-between gap-4 p-5 md:p-6">
          <p className="max-w-[34ch] text-xl/snug font-medium">{empty ? t('home.empty') : t('home.suggested')}</p>
          <Link to="/explore" className="btn btn-white">
            {t('nav.explore')}
          </Link>
        </div>
      )}
    </>
  )
}
