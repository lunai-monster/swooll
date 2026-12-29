import type { Session } from '~/server/functions'

type Page = { title: string; description: string; path?: string; image?: string | null; hidden?: boolean }

export function seo(session: Session | undefined, { title, description, path, image, hidden }: Page) {
  const origin = session?.origin ?? ''
  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:site_name', content: 'Swooll' },
      { property: 'og:type', content: 'website' },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:image', content: image ?? `${origin}/og.png` },
      { name: 'twitter:card', content: 'summary_large_image' },
      ...(path === undefined ? [] : [{ property: 'og:url', content: origin + path }]),
      ...(hidden ? [{ name: 'robots', content: 'noindex' }] : []),
    ],
    links: path === undefined ? [] : [{ rel: 'canonical', href: origin + path }],
  }
}
