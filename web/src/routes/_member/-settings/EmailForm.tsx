import { Field } from '~/components/form/Field'
import { FormError } from '~/components/form/FormError'
import { confirmEmail, requestCode } from '~/features/session/session.functions'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { useStoreAccount } from './useStoreAccount'

export function EmailForm() {
  const { t } = useSession()
  const store = useStoreAccount()
  const request = useAction(() => requestCode())
  const confirm = useAction((code: string) => confirmEmail({ data: code }), store)
  return (
    <section className="grid content-start gap-5 rounded-3xl tone-volt p-5 md:p-6">
      <h2 className="display text-4xl">{t('settings.confirm')}</h2>
      <p>{t('settings.confirmBody')}</p>
      <button type="button" aria-busy={request.pending} disabled={request.pending} onClick={() => request.run()} className="btn btn-white justify-self-start">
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
        <button type="submit" aria-busy={confirm.pending} disabled={confirm.pending} className="btn bg-page hover:bg-card">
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
