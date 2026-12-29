import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Choice } from '~/components/form/Choice'
import { Field } from '~/components/form/Field'
import { fieldError, FormError } from '~/components/form/FormError'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import { explainUpload, upload } from '~/features/media/upload'
import { type ProfileChanges, updateMe } from '~/features/session/session.functions'
import type { Account } from '~/features/session/types'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { Panel } from './Panel'
import { useStoreAccount } from './useStoreAccount'

export function ProfileForm({ account }: { account: Account }) {
  const { t } = useSession()
  const store = useStoreAccount()
  const [units, setUnits] = useState(account.unit_system)
  const save = useAction((data: ProfileChanges) => updateMe({ data }), store)
  const photo = useAction(async (file: File) => {
    const media = await upload(file)
    return media.ok ? updateMe({ data: { avatar_media_id: media.data.id } }) : media
  }, store)
  const failed = explainUpload(photo.error, t('create.uploadFailed'))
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
            aria-busy={photo.pending} disabled={photo.pending}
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
          <button type="submit" aria-busy={save.pending} disabled={save.pending} className="btn btn-main px-7">
            {t('settings.save')}
          </button>
          <span role="status">{save.done && !save.pending && t('settings.saved')}</span>
        </div>
      </form>
    </Panel>
  )
}
