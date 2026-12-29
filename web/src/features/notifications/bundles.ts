import type { Notification } from './types'

export type Bundle = { lead: Notification; actors: Notification['actor'][]; fresh: boolean }

const themeOf = ({ kind, post_id, remark_id }: Notification) => (kind === 'follow' ? kind : `${kind} ${post_id ?? remark_id}`)

export function bundlesOf(notifications: Notification[]): Bundle[] {
  const bundles = new Map<string, Bundle>()
  for (const item of notifications) {
    const fresh = item.read_at === null
    const key = `${fresh} ${themeOf(item)}`
    const known = bundles.get(key)
    if (!known) bundles.set(key, { lead: item, actors: [item.actor], fresh })
    else if (!known.actors.some(({ id }) => id === item.actor.id)) known.actors.push(item.actor)
  }
  return [...bundles.values()]
}
