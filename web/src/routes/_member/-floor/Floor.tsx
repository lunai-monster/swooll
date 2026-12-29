import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { talkQuery } from '~/features/floor/queries'
import type { Circle, Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { Circles } from './Circles'
import { NewCircle } from './NewCircle'
import { People } from './People'
import { Stage } from './Stage'
import { Talk } from './talk/Talk'
import { useFloor } from './useFloor'

const DOOR = 210
const AHEAD = 90

export function Floor({ chosen, onChoose }: { chosen: string | null; onChoose: (id: string | null) => void }) {
  const { t } = useSession()
  const [making, setMaking] = useState<{ origin: Remark | null } | null>(null)
  const talk = useQuery({ ...talkQuery(chosen ?? ''), enabled: chosen !== null })
  const floor = useFloor({ circle_id: null, x: 0, y: DOOR }, (id) => id === chosen && onChoose(null))
  const opened = chosen ? (floor.circles.find(({ id }) => id === chosen) ?? talk.data?.circle) : undefined
  const circles = opened && !floor.circles.includes(opened) ? [...floor.circles, opened] : floor.circles
  const { move, spot } = floor
  const x = opened?.x
  const y = opened?.y

  useEffect(() => {
    if (chosen && x !== undefined && y !== undefined) move({ circle_id: chosen, x, y })
  }, [chosen, x, y, move])

  const leave = () => {
    if (opened) move({ circle_id: null, x: opened.x, y: opened.y + DOOR })
    onChoose(null)
  }
  const enter = (circle: Circle) => {
    setMaking(null)
    onChoose(circle.id)
  }

  return (
    <section className="relative h-[calc(100dvh-3.5rem)] overflow-hidden [--list:18rem] [--side:19rem] md:h-dvh 2xl:[--list:21rem] 2xl:[--side:24rem]">
      <h1 className="sr-only">{t('nav.floor')}</h1>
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
        {making ? (
          <NewCircle key="new" origin={making.origin} onBack={() => setMaking(null)} onDone={enter} />
        ) : (
          <Circles key="list" circles={circles} souls={floor.souls} echoes={floor.echoes} chosen={chosen} onEnter={enter} onNew={() => setMaking({ origin: null })} />
        )}
      </aside>
      {chosen && (
        <>
          <div
            key={chosen}
            className="glide-in absolute inset-x-0 top-18 bottom-0 z-10 flex flex-col overflow-hidden bg-card max-md:rounded-t-3xl md:top-20 md:right-4 md:bottom-4 md:left-[calc(var(--list)+2rem)] md:rounded-3xl xl:right-[calc(var(--side)+2rem)]"
          >
            <Talk
              id={chosen}
              title={opened?.title ?? ''}
              souls={floor.souls}
              circles={circles}
              thoughts={floor.thoughts}
              onThink={floor.think}
              onBack={leave}
              onBranch={(origin) => setMaking({ origin })}
            />
          </div>
          <aside className="absolute top-[calc(6rem+var(--side))] right-4 bottom-4 flex w-(--side) flex-col max-xl:hidden">
            <People souls={floor.souls} circles={circles} chosen={chosen} />
          </aside>
        </>
      )}
    </section>
  )
}
