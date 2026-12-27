import { useEffect, useRef } from 'react'
import { lights, type LightsEvent } from './lights'
import { MARK_PATHS, MARK_VIEWBOX } from './Logo'

type Props = {
  className?: string
  /** Where waves of light start, as a fraction of the canvas (0..1). */
  originX?: number
  originY?: number
  /** Share of windows that end up lit. */
  density?: number
  /** Distance between windows, px. */
  pitch?: number
  /** Light the windows inside the Electro Grid mark, centred on the canvas. */
  mark?: boolean
  /** Height of the mark as a fraction of the canvas height. */
  markScale?: number
}

/**
 * A neighbourhood at night, seen from above: a grid of windows that come on
 * in a wave when the page loads, flicker on and off slowly afterwards, and
 * light up under the pointer. It also answers the `lights` bus, so forms can
 * make it blink, surge or black out. Drawn on a canvas so a few thousand
 * windows cost one element. With reduced motion it paints one still frame.
 */
export function LightsCanvas({
  className = '',
  originX = 0.75,
  originY = 0.45,
  density = 0.2,
  pitch = 30,
  mark = false,
  markScale = 0.56,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const size = Math.max(4, Math.round(pitch * 0.25))
    let cols = 0
    let rows = 0
    let width = 0
    let height = 0
    let level = new Float32Array(0) // brightness now, 0..1
    let wake = new Float32Array(0) // ms after start at which the window may come on
    let dist = new Float32Array(0) // px from the origin
    let chance = new Float32Array(0) // probability the window is lit at rest
    let boost = new Float32Array(0) // short-lived extra light (sparks)
    let home = new Uint8Array(0) // lit at rest?
    let raf = 0
    let running = false
    let visible = true
    let start = performance.now()
    let lastToggle = 0
    let surgeAt = -1
    let darkUntil = 0
    const pointer = { x: -9999, y: -9999, active: false }

    const markMask = (): Uint8Array | null => {
      if (!mark) return null
      const off = document.createElement('canvas')
      off.width = cols
      off.height = rows
      const o = off.getContext('2d')
      if (!o) return null
      // scale the mark to `markScale` of the height, in grid cells, centred
      const cellsHigh = (height * markScale) / pitch
      const k = cellsHigh / MARK_VIEWBOX.h
      const cellsWide = MARK_VIEWBOX.w * k
      o.translate((cols - cellsWide) / 2, (rows - cellsHigh) / 2)
      o.scale(k, k)
      o.translate(-MARK_VIEWBOX.x, -MARK_VIEWBOX.y)
      o.fillStyle = '#fff'
      MARK_PATHS.forEach((d) => o.fill(new Path2D(d)))
      const data = o.getImageData(0, 0, cols, rows).data
      const mask = new Uint8Array(cols * rows)
      for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3] > 110 ? 1 : 0
      return mask
    }

    const layout = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      if (width === 0 || height === 0) return
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(width / pitch) + 1
      rows = Math.ceil(height / pitch) + 1
      const n = cols * rows
      level = new Float32Array(n)
      wake = new Float32Array(n)
      dist = new Float32Array(n)
      chance = new Float32Array(n)
      boost = new Float32Array(n)
      home = new Uint8Array(n)
      const mask = markMask()
      const ox = originX * width
      const oy = originY * height
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c
          chance[i] = mask ? (mask[i] ? 0.975 : density * 0.22) : density
          home[i] = Math.random() < chance[i] ? 1 : 0
          dist[i] = Math.hypot(c * pitch - ox, r * pitch - oy)
          wake[i] = 250 + dist[i] * 1.6 + Math.random() * 220
          if (still) level[i] = home[i]
        }
      }
      start = performance.now()
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const spill = Math.round(size * 0.7)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = level[r * cols + c]
          const x = c * pitch
          const y = r * pitch
          if (v > 0.02) {
            // soft spill of light around a lit window
            ctx.fillStyle = `rgba(255, 190, 70, ${0.1 * v})`
            ctx.fillRect(x - spill, y - spill, size + spill * 2, size + spill * 2)
            ctx.fillStyle = `rgba(255, ${Math.round(196 + 30 * v)}, ${Math.round(90 + 60 * v)}, ${0.25 + 0.75 * v})`
          } else {
            ctx.fillStyle = 'rgba(150, 185, 230, 0.11)'
          }
          ctx.fillRect(x, y, size, size)
        }
      }
    }

    const frame = (now: number) => {
      if (!running) return
      const t = now - start
      const n = level.length
      const dark = now < darkUntil

      // Slow life after the first wave: a few windows change their mind.
      if (t - lastToggle > 140) {
        lastToggle = t
        for (let k = 0; k < Math.max(2, n / 260); k++) {
          const i = (Math.random() * n) | 0
          if (t > wake[i]) home[i] = Math.random() < chance[i] ? 1 : 0
        }
      }

      const surge = surgeAt >= 0 ? now - surgeAt : -1
      if (surge > 2600) surgeAt = -1

      for (let i = 0; i < n; i++) {
        let want = !dark && t > wake[i] ? home[i] : 0
        if (!dark) {
          if (boost[i] > 0.01) {
            want = Math.max(want, boost[i])
            boost[i] *= 0.94
          }
          if (surge >= 0) {
            const phase = surge - dist[i] * 1.1
            if (phase > 0 && phase < 420) want = Math.max(want, 1 - phase / 420)
          }
          if (pointer.active) {
            const d = Math.hypot((i % cols) * pitch - pointer.x, ((i / cols) | 0) * pitch - pointer.y)
            if (d < 110) want = Math.max(want, 1 - d / 110)
          }
        }
        // lights come on fast and die slowly; a blackout is instant
        const rate = dark ? 0.45 : want > level[i] ? 0.22 : 0.05
        level[i] += (want - level[i]) * rate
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

    const onBus = (e: LightsEvent) => {
      if (still) return
      const now = performance.now()
      if (e === 'spark') {
        for (let k = 0; k < 7; k++) boost[(Math.random() * boost.length) | 0] = 1
      } else if (e === 'surge') {
        surgeAt = now
      } else {
        // out for a moment, then the opening wave plays again
        darkUntil = now + 650
        start = now + 650 - 200
        boost.fill(0)
      }
    }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      pointer.active =
        pointer.y > -120 && pointer.y < rect.height + 120 && pointer.x > -120 && pointer.x < rect.width + 120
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
    const unsubscribe = lights.subscribe(onBus)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      setRunning(false)
      cancelAnimationFrame(raf)
      resize.disconnect()
      seen.disconnect()
      unsubscribe()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [originX, originY, density, pitch, mark, markScale])

  return <canvas ref={ref} aria-hidden="true" className={className} />
}
