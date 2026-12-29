import { type ReactNode, useEffect, useRef, useState } from 'react'
import { drawGravity } from '~/lib/gravity'

type Props = {
  code: number
  level: number
  clear: string
  at?: readonly [number, number]
  moving: boolean
  pulse?: number
  nova?: boolean
  name?: string
  className: string
  fallback: ReactNode
}

const CELL = 3
let pace = 40
let late = 0

export function Gravity({ code, level, clear, at, moving, pulse = 0, nova = false, name, className, fallback }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const wanted = useRef({ mass: level, nova: nova ? 1 : 0 })
  const beat = useRef(-1)
  const wake = useRef(() => {})
  const [flat, setFlat] = useState(false)
  const [ax, ay] = at ?? []

  useEffect(() => {
    if (flat) return
    const frameBox = box.current!
    const zone = frameBox.parentElement!
    const target = canvas.current!
    const context = target.getContext('2d')!
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const shown = { ...wanted.current }
    const look = { x: 0, y: 0 }
    const aim = { x: 0, y: 0 }
    let visible = false
    let frame = 0
    let last = 0

    const paint = () => {
      const { width, height } = target
      const tall = height > width
      const center: readonly [number, number] =
        tall && clear.includes('low') ? [0.68, 0.4] : tall && clear.includes('half') ? [0.7, 0.2] : ax === undefined || ay === undefined ? [0.62, 0.36] : [ax, ay]
      const drawn = drawGravity(context, {
        center,
        look: [look.x, look.y],
        time: calm ? 0 : last / 1000 + (code % 100),
        mass: Math.min(1.1, shown.mass),
        nova: shown.nova,
        roll: ((code % 100) / 100 - 0.5) * 0.9,
        tilt: 0.2 + ((code >> 4) % 20) / 100,
        pulse: beat.current,
        clear,
      })
      if (!drawn) setFlat(true)
    }
    const fit = () => {
      const columns = Math.ceil(frameBox.clientWidth / CELL)
      const rows = Math.ceil(frameBox.clientHeight / CELL)
      if (!columns || !rows) return
      target.width = columns
      target.height = rows
      target.style.width = `${columns * CELL}px`
      target.style.height = `${rows * CELL}px`
      paint()
    }
    const loop = (now: number) => {
      frame = 0
      const near = (a: number, b: number) => Math.abs(a - b) < 0.002
      const settled = () =>
        near(shown.mass, wanted.current.mass) &&
        near(shown.nova, wanted.current.nova) &&
        near(look.x, aim.x) &&
        near(look.y, aim.y) &&
        beat.current < 0
      if (now - last > pace) {
        late = now - last > 110 && now - last < 1000 ? late + 1 : Math.max(0, late - 1)
        if (late > 12) pace = 180
        const passed = Math.min(0.1, (now - last) / 1000)
        last = now
        const ease = calm ? 1 : 0.12
        shown.mass += (wanted.current.mass - shown.mass) * ease
        shown.nova += (wanted.current.nova - shown.nova) * ease
        look.x += (aim.x - look.x) * 0.08
        look.y += (aim.y - look.y) * 0.08
        if (beat.current >= 0) {
          beat.current += passed
          if (beat.current > 2.6 || calm) beat.current = -1
        }
        paint()
      }
      if (visible && ((moving && !calm) || !settled())) frame = requestAnimationFrame(loop)
    }
    const start = () => {
      if (visible && !frame) frame = requestAnimationFrame(loop)
    }
    wake.current = start
    const follow = (event: PointerEvent) => {
      if (calm || event.pointerType !== 'mouse') return
      const area = frameBox.getBoundingClientRect()
      aim.x = ((event.clientX - area.left) / area.width - 0.5) * 0.7
      aim.y = ((event.clientY - area.top) / area.height - 0.5) * 0.36
      start()
    }
    const leave = () => {
      aim.x = 0
      aim.y = 0
      start()
    }
    zone.addEventListener('pointermove', follow)
    zone.addEventListener('pointerleave', leave)
    const resize = new ResizeObserver(fit)
    fit()
    resize.observe(frameBox)
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting
      start()
    })
    sight.observe(frameBox)
    return () => {
      wake.current = () => {}
      zone.removeEventListener('pointermove', follow)
      zone.removeEventListener('pointerleave', leave)
      resize.disconnect()
      sight.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [code, clear, ax, ay, moving, flat])

  useEffect(() => {
    wanted.current = { mass: level, nova: nova ? 1 : 0 }
    wake.current()
  }, [level, nova])

  const first = useRef(pulse)
  useEffect(() => {
    if (pulse === first.current) return
    first.current = pulse
    beat.current = 0
    wake.current()
  }, [pulse])

  if (flat) return fallback
  return (
    <div ref={box} aria-hidden="true" style={{ viewTransitionName: name }} className={`overflow-hidden bg-page ${className}`}>
      <canvas ref={canvas} width={1} height={1} className="absolute top-0 left-0 max-w-none [image-rendering:pixelated]" />
    </div>
  )
}
