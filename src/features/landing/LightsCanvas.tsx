import { useEffect, useRef } from 'react'

type Props = {
  className?: string
  /** Where the first lights come on, as a fraction of the canvas (0..1). */
  origin?: { x: number; y: number }
  /** Share of windows that end up lit. */
  density?: number
}

const PITCH = 30 // distance between windows, px
const SIZE = 7 // window size, px

/**
 * A neighbourhood at night, seen from above: a grid of windows that come on
 * in a wave when the page loads, flicker on and off slowly afterwards, and
 * light up under the pointer. Drawn on a canvas so a thousand windows cost
 * one element. With reduced motion it paints a single still frame.
 */
export function LightsCanvas({ className = '', origin = { x: 0.75, y: 0.45 }, density = 0.2 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let cols = 0
    let rows = 0
    let width = 0
    let height = 0
    let level = new Float32Array(0) // current brightness 0..1
    let target = new Float32Array(0) // brightness it is heading to
    let wake = new Float32Array(0) // ms after start at which the window may come on
    let home = new Uint8Array(0) // whether this window is lit at rest
    let raf = 0
    let running = false
    let visible = true
    let start = performance.now()
    let lastToggle = 0
    const pointer = { x: -9999, y: -9999, active: false }

    const layout = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(width / PITCH) + 1
      rows = Math.ceil(height / PITCH) + 1
      const n = cols * rows
      level = new Float32Array(n)
      target = new Float32Array(n)
      wake = new Float32Array(n)
      home = new Uint8Array(n)
      const ox = origin.x * width
      const oy = origin.y * height
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c
          home[i] = Math.random() < density ? 1 : 0
          const d = Math.hypot(c * PITCH - ox, r * PITCH - oy)
          wake[i] = 250 + d * 1.6 + Math.random() * 220
          if (still) level[i] = target[i] = home[i]
        }
      }
      start = performance.now()
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = level[r * cols + c]
          const x = c * PITCH
          const y = r * PITCH
          if (v > 0.02) {
            // soft spill of light around a lit window
            ctx.fillStyle = `rgba(255, 190, 70, ${0.1 * v})`
            ctx.fillRect(x - 5, y - 5, SIZE + 10, SIZE + 10)
            ctx.fillStyle = `rgba(255, ${Math.round(196 + 30 * v)}, ${Math.round(90 + 60 * v)}, ${0.25 + 0.75 * v})`
          } else {
            ctx.fillStyle = 'rgba(150, 185, 230, 0.11)'
          }
          ctx.fillRect(x, y, SIZE, SIZE)
        }
      }
    }

    const frame = (now: number) => {
      if (!running) return
      const t = now - start
      const n = level.length

      // Slow life after the first wave: a few windows change their mind.
      if (t - lastToggle > 140) {
        lastToggle = t
        for (let k = 0; k < Math.max(2, n / 260); k++) {
          const i = (Math.random() * n) | 0
          if (t > wake[i]) home[i] = Math.random() < density ? 1 : 0
        }
      }

      for (let i = 0; i < n; i++) {
        let want = t > wake[i] ? home[i] : 0
        if (pointer.active) {
          const c = i % cols
          const r = (i / cols) | 0
          const d = Math.hypot(c * PITCH - pointer.x, r * PITCH - pointer.y)
          if (d < 110) want = Math.max(want, 1 - d / 110)
        }
        target[i] = want
        // lights come on fast and die slowly
        const rate = target[i] > level[i] ? 0.22 : 0.05
        level[i] += (target[i] - level[i]) * rate
      }
      draw()
      raf = requestAnimationFrame(frame)
    }

    const setRunning = (on: boolean) => {
      if (still || on === running) return
      running = on
      if (on) raf = requestAnimationFrame(frame)
      else cancelAnimationFrame(raf)
    }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      pointer.active = pointer.y > -120 && pointer.y < rect.height + 120
    }
    const onVisibility = () => setRunning(visible && !document.hidden)

    layout()
    draw()

    const resize = new ResizeObserver(() => {
      layout()
      draw()
    })
    resize.observe(canvas)
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      onVisibility()
    })
    seen.observe(canvas)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      setRunning(false)
      cancelAnimationFrame(raf)
      resize.disconnect()
      seen.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [origin.x, origin.y, density])

  return <canvas ref={ref} aria-hidden="true" className={className} />
}
