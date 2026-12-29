import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { Notification } from './types'

type Props = { notification: Notification; className: string; onClick?: () => void; children: ReactNode }

export function NotificationLink({ notification, ...rest }: Props) {
  const { post_id, circle_id, remark_id, actor } = notification
  if (post_id) return <Link to="/p/$id" params={{ id: post_id }} {...rest} />
  if (circle_id) return <Link to="/floor" search={{ c: circle_id, ...(remark_id && { m: remark_id }) }} {...rest} />
  return <Link to="/@{$username}" params={{ username: actor.username }} {...rest} />
}
