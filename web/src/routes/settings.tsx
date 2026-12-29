import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { type ReactNode, useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Choice, Field, fieldError, FormError, INPUT } from '~/components/Form'
import { Icon } from '~/components/Icon'
import { LanguageSelect } from '~/components/Language'
import { privateHead, requireAccount } from '~/lib/guard'
import { sessionQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Account } from '~/lib/types'
import { upload } from '~/lib/upload'
import { useFeedStyle } from '~/lib/useFeedStyle'
import { useAction } from '~/lib/useAction'
import { confirmEmail, type ProfileChanges, requestCode, signOut, updateMe } from '~/server/functions'

export const Route = createFileRoute('/settings')({
  beforeLoad: requireAccount,
  head: privateHead('nav.settings'),
  component: SettingsPage,
})

function useStoreAccount() {
  const client = useQueryClient()
  const router = useRouter()
  return async (account: Account) => {
    client.setQueryData(sessionQuery.queryKey, (session) => session && { ...session, account })
    await Promise.all([client.invalidateQueries({ queryKey: ['profile'] }), client.invalidateQueries({ queryKey: ['home'] })])
    await router.invalidate()
  }
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid content-start gap-5 rounded-card border border-line p-5 md:p-6">
      <h2 className="text-2xl font-medium tracking-tight">{title}</h2>
      {children}
    </section>
  )
}

function ProfileForm({ account }: { account: Account }) {
  const { t } = useSession()
  const store = useStoreAccount()
  const [units, setUnits] = useState(account.unit_system)
  const save = useAction((data: ProfileChanges) => updateMe({ data }), store)
  const photo = useAction(async (file: File) => {
    const media = await upload(file)
    return media.ok ? updateMe({ data: { avatar_media_id: media.data.id } }) : media
  }, store)
  const failed = photo.error?.code === 'upload_failed' ? { ...photo.error, message: t('create.uploadFailed') } : photo.error
  return (
    <Panel title={t('settings.edit')}>
      <div className="flex items-center gap-4">
        <Avatar person={account} className="size-20 text-3xl" />
        <label className="btn btn-soft has-focus-visible:outline-2 has-focus-visible:outline-glow">
          <Icon name="photo" />
          {photo.pending ? t('create.publishing') : t('settings.photo')}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={photo.pending}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) photo.run(file)
            }}
          />
        </label>
      </div>
      <FormError error={failed} />
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          save.run({ name: String(form.get('name')), bio: String(form.get('bio')), unit_system: units })
        }}
      >
        <Field name="name" label={t('auth.name')} defaultValue={account.name} maxLength={60} required error={fieldError(save.error, 'name')} />
        <label className="grid gap-2 font-medium">
          {t('settings.bio')}
          <textarea name="bio" defaultValue={account.bio ?? ''} maxLength={300} rows={3} className={`${INPUT} py-3 font-normal`} />
        </label>
        <Choice
          label={t('settings.units')}
          value={units}
          onChange={setUnits}
          options={[
            ['metric', t('settings.metric')],
            ['imperial', t('settings.imperial')],
          ]}
        />
        <FormError error={save.error} />
        <div className="flex items-center gap-4">
          <button type="submit" disabled={save.pending} className="btn btn-main px-7">
            {t('settings.save')}
          </button>
          <span role="status">{save.done && !save.pending && t('settings.saved')}</span>
        </div>
      </form>
    </Panel>
  )
}

function EmailForm() {
  const { t } = useSession()
  const store = useStoreAccount()
  const request = useAction(() => requestCode())
  const confirm = useAction((code: string) => confirmEmail({ data: code }), store)
  return (
    <section className="grid content-start gap-5 rounded-card bg-volt p-5 md:p-6">
      <h2 className="display text-4xl">{t('settings.confirm')}</h2>
      <p>{t('settings.confirmBody')}</p>
      <button type="button" disabled={request.pending} onClick={() => request.run()} className="btn btn-white justify-self-start">
        {t('settings.send')}
      </button>
      {request.done && <p role="status">{t('settings.sent')}</p>}
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          confirm.run(String(new FormData(event.currentTarget).get('code')).trim())
        }}
      >
        <Field name="code" label={t('settings.code')} autoComplete="one-time-code" inputMode="numeric" required />
        <button type="submit" disabled={confirm.pending} className="btn bg-page hover:bg-card">
          {t('settings.check')}
        </button>
      </form>
      {(request.error ?? confirm.error) && (
        <div className="rounded-lg bg-page">
          <FormError error={request.error ?? confirm.error} />
        </div>
      )}
    </section>
  )
}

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
      <h1 className="display mb-8 text-[clamp(3.500rem,11vw,10rem)]">{t('nav.settings')}</h1>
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
                ['list', t('feed.listShort')],
                ['stage', t('feed.stageShort')],
              ]}
            />
          </Panel>
          <Panel title={t('nav.language')}>
            <LanguageSelect className={`${INPUT} h-12`} />
          </Panel>
          <button type="button" disabled={logout.pending} onClick={() => logout.run()} className="btn btn-soft min-h-13">
            <Icon name="logout" />
            {t('nav.logout')}
          </button>
        </div>
      </div>
    </div>
  )
}
