import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { talkQuery } from '~/features/floor/queries'
import type { Circle, Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { Circles } from './Circles'
import { NewCircle } from './NewCircle'
import { Stage } from './Stage'
import { Talk } from './Talk'
import { useFloor } from './useFloor'

const DOOR = 210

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
    <section className="relative h-[calc(100dvh-3.5rem)] overflow-hidden md:h-dvh">
      <h1 className="sr-only">{t('nav.floor')}</h1>
      <Stage
        floor={floor}
        circles={circles}
        chosen={chosen}
        goal={spot}
        onEnter={enter}
        onWalk={(point) => {
          move({ circle_id: null, ...point })
          if (chosen) onChoose(null)
        }}
      />
      <aside className="absolute inset-x-0 bottom-0 flex h-[54%] flex-col overflow-hidden rounded-t-3xl bg-card md:top-20 md:right-4 md:bottom-4 md:left-auto md:h-auto md:w-[25rem] md:rounded-3xl">
        {making ? (
          <NewCircle key="new" origin={making.origin} onBack={() => setMaking(null)} onDone={enter} />
        ) : chosen ? (
          <Talk key={chosen} id={chosen} souls={floor.souls} thoughts={floor.thoughts} onThink={floor.think} onBack={leave} onBranch={(origin) => setMaking({ origin })} />
        ) : (
          <Circles key="list" circles={circles} souls={floor.souls} onEnter={enter} onNew={() => setMaking({ origin: null })} />
        )}
      </aside>
    </section>
  )
}
