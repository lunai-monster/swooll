import type { QueryClient } from '@tanstack/react-query'
import { circlesKey, floorKey, talkKey } from './keys'
import type { Circle, Reaction, Remark, Seen, Spoke } from './types'

type Talk = { circle: Circle; remarks: Remark[]; older: string | null }

const changeFloor = (client: QueryClient, apply: (circles: Circle[]) => Circle[]) =>
  client.setQueryData<Circle[]>(floorKey, (circles) => circles && apply(circles))
const changeTalk = (client: QueryClient, id: string, apply: (talk: Talk) => Talk) =>
  client.setQueryData<Talk>(talkKey(id), (talk) => talk && apply(talk))

export const setFloor = (client: QueryClient, circles: Circle[]) => client.setQueryData<Circle[]>(floorKey, circles)

export const addCircle = (client: QueryClient, circle: Circle) =>
  changeFloor(client, (circles) => {
    const known = circles.find(({ id }) => id === circle.id)
    return [{ ...circle, last_read_id: circle.last_read_id ?? known?.last_read_id ?? null }, ...circles.filter((other) => other !== known)]
  })

export const dropCircle = (client: QueryClient, id: string) =>
  changeFloor(client, (circles) => circles.filter((circle) => circle.id !== id))

export const heatCircle = (client: QueryClient, { circle_id, remark_id }: Spoke) =>
  changeFloor(client, (circles) =>
    circles.map((circle) =>
      circle.id === circle_id && circle.activity_id < remark_id
        ? { ...circle, activity_id: remark_id, heat: circle.heat + 1, remarks_count: circle.remarks_count + 1 }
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

export function readCircle(client: QueryClient, { circle_id, last_read_id }: Seen) {
  const mark = (circle: Circle) => (circle.id === circle_id ? { ...circle, last_read_id } : circle)
  changeFloor(client, (circles) => circles.map(mark))
  client.setQueriesData<Circle[]>({ queryKey: circlesKey }, (circles) => circles?.map(mark))
  changeTalk(client, circle_id, (talk) => ({ ...talk, circle: mark(talk.circle) }))
}

export const addOlder = (client: QueryClient, circle: string, older: Remark[], next: string | null) =>
  changeTalk(client, circle, (talk) => ({ ...talk, remarks: [...older.toReversed(), ...talk.remarks], older: next }))
