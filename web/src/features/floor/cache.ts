import type { QueryClient } from '@tanstack/react-query'
import { floorKey, talkKey } from './keys'
import type { Circle, Remark, Spoke } from './types'

type Talk = { circle: Circle; remarks: Remark[]; older: string | null }

const changeFloor = (client: QueryClient, apply: (circles: Circle[]) => Circle[]) =>
  client.setQueryData<Circle[]>(floorKey, (circles) => circles && apply(circles))
const changeTalk = (client: QueryClient, id: string, apply: (talk: Talk) => Talk) =>
  client.setQueryData<Talk>(talkKey(id), (talk) => talk && apply(talk))

export const setFloor = (client: QueryClient, circles: Circle[]) => client.setQueryData<Circle[]>(floorKey, circles)

export const addCircle = (client: QueryClient, circle: Circle) =>
  changeFloor(client, (circles) => [circle, ...circles.filter(({ id }) => id !== circle.id)])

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
  changeTalk(client, circle, (talk) => ({ ...talk, remarks: talk.remarks.filter((remark) => remark.id !== id) }))

export const addOlder = (client: QueryClient, circle: string, older: Remark[], next: string | null) =>
  changeTalk(client, circle, (talk) => ({ ...talk, remarks: [...older.toReversed(), ...talk.remarks], older: next }))
