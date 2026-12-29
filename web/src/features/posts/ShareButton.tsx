import { useState } from 'react'
import { Icon } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'
import { ACTION } from './action'
import type { Post } from './types'

export function ShareButton({ post }: { post: Post }) {
  const { t } = useSession()
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = `${location.origin}/p/${post.id}`
    if (matchMedia('(pointer: coarse)').matches && navigator.share)
      return navigator.share({ url, title: t('post.title', { name: post.user.name }) })
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <button
      type="button"
      title={t('post.share')}
      onClick={() => void share().catch(() => {})}
      className={`${ACTION} bg-current/10 hover:bg-current/20`}
    >
      <Icon key={String(copied)} name={copied ? 'check' : 'share'} className={copied ? 'pop size-6' : undefined} />
      <span className="sr-only" aria-live="polite">
        {copied ? t('post.copied') : t('post.share')}
      </span>
    </button>
  )
}
