import type { Channel, Socket } from 'phoenix'
import { getSocketPass } from './channel.functions'

export type Listener = {
  onEvent: (event: string, payload: any) => void
  onJoin: (reply: any) => void
  onConnected: (connected: boolean) => void
}
type Topic = { listeners: Set<Listener>; channel: Channel | null; joined: boolean }

const topics = new Map<string, Topic>()
let socket: Socket | null = null
let opening = false
let attempts = 0
let timer: ReturnType<typeof setTimeout> | undefined

function mark(topic: Topic, joined: boolean) {
  topic.joined = joined
  for (const listener of topic.listeners) listener.onConnected(joined)
}

function join(name: string, topic: Topic) {
  if (!socket || topic.channel) return
  const channel = socket.channel(name)
  topic.channel = channel
  channel.onMessage = (event, payload) => {
    const internal = event.startsWith('phx_') || event.startsWith('chan_')
    if (!internal) for (const listener of [...topic.listeners]) listener.onEvent(event, payload ?? {})
    return payload
  }
  const lost = () => {
    if (topic.channel === channel) mark(topic, false)
  }
  channel.onClose(lost)
  channel.onError(lost)
  channel
    .join()
    .receive('ok', (reply) => {
      if (topic.channel !== channel) return
      attempts = 0
      mark(topic, true)
      for (const listener of [...topic.listeners]) listener.onJoin(reply)
    })
    .receive('error', () => channel.leave())
}

function close() {
  clearTimeout(timer)
  timer = undefined
  const previous = socket
  socket = null
  for (const topic of topics.values()) {
    topic.channel = null
    mark(topic, false)
  }
  previous?.disconnect()
}

function retry() {
  close()
  if (topics.size === 0) return
  timer = setTimeout(() => {
    timer = undefined
    void open()
  }, Math.min(1000 * 2 ** attempts++, 15_000))
}

async function open() {
  if (socket || opening || timer) return
  opening = true
  const [pass, phoenix] = await Promise.all([getSocketPass(), import('phoenix')]).catch(() => [])
  opening = false
  if (topics.size === 0) return
  if (!pass?.ok || !phoenix) return retry()
  const current = new phoenix.Socket('/socket', { authToken: pass.data.token, reconnectAfterMs: () => 3_600_000 })
  socket = current
  current.onClose(() => {
    if (socket === current) retry()
  })
  current.connect()
  for (const [name, topic] of topics) join(name, topic)
}

function release(name: string, topic: Topic) {
  if (topic.listeners.size > 0 || topics.get(name) !== topic) return
  topics.delete(name)
  topic.channel?.leave()
  if (topics.size === 0) {
    attempts = 0
    close()
  }
}

export function listen(name: string, listener: Listener) {
  const topic = topics.get(name) ?? { listeners: new Set(), channel: null, joined: false }
  topics.set(name, topic)
  topic.listeners.add(listener)
  listener.onConnected(topic.joined)
  if (socket) join(name, topic)
  else void open()
  return () => {
    topic.listeners.delete(listener)
    setTimeout(() => release(name, topic))
  }
}

export function send(name: string, event: string, payload: object) {
  const topic = topics.get(name)
  if (topic?.joined) topic.channel?.push(event, payload)
}
