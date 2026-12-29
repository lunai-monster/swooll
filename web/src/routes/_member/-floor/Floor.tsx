import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useEffect, useState } from 'react'
import { Icon } from '~/components/Icon'
import { talkQuery } from '~/features/floor/queries'
import { titleOf, TOPICS, type Topic } from '~/features/floor/topics'
import type { Circle, Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { Circles } from './Circles'
import { Discussions } from './forum/Discussions'
import { Topics } from './forum/Topics'
import { Stage } from './map/Stage'
import { NewCircle } from './NewCircle'
import { People } from './People'
import { Talk } from './talk/Talk'
import { useFloor } from './useFloor'

const DOOR = 210
const AHEAD = 90
const PANEL =
  'absolute inset-x-0 bottom-0 z-10 flex flex-col overflow-hidden bg-card md:top-20 md:right-4 md:bottom-4 md:rounded-3xl xl:right-[calc(var(--side)+2rem)]'

export type Place = { c?: string; m?: string; topic?: Topic }

export function Floor({ place, onPlace }: { place: Place; onPlace: (place: Place, replace?: boolean) => void }) {
  const { t, floor: view } = useSession()
  const forum = view === 'forum'
  const [shelved, setShelved] = useState(false)
  const [making, setMaking] = useState<{ origin: Remark | null } | null>(null)
  const talk = useQuery({ ...talkQuery(place.c ?? ''), enabled: place.c !== undefined })
  const choose = (c?: string) => onPlace({ c, topic })
  const floor = useFloor({ circle_id: null, x: 0, y: DOOR }, (id) => id === place.c && choose())
  const asked = place.c ? (floor.circles.find(({ id }) => id === place.c) ?? talk.data?.circle) : undefined
  const topic = asked?.topic ?? place.topic ?? TOPICS[0]
  const home = forum ? floor.circles.find((circle) => circle.home && circle.topic === topic) : undefined
  const opened = asked ?? (place.c ? undefined : home)
  const chosen = place.c ?? home?.id ?? null
  const circles = opened && !floor.circles.includes(opened) ? [...floor.circles, opened] : floor.circles
  const { move, spot, souls } = floor
  const x = opened?.x
  const y = opened?.y

  useEffect(() => {
    if (chosen && x !== undefined && y !== undefined) move({ circle_id: chosen, x, y })
  }, [chosen, x, y, move])

  const stand = () => {
    setMaking(null)
    setShelved(false)
    if (opened) move({ circle_id: null, x: opened.x, y: opened.y + DOOR })
  }
  const leave = () => {
    stand()
    choose()
  }
  const enter = (circle: Circle) => {
    setMaking(null)
    setShelved(false)
    choose(circle.id)
  }
  const start = () => setMaking({ origin: null })

  const composing = making && (
    <NewCircle
      key="new"
      origin={making.origin}
      topic={topic}
      roomy={forum}
      onBack={() => setMaking(null)}
      onDone={enter}
    />
  )
  const talking = chosen && (
    <Talk
      id={chosen}
      title={opened ? titleOf(t, opened) : ''}
      target={place.m}
      onTarget={() => onPlace({ c: place.c, topic: place.topic }, true)}
      rooted={forum && opened?.home}
      shelf={forum && opened?.home ? { count: circles.filter((circle) => !circle.home && circle.topic === topic).length, open: () => setShelved(true) } : undefined}
      souls={souls}
      circles={circles}
      thoughts={floor.thoughts}
      onThink={floor.think}
      onBack={leave}
      onBranch={(origin) => setMaking({ origin })}
    />
  )
  const frame = (children: ReactNode) => (
    <section className="relative h-[calc(100dvh-3.5rem)] overflow-clip [--list:18rem] [--side:19rem] md:h-dvh 2xl:[--list:21rem] 2xl:[--side:24rem] min-[112rem]:[--list:24rem] min-[112rem]:[--side:28rem]">
      <h1 className="sr-only">{t('nav.floor')}</h1>
      {children}
    </section>
  )

  const discussions = (
    <Discussions circles={floor.circles} souls={souls} echoes={floor.echoes} chosen={chosen} topic={topic} onEnter={enter} onNew={start} />
  )

  if (forum)
    return frame(
      <>
        <aside className="absolute flex flex-col max-md:inset-x-0 max-md:top-18 md:top-20 md:bottom-4 md:left-4 md:w-(--list)">
          <Topics circles={floor.circles} souls={souls} echoes={floor.echoes} chosen={chosen} topic={topic} onLeave={stand} />
        </aside>
        <div className={`${PANEL} top-42 rounded-t-2xl md:left-[calc(var(--list)+1rem)]`}>
          <div key={making ? 'new' : shelved ? 'shelf' : (chosen ?? topic)} className="glide-in flex min-h-0 flex-1 flex-col" style={{ ['--from' as string]: '0.75rem' }}>
            {composing ||
              (shelved && (
                <div className="flex min-h-0 flex-1 flex-col p-2 md:p-4 xl:hidden">
                  <button type="button" onClick={() => setShelved(false)} className="press flex min-h-11 items-center gap-2 self-start rounded-xl px-3 font-medium text-mute hover:text-ink">
                    <Icon name="back" className="size-5" />
                    {t(`floor.topic.${topic}`)}
                  </button>
                  {discussions}
                </div>
              )) ||
              talking}
          </div>
        </div>
        <aside className="absolute top-20 right-4 bottom-4 grid w-(--side) grid-cols-[minmax(0,1fr)] grid-rows-[fit-content(60%)_minmax(0,1fr)] gap-4 max-xl:hidden">
          {discussions}
          <People souls={souls} circles={circles} chosen={chosen} />
        </aside>
      </>,
    )

  return frame(
    <>
      <Stage
        floor={floor}
        circles={circles}
        chosen={chosen}
        goal={chosen ? spot : { x: spot.x, y: spot.y - AHEAD }}
        onEnter={enter}
        onWalk={(point) => move({ circle_id: null, ...point })}
      />
      <aside
        className={`absolute flex flex-col max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:h-[54%] max-md:overflow-hidden max-md:rounded-t-3xl max-md:bg-card md:top-20 md:bottom-4 md:left-4 md:w-(--list) ${chosen && !making ? 'max-md:hidden' : ''}`}
      >
        {composing || <Circles key="list" circles={circles} souls={souls} echoes={floor.echoes} chosen={chosen} onEnter={enter} onNew={start} />}
      </aside>
      {chosen && (
        <>
          <div key={chosen} className={`glide-in top-18 max-md:rounded-t-3xl md:left-[calc(var(--list)+2rem)] ${PANEL}`}>
            {talking}
          </div>
          <aside className="absolute top-[calc(6rem+var(--side))] right-4 bottom-4 flex w-(--side) flex-col max-xl:hidden">
            <People souls={souls} circles={circles} chosen={chosen} />
          </aside>
        </>
      )}
    </>,
  )
}
