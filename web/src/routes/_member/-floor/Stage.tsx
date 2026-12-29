import { Avatar } from '~/components/Avatar'
import { seat } from '~/features/floor/crowd'
import { type Circle, heatOf } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { HEARING } from './light'
import { useCamera } from './useCamera'
import type { useFloor } from './useFloor'

const CHEERS = ['💪', '🔥', '👏', '😂', '🐐']

type Props = {
  floor: ReturnType<typeof useFloor>
  circles: Circle[]
  chosen: string | null
  goal: { x: number; y: number }
  onEnter: (circle: Circle) => void
  onWalk: (point: { x: number; y: number }) => void
}

export function Stage({ floor, circles, chosen, goal, onEnter, onWalk }: Props) {
  const { t, account } = useSession()
  const { souls, spot, echoes, thoughts, cheers } = floor
  const { seated, crowded } = seat(souls)
  const inside = (id: string) => souls.filter(({ circle_id }) => circle_id === id)
  const near = ({ x, y }: Circle) => Math.hypot(x - spot.x, y - spot.y) < HEARING
  const camera = useCamera({
    goal,
    ear: spot,
    onWalk,
    glows: circles.map((circle) => ({
      id: circle.id,
      x: circle.x,
      y: circle.y,
      heat: heatOf(circle),
      chosen: circle.id === chosen,
      swell: Math.min(24, inside(circle.id).reduce((total, { user }) => total + (thoughts[user.id] ? 6 + thoughts[user.id]! / 12 : 0), 0)),
      at: echoes[circle.id]?.at ?? Number.NEGATIVE_INFINITY,
      from: circles.find(({ id }) => id === circle.parent_id) ?? null,
    })),
  })

  return (
    <div ref={camera.stage} className="absolute inset-0 cursor-crosshair touch-none overflow-hidden select-none">
      <canvas ref={camera.canvas} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 max-w-none [image-rendering:pixelated]" />
      <div ref={camera.lens} className="pointer-events-none absolute inset-x-0 top-18 bottom-[54%] max-md:left-10 md:right-[27rem] md:bottom-4" />
      <div className="absolute inset-0 [clip-path:inset(4.5rem_0_0)]">
        <div ref={camera.world} className="absolute top-0 left-0 size-0 will-change-transform">
          {circles.map((circle) => {
            const people = inside(circle.id).length
            const echo = echoes[circle.id]
            const speaker = echo && souls.find(({ user }) => user.id === echo.user_id)?.user
            return (
              <div key={circle.id} className="absolute size-0" style={{ transform: `translate(${circle.x}px, ${circle.y}px)` }}>
                <button
                  type="button"
                  aria-pressed={circle.id === chosen}
                  onClick={() => onEnter(circle)}
                  onFocus={(event) => event.currentTarget.matches(':focus-visible') && camera.look(circle)}
                  className="press pop absolute -top-22 -left-22 grid size-44 cursor-pointer place-content-center justify-items-center gap-1.5 rounded-full px-5 text-center text-white"
                >
                  <span className="line-clamp-3 text-[1.063rem]/[1.2] font-semibold tracking-[-0.015em] text-balance [overflow-wrap:anywhere]">{circle.title}</span>
                  <span className="text-xs font-medium text-white/80">
                    {people > 0 ? t('floor.people', { count: people }) : t('floor.remarks', { count: circle.remarks_count })}
                  </span>
                </button>
                {crowded[circle.id] && (
                  <b className="pop absolute top-28 left-28 rounded-full bg-white px-2 text-sm/6 font-semibold text-page">+{crowded[circle.id]}</b>
                )}
                {echo && circle.id !== chosen && near(circle) && (
                  <p key={echo.remark_id} className="echo pointer-events-none absolute bottom-24 left-0 w-max max-w-60 -translate-x-1/2 rounded-2xl bg-white px-3.5 py-2 text-sm/snug text-page">
                    {speaker && <b className="block text-xs font-semibold text-volt">{speaker.name}</b>}
                    <span className="line-clamp-2 [overflow-wrap:anywhere]">{plain(echo.body)}</span>
                  </p>
                )}
              </div>
            )
          })}
          {seated.map(({ user, training, left, top }) => (
            <div key={user.id} data-soul={user.username} title={user.name} className="soul pointer-events-none absolute size-0" style={{ transform: `translate(${left}px, ${top}px)` }}>
              <span className="absolute -top-5 -left-5 grid size-10 place-items-center">
                {training && <i className="aura absolute inset-0 rounded-full bg-glow" />}
                <Avatar person={user} className={`pop size-10 text-base outline-3 ${user.id === account?.id ? 'outline-white' : 'outline-page'}`} />
                {thoughts[user.id] && (
                  <i
                    className="thought absolute -top-4 left-7 flex h-6 origin-bottom-left items-center gap-1 rounded-full bg-white px-2"
                    style={{ scale: 0.8 + Math.min(1, thoughts[user.id]! / 160) }}
                  >
                    {[0, 1, 2].map((dot) => (
                      <i key={dot} className="bob size-1 rounded-full bg-volt" style={{ animationDelay: `${dot * 140}ms` }} />
                    ))}
                  </i>
                )}
                {cheers.map(
                  (cheer) =>
                    cheer.user_id === user.id && (
                      <span key={cheer.key} className="cheer absolute bottom-8 text-3xl" style={{ ['--turn' as string]: `${cheer.turn}deg` }}>
                        {cheer.emoji}
                      </span>
                    ),
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute top-18 left-2 flex gap-1 rounded-2xl bg-card p-1 max-md:flex-col max-md:gap-0 md:top-auto md:bottom-4 md:left-8">
        {CHEERS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={t('floor.cheer', { emoji })}
            disabled={!floor.connected}
            onClick={() => floor.cheer(emoji)}
            className="press grid size-11 place-items-center rounded-xl text-xl hover:bg-line max-md:size-10"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  )
}
