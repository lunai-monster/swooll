const HERE = 'http://here.invalid'

export function innerPath(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('/') || !URL.canParse(value, HERE)) return undefined
  const { origin, pathname, search, hash } = new URL(value, HERE)
  return origin === HERE && !pathname.startsWith('//') ? pathname + search + hash : undefined
}
