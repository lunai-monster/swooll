import { Link } from '@tanstack/react-router'
import { memo, useMemo, useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import type { Circle } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { readBlocks } from '~/features/text/parse'
import { RichText } from '~/features/text/RichText'
import { dayAndMonth, time } from '~/lib/format'
import { Photos } from './Photos'
import { Poll } from './Poll'
import { Quote } from './Quote'
import { Reactions } from './Reactions'
import { Reasons } from './Reasons'
import { Rewrite } from './Rewrite'
import { isPicture, names, type Row } from './rows'
import { SharedWorkout } from './SharedWorkout'
import { Tools } from './Tools'
import type { Deeds } from './useTalk'

type Props = Row & { editing: boolean; branch: Circle | undefined; deeds: Deeds }

function dayName(date: Date, today: string, yesterday: string, other: string) {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86_400_000)
  return days === 0 ? today : days === 1 ? yesterday : other
}

function Rule({ children, fresh = false }: { children: string; fresh?: boolean }) {
  return (
    <li
      data-fresh={fresh || undefined}
      className={`flex items-center gap-3 px-3 pt-5 pb-1 text-xs font-semibold before:h-px before:flex-1 after:h-px after:flex-1 ${fresh ? 'text-glow before:bg-glow/50 after:bg-glow/50' : 'text-mute before:bg-line after:bg-line'}`}
    >
      {children}
    </li>
  )
}

export const Remark = memo(function Remark({ remark, day, fresh, follows, editing, branch, deeds }: Props) {
  const { t, account, locale } = useSession()
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  const body = remark.body ?? ''
  const blocks = useMemo(() => readBlocks(body), [body])
  const { user } = remark
  const at = new Date(remark.created_at)
  const mine = user.id === account?.id
  const called = !mine && account !== null && (remark.reply_to?.user.id === account.id || names(body, account.username))
  return (
    <>
      {day && <Rule>{dayName(at, t('floor.today'), t('floor.yesterday'), dayAndMonth(at, locale))}</Rule>}
      {fresh && <Rule fresh>{t('floor.fresh')}</Rule>}
      <li
        data-remark={remark.id}
        data-open={open || undefined}
        onClick={(event) => {
          const busy = event.target instanceof Element && event.target.closest('a, button, form, video')
          if (!busy && matchMedia('(pointer: coarse)').matches) setOpen(!open)
        }}
        className={`land group relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3.5 rounded-xl py-1 pr-3 pl-3 ${follows ? '' : 'mt-2.5'} ${called ? 'bg-glow/10 before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-full before:bg-glow' : 'hover:bg-soft/55 data-open:bg-soft/55'}`}
      >
        {remark.reply_to_id && <Quote quoted={remark.reply_to} onFind={deeds.goTo} />}
        {follows ? (
          <time dateTime={remark.created_at} className="pt-1 text-center text-[0.688rem] text-mute tabular-nums opacity-0 group-hover:opacity-100">
            {time(at, locale)}
          </time>
        ) : (
          <Link to="/@{$username}" params={{ username: user.username }} tabIndex={-1} aria-hidden="true" className="press col-start-1 self-start pt-0.5">
            <Avatar person={user} className="size-10 text-base" />
          </Link>
        )}
        <div className="col-start-2 min-w-0">
          {!follows && (
            <p className="flex items-baseline gap-2 leading-snug">
              <Link to="/@{$username}" params={{ username: user.username }} className="truncate font-semibold hover:underline">
                {user.name}
              </Link>
              <time dateTime={remark.created_at} className="shrink-0 text-xs text-mute tabular-nums">
                {time(at, locale)}
              </time>
            </p>
          )}
          {editing ? (
            <Rewrite remark={remark} onSaved={deeds.saved} onDone={() => deeds.edit(null)} />
          ) : (
            body && (
              <div className={isPicture(body) ? 'text-[2.750rem]/[1.2]' : remark.poll ? 'max-w-[44rem] text-lg/snug font-semibold' : 'max-w-[44rem] leading-[1.55] has-[strong]:font-normal'}>
                <RichText blocks={blocks} />
                {remark.edited_at && <span className="text-xs text-mute">{t('floor.edited')}</span>}
              </div>
            )
          )}
          {remark.media.length > 0 && <Photos media={remark.media} />}
          {remark.poll && <Poll remark={remark} poll={remark.poll} vote={deeds.vote} />}
          {remark.workout && <SharedWorkout workout={remark.workout} />}
          {!body && !remark.poll && !remark.workout && remark.media.length === 0 && <p className="text-mute italic">{t('floor.faded')}</p>}
          <Reactions remark={remark} react={deeds.react} />
          {branch && (
            <Link from="/floor" to="/floor" search={(place) => ({ ...place, c: branch.id })} viewTransition={false} className="press my-1.5 inline-flex max-w-full items-center gap-2 rounded-xl bg-volt/30 px-3 py-2 text-sm font-semibold hover:bg-volt/50">
              <Icon name="branch" className="size-4 text-glow" />
              <span className="truncate">{branch.title}</span>
              <span className="shrink-0 font-medium text-mute">{t('floor.remarks', { count: branch.remarks_count })}</span>
            </Link>
          )}
          {asking && <Reasons target={{ kind: 'remark', id: remark.id }} onDone={() => setAsking(false)} />}
        </div>
        {!editing && <Tools remark={remark} mine={mine} deeds={deeds} onReport={() => setAsking(!asking)} />}
      </li>
    </>
  )
})
