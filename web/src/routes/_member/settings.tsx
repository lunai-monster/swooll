import { createFileRoute } from '@tanstack/react-router'
import { Choice } from '~/components/form/Choice'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import { useFeedStyle } from '~/features/feed/useFeedStyle'
import { privateHead } from '~/features/session/head'
import { LanguageSelect } from '~/features/session/LanguageSelect'
import { signOut } from '~/features/session/session.functions'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { Blocked } from './-settings/Blocked'
import { EmailForm } from './-settings/EmailForm'
import { Panel } from './-settings/Panel'
import { ProfileForm } from './-settings/ProfileForm'

export const Route = createFileRoute('/_member/settings')({
  head: privateHead('nav.settings'),
  component: SettingsPage,
})

function SettingsPage() {
  const { t, account, feed } = useSession()
  const changeFeed = useFeedStyle()
  const logout = useAction(async () => {
    await signOut()
    window.location.assign('/')
    return { ok: true as const, data: null }
  })
  if (!account) return null
  return (
    <div className="px-4 pt-24 pb-12 md:px-8 md:pt-28">
      <h1 className="display mb-8 text-headline">{t('nav.settings')}</h1>
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <ProfileForm account={account} />
        <div className="grid gap-3">
          {!account.email_confirmed && <EmailForm />}
          <Panel title={t('nav.start')}>
            <Choice
              label={t('feed.style')}
              value={feed}
              onChange={changeFeed}
              options={[
                ['list', t('feed.list')],
                ['line', t('feed.line')],
                ['stage', t('feed.stage')],
              ]}
            />
          </Panel>
          <Panel title={t('nav.language')}>
            <LanguageSelect className={`${INPUT} h-12`} />
          </Panel>
          <Blocked />
          <button type="button" aria-busy={logout.pending} disabled={logout.pending} onClick={() => logout.run()} className="btn btn-soft min-h-13">
            <Icon name="logout" />
            {t('nav.logout')}
          </button>
        </div>
      </div>
    </div>
  )
}
