import { useEffect, useRef } from 'react'
import { type Glow, mountLight } from './light'

const SLIP = 6
const PACE = 50

type Point = { x: number; y: number }
type Options = { goal: Point; ear: Point; glows: Glow[]; onWalk: (point: Point) => void }

export function useCamera({ goal, ear, glows, onWalk }: Options) {
  const stage = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const lens = useRef<HTMLDivElement>(null)
  const latest = useRef({ ear, glows, onWalk })
  const target = useRef(goal)
  useEffect(() => {
    latest.current = { ear, glows, onWalk }
  })
  useEffect(() => {
    target.current = { x: goal.x, y: goal.y }
  }, [goal.x, goal.y])

  useEffect(() => {
    const box = stage.current
    const layer = world.current
    const sheet = canvas.current
    const open = lens.current
    if (!box || !layer || !sheet || !open) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const draw = mountLight(sheet)
    const camera = { ...target.current }
    let held: { id: number; from: Point; camera: Point; moved: boolean } | null = null
    let frame = 0
    let last = 0
    let painted = 0

    const origin = () => ({
      x: camera.x - open.offsetLeft - open.offsetWidth / 2,
      y: camera.y - open.offsetTop - open.offsetHeight / 2,
    })
    const step = (now: number) => {
      const share = calm ? 1 : 1 - Math.exp(-Math.min(50, now - last) / 150)
      last = now
      const dx = target.current.x - camera.x
      const dy = target.current.y - camera.y
      const moving = Math.abs(dx) + Math.abs(dy) > 0.3
      if (moving) {
        camera.x += dx * share
        camera.y += dy * share
      }
      if (moving || now - painted > PACE) {
        painted = now
        const { x, y } = origin()
        layer.style.transform = `translate(${-x}px, ${-y}px)`
        draw({ x, y, width: box.clientWidth, height: box.clientHeight, ear: latest.current.ear }, latest.current.glows, now, calm)
      }
      frame = requestAnimationFrame(step)
    }
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || (event.target instanceof Element && event.target.closest('a, button'))) return
      held = { id: event.pointerId, from: { x: event.clientX, y: event.clientY }, camera: { ...camera }, moved: false }
    }
    const drag = (event: PointerEvent) => {
      if (!held || event.pointerId !== held.id) return
      const dx = event.clientX - held.from.x
      const dy = event.clientY - held.from.y
      if (!held.moved && Math.hypot(dx, dy) < SLIP) return
      if (!held.moved) box.setPointerCapture(held.id)
      held.moved = true
      camera.x = held.camera.x - dx
      camera.y = held.camera.y - dy
      target.current = { ...camera }
    }
    const up = (event: PointerEvent) => {
      if (!held || event.pointerId !== held.id) return
      const walked = !held.moved
      held = null
      if (!walked) return
      const area = box.getBoundingClientRect()
      const { x, y } = origin()
      latest.current.onWalk({ x: Math.round(x + event.clientX - area.left), y: Math.round(y + event.clientY - area.top) })
    }
    const cancel = () => {
      held = null
    }
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      target.current = { x: target.current.x + event.deltaX, y: target.current.y + event.deltaY }
    }
    box.addEventListener('pointerdown', down)
    box.addEventListener('pointermove', drag)
    box.addEventListener('pointerup', up)
    box.addEventListener('pointercancel', cancel)
    box.addEventListener('wheel', wheel, { passive: false })
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      box.removeEventListener('pointerdown', down)
      box.removeEventListener('pointermove', drag)
      box.removeEventListener('pointerup', up)
      box.removeEventListener('pointercancel', cancel)
      box.removeEventListener('wheel', wheel)
    }
  }, [])

  const look = (point: Point) => {
    target.current = point
  }
  return { stage, world, canvas, lens, look }
}
