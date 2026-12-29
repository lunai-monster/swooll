import i18next, { type i18n } from 'i18next'
import en from '~/locales/en.json'
import es from '~/locales/es.json'
import pt from '~/locales/pt-BR.json'

export const LOCALES = { en: 'English', 'pt-BR': 'Português', es: 'Español' } as const
export type Locale = keyof typeof LOCALES

export function matchLocale(header: string | null | undefined): Locale {
  const wanted = (header ?? '')
    .split(',')
    .map((part) => {
      const [tag = '', ...params] = part.trim().toLowerCase().split(';')
      const quality = params.map((param) => param.trim()).find((param) => param.startsWith('q='))
      return { tag, quality: quality ? Number(quality.slice(2)) || 0 : 1 }
    })
    .filter(({ quality }) => quality > 0)
    .sort((a, b) => b.quality - a.quality)
  for (const { tag } of wanted) {
    if (tag.startsWith('pt')) return 'pt-BR'
    if (tag.startsWith('es')) return 'es'
    if (tag.startsWith('en')) return 'en'
  }
  return 'en'
}

const resources = { en: { translation: en }, 'pt-BR': { translation: pt }, es: { translation: es } }
const instances = new Map<Locale, i18n>()

export function translator(locale: Locale): i18n {
  let instance = instances.get(locale)
  if (!instance) {
    instance = i18next.createInstance({
      lng: locale,
      fallbackLng: 'en',
      resources,
      initAsync: false,
      interpolation: { escapeValue: false },
    })
    void instance.init()
    instances.set(locale, instance)
  }
  return instance
}
