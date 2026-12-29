import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { circlesKey, floorKey, forumKey, talkKey } from './keys'
import type { Circle, Poll, Reaction, Remark, Seen, Spoke } from './types'

type Talk = { circle: Circle; remarks: Remark[]; older: string | null }

const changeFloor = (client: QueryClient, apply: (circles: Circle[]) => Circle[]) =>
  client.setQueryData<Circle[]>(floorKey, (circles) => circles && apply(circles))
const changeTalk = (client: QueryClient, id: string, apply: (talk: Talk) => Talk) =>
  client.setQueryData<Talk>(talkKey(id), (talk) => talk && apply(talk))

export const setFloor = (client: QueryClient, circles: Circle[]) => client.setQueryData<Circle[]>(floorKey, circles)

export const addCircle = (client: QueryClient, circle: Circle) =>
  changeFloor(client, (circles) => {
    const known = circles.find(({ id }) => id === circle.id)
    const newest = known && known.activity_id > circle.activity_id ? known : circle
    return [{ ...newest, last_read_id: circle.last_read_id ?? known?.last_read_id ?? null }, ...circles.filter((other) => other !== known)]
  })

export const dropCircle = (client: QueryClient, id: string) =>
  changeLists(client, (circles) => circles.filter((circle) => circle.id !== id))

export const heatCircle = (client: QueryClient, { circle_id, remark_id, user, body }: Spoke) =>
  changeFloor(client, (circles) =>
    circles.map((circle) =>
      circle.id === circle_id && circle.activity_id < remark_id
        ? { ...circle, activity_id: remark_id, heat: circle.heat + 1, remarks_count: circle.remarks_count + 1, last_remark: { id: remark_id, circle_id, body, user } }
        : circle,
    ),
  )

export const addRemark = (client: QueryClient, remark: Remark) =>
  changeTalk(client, remark.circle_id, (talk) =>
    talk.remarks.some(({ id }) => id === remark.id)
      ? talk
      : { ...talk, remarks: [...talk.remarks, remark].sort((a, b) => (a.id < b.id ? -1 : 1)) },
  )

export const dropRemark = (client: QueryClient, circle: string, id: string) =>
  changeTalk(client, circle, (talk) => ({
    ...talk,
    remarks: talk.remarks
      .filter((remark) => remark.id !== id)
      .map((remark) => (remark.reply_to_id === id ? { ...remark, reply_to_id: null, reply_to: null } : remark)),
  }))

const changeRemark = (client: QueryClient, circle: string, id: string, apply: (remark: Remark) => Remark) =>
  changeTalk(client, circle, (talk) => ({ ...talk, remarks: talk.remarks.map((remark) => (remark.id === id ? apply(remark) : remark)) }))

export const editRemarkIn = (client: QueryClient, circle: string, id: string, change: Pick<Remark, 'body' | 'edited_at'>) =>
  changeTalk(client, circle, (talk) => ({
    ...talk,
    remarks: talk.remarks.map((remark) => {
      if (remark.id === id) return { ...remark, ...change }
      return remark.reply_to?.id === id ? { ...remark, reply_to: { ...remark.reply_to, body: change.body } } : remark
    }),
  }))

export const setReactions = (client: QueryClient, circle: string, id: string, apply: (reactions: Reaction[]) => Reaction[]) =>
  changeRemark(client, circle, id, (remark) => ({ ...remark, reactions: apply(remark.reactions) }))

export const setPoll = (client: QueryClient, circle: string, id: string, apply: (poll: Poll) => Poll) =>
  changeRemark(client, circle, id, (remark) => (remark.poll ? { ...remark, poll: apply(remark.poll) } : remark))

type Forum = InfiniteData<{ circles: Circle[]; next: string | null }>

const changeLists = (client: QueryClient, apply: (circles: Circle[]) => Circle[]) => {
  changeFloor(client, apply)
  client.setQueriesData<Circle[]>({ queryKey: circlesKey }, (circles) => circles && apply(circles))
  client.setQueriesData<Forum>(
    { queryKey: forumKey },
    (data) => data && { ...data, pages: data.pages.map((page) => ({ ...page, circles: apply(page.circles) })) },
  )
}

export function changeCircle(client: QueryClient, id: string, change: Partial<Circle>) {
  changeLists(client, (circles) => circles.map((circle) => (circle.id === id ? { ...circle, ...change } : circle)))
  changeTalk(client, id, (talk) => ({ ...talk, circle: { ...talk.circle, ...change } }))
}

export function readCircle(client: QueryClient, { circle_id, last_read_id }: Seen) {
  changeCircle(client, circle_id, { last_read_id })
}

export const addOlder = (client: QueryClient, circle: string, older: Remark[], next: string | null) =>
  changeTalk(client, circle, (talk) => {
    const first = talk.remarks[0]?.id
    const added = older.filter(({ id }) => first === undefined || id < first)
    return { ...talk, remarks: [...added.toReversed(), ...talk.remarks], older: next }
  })
