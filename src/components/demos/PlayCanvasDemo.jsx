import { useEffect, useRef, useState } from 'react'

// PlayCanvas's shape is an entity/component tree driven by a fixed update loop,
// in a runtime small enough to start before a heavier engine finishes
// downloading. This is that loop, hand-rolled: pointer-steered ship, orb
// pickups, particle components, no engine.

const ORB_COUNT = 7

export default function PlayCanvasDemo() {
  const canvasRef = useRef(null)
  const [score, setScore] = useState(0)
  const [entities, setEntities] = useState(1 + ORB_COUNT)
  const [running, setRunning] = useState(true)
  const runningRef = useRef(running)
  runningRef.current = running

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    // "Entities", each a bag of components — the PlayCanvas mental model.
    const ship = {
      tag: 'ship',
      transform: { x: w / 2, y: h / 2, angle: 0 },
      velocity: { x: 0, y: 0 },
      target: { x: w / 2, y: h / 2 },
    }
    let orbs = Array.from({ length: ORB_COUNT }, () => ({
      tag: 'orb',
      transform: { x: 30 + Math.random() * (w - 60), y: 30 + Math.random() * (h - 60) },
      collider: { radius: 9 },
      bob: Math.random() * 6.28,
    }))
    let particles = []

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect()
      ship.target.x = e.clientX - rect.left
      ship.target.y = e.clientY - rect.top
    }
    canvas.addEventListener('pointermove', onMove)

    let raf = 0
    let stopped = false
    let last = performance.now()

    const update = (dt) => {
      // Steering component
      const dx = ship.target.x - ship.transform.x
      const dy = ship.target.y - ship.transform.y
      ship.velocity.x += dx * 6 * dt
      ship.velocity.y += dy * 6 * dt
      ship.velocity.x *= 0.9
      ship.velocity.y *= 0.9
      ship.transform.x += ship.velocity.x * dt
      ship.transform.y += ship.velocity.y * dt
      if (Math.hypot(ship.velocity.x, ship.velocity.y) > 12) {
        ship.transform.angle = Math.atan2(ship.velocity.y, ship.velocity.x)
      }

      // Collision component
      orbs = orbs.filter((orb) => {
        const d = Math.hypot(orb.transform.x - ship.transform.x, orb.transform.y - ship.transform.y)
        if (d > orb.collider.radius + 11) return true
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * 6.28
          const sp = 40 + Math.random() * 90
          particles.push({
            x: orb.transform.x, y: orb.transform.y,
            vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            life: 0.5 + Math.random() * 0.35,
          })
        }
        setScore((s) => s + 1)
        return false
      })

      if (orbs.length < ORB_COUNT) {
        orbs.push({
          tag: 'orb',
          transform: { x: 30 + Math.random() * (w - 60), y: 30 + Math.random() * (h - 60) },
          collider: { radius: 9 },
          bob: Math.random() * 6.28,
        })
      }

      particles = particles.filter((p) => {
        p.life -= dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vx *= 0.94
        p.vy *= 0.94
        return p.life > 0
      })

      setEntities(1 + orbs.length + particles.length)
    }

    const draw = (now) => {
      ctx.fillStyle = '#0a0d16'
      ctx.fillRect(0, 0, w, h)

      for (const orb of orbs) {
        const r = 7 + Math.sin(now / 320 + orb.bob) * 1.6
        ctx.beginPath()
        ctx.arc(orb.transform.x, orb.transform.y, r, 0, Math.PI * 2)
        ctx.fillStyle = '#ffa62b'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(orb.transform.x, orb.transform.y, r + 6, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(255,166,43,0.28)'
        ctx.stroke()
      }

      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life * 1.6)
        ctx.fillStyle = '#ffd08a'
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3)
      }
      ctx.globalAlpha = 1

      ctx.save()
      ctx.translate(ship.transform.x, ship.transform.y)
      ctx.rotate(ship.transform.angle)
      ctx.beginPath()
      ctx.moveTo(13, 0)
      ctx.lineTo(-9, 7)
      ctx.lineTo(-5, 0)
      ctx.lineTo(-9, -7)
      ctx.closePath()
      ctx.fillStyle = '#e8ecf6'
      ctx.fill()
      ctx.restore()
    }

    const frame = (now) => {
      if (stopped) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (runningRef.current) update(dt)
      draw(now)
      raf = requestAnimationFrame(frame)
    }
    draw(last)
    raf = requestAnimationFrame(frame)

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <div className="demo">
      <canvas ref={canvasRef} className="demo__surface demo__surface--tall" />
      <div className="xr-controls">
        <div className="xr-controls__row">
          <span className="xr-progress">Move your pointer over the canvas to steer</span>
          <button className="pill is-on" onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Resume'}
          </button>
        </div>
        <dl className="xr-readout">
          <div>
            <dt>Score</dt>
            <dd>{score}</dd>
          </div>
          <div>
            <dt>Live entities</dt>
            <dd>{entities}</dd>
          </div>
          <div>
            <dt>Components</dt>
            <dd>transform · velocity · collider</dd>
          </div>
        </dl>
      </div>
      <p className="demo__note">
        <span className="tag tag--sim">Simulated</span> Not the PlayCanvas runtime — but this is its model: entities
        are bags of components, a fixed update runs the systems, and the whole thing is small enough to be interactive
        immediately. That cold-start advantage is the entire reason playable ads pick PlayCanvas over Unity; the Unity
        demo shows the other side of that trade.
      </p>
    </div>
  )
}
