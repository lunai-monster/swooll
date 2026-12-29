import { expect, it } from 'vitest'
import en from '~/locales/en.json'
import es from '~/locales/es.json'
import pt from '~/locales/pt-BR.json'
import { matchLocale } from './locale'

const keys = (value: object, path = ''): string[] =>
  Object.entries(value).flatMap(([key, child]) =>
    typeof child === 'object' ? keys(child, `${path}${key}.`) : `${path}${key}`,
  )
const holes = (value: object) => [...JSON.stringify(value).matchAll(/{{\w+}}/g)].map(String).sort()

it('follows the browser preference', () => {
  expect(matchLocale('fr-FR,pt-PT;q=0.8,en;q=0.9')).toBe('en')
  expect(matchLocale('pt-PT,en;q=0.5')).toBe('pt-BR')
  expect(matchLocale('es-419')).toBe('es')
  expect(matchLocale('ja')).toBe('en')
  expect(matchLocale(null)).toBe('en')
})

it('has every text in every language', () => {
  for (const other of [pt, es]) {
    expect(keys(other)).toEqual(keys(en))
    expect(holes(other)).toEqual(holes(en))
  }
})
