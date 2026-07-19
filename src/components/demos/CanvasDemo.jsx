import { useEffect, useRef, useState } from 'react'

const COUNT = 900

/** Immediate-mode raster drawing: every particle is redrawn each frame on the CPU. */
export default function CanvasDemo() {
  const canvasRef = useRef(null)
  const [fps, setFps] = useState(0)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    const particles = Array.from({ length: COUNT }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      r: 1 + Math.random() * 2,
      hue: 190 + (i / COUNT) * 90,
    }))

    let raf
    let frames = 0
    let last = performance.now()

    const tick = (now) => {
      ctx.fillStyle = 'rgba(10, 13, 22, 0.28)'
      ctx.fillRect(0, 0, w, h)

      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0 || p.x > w) p.vx *= -1
        if (p.y < 0 || p.y > h) p.vy *= -1
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `hsl(${p.hue} 85% 65%)`
        ctx.fill()
      }

      frames += 1
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)))
        frames = 0
        last = now
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="demo">
      <canvas ref={canvasRef} className="demo__surface" />
      <p className="demo__note">
        {COUNT.toLocaleString()} particles redrawn per frame on the CPU — <strong>{fps} fps</strong>. Scale this to
        100,000 and the main thread stalls; that is the boundary where Canvas 2D hands off to a GPU renderer.
      </p>
    </div>
  )
}
