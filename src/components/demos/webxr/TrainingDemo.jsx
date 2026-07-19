import { useEffect, useRef, useState } from 'react'
import { box, merge, drawMesh, project, fitCanvas, loop, add } from './mini3d'

const IPD = 0.032 // half interpupillary distance, in projection units

// Dummy procedure: a four-step calibration, each step targeting a control.
const STEPS = [
  { id: 'power', label: 'Confirm main power isolated', target: [-0.42, 0.28, 3.2], hand: 'left' },
  { id: 'seal', label: 'Seat the sample cartridge', target: [0.0, 0.1, 3.05], hand: 'right' },
  { id: 'purge', label: 'Run the purge cycle', target: [0.42, 0.28, 3.2], hand: 'right' },
  { id: 'verify', label: 'Verify calibration readout', target: [0.0, 0.52, 3.2], hand: 'left' },
]

const RIG = merge([
  box([0, 0.05, 3.2], [0.62, 0.05, 0.3], '#39415c'), // bench
  box([0, 0.36, 3.34], [0.6, 0.28, 0.06], '#242b40'), // panel back
  box([0, 0.52, 3.2], [0.26, 0.1, 0.02], '#0e1220'), // readout screen
  box([0, 0.1, 3.05], [0.12, 0.06, 0.12], '#4c5875'), // cartridge bay
])

const BUTTON_COLORS = { pending: '#5b657f', active: '#ffb648', done: '#2fd4a0' }

export default function TrainingDemo() {
  const canvasRef = useRef(null)
  const [step, setStep] = useState(0)
  const [done, setDone] = useState([])
  const live = useRef({})
  live.current = { step, done }

  useEffect(() => {
    const canvas = canvasRef.current
    const { ctx, w, h } = fitCanvas(canvas)
    const eyeW = w / 2

    const drawEye = (t, ox, eye) => {
      const view = { w: eyeW, h, fov: 430, eye }
      ctx.save()
      ctx.beginPath()
      ctx.rect(ox, 0, eyeW, h)
      ctx.clip()
      ctx.translate(ox, 0)

      const sky = ctx.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#141a2b')
      sky.addColorStop(1, '#0b0e18')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, eyeW, h)

      // guardian grid
      ctx.strokeStyle = 'rgba(124, 92, 255, 0.2)'
      for (let g = -3; g <= 3; g++) {
        const a = project([g * 0.5, -0.5, 2], view)
        const b = project([g * 0.5, -0.5, 6], view)
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }

      drawMesh(ctx, RIG, (v) => v, view, { wire: 'rgba(0,0,0,0.3)' })

      // control targets
      const { step: cur, done: finished } = live.current
      STEPS.forEach((s, i) => {
        const state = finished.includes(s.id) ? 'done' : i === cur ? 'active' : 'pending'
        const p = project(s.target, view)
        const r = state === 'active' ? 9 + 2 * Math.sin(t * 4) : 7
        ctx.fillStyle = BUTTON_COLORS[state]
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.fill()
        if (state === 'active') {
          ctx.strokeStyle = 'rgba(255, 182, 72, 0.5)'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(p.x, p.y, r + 6 + 3 * Math.sin(t * 4), 0, Math.PI * 2)
          ctx.stroke()
        }
      })

      // controller ray, tracked toward the active target
      const active = STEPS[Math.min(cur, STEPS.length - 1)]
      const origin = add(
        active.hand === 'left' ? [-0.3, -0.42, 2.1] : [0.3, -0.42, 2.1],
        [0.02 * Math.sin(t * 1.6), 0.02 * Math.cos(t * 2.1), 0],
      )
      const o = project(origin, view)
      const tgt = project(active.target, view)
      ctx.strokeStyle = 'rgba(63, 216, 196, 0.85)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(o.x, o.y)
      ctx.lineTo(tgt.x, tgt.y)
      ctx.stroke()
      ctx.fillStyle = '#3fd8c4'
      ctx.beginPath()
      ctx.arc(o.x, o.y, 5, 0, Math.PI * 2)
      ctx.fill()

      // lens vignette
      const vig = ctx.createRadialGradient(eyeW / 2, h / 2, h * 0.28, eyeW / 2, h / 2, h * 0.62)
      vig.addColorStop(0, 'rgba(0,0,0,0)')
      vig.addColorStop(1, 'rgba(0,0,0,0.85)')
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, eyeW, h)
      ctx.restore()
    }

    return loop((t) => {
      ctx.fillStyle = '#05070d'
      ctx.fillRect(0, 0, w, h)
      drawEye(t, 0, -IPD)
      drawEye(t, eyeW, IPD)
      ctx.fillStyle = '#05070d'
      ctx.fillRect(eyeW - 1, 0, 2, h)
    })
  }, [])

  const complete = () => {
    const s = STEPS[step]
    if (!s) return
    setDone((d) => [...d, s.id])
    setStep((n) => n + 1)
  }

  const finished = step >= STEPS.length

  return (
    <div className="demo">
      <canvas ref={canvasRef} className="demo__surface demo__surface--tall" />

      <div className="xr-controls">
        <ol className="xr-steps">
          {STEPS.map((s, i) => (
            <li
              key={s.id}
              className={`xr-step${done.includes(s.id) ? ' is-done' : ''}${i === step ? ' is-active' : ''}`}
            >
              <span className="xr-step__dot" aria-hidden="true" />
              <span className="xr-step__label">{s.label}</span>
              <span className="xr-step__hand">{s.hand} hand</span>
            </li>
          ))}
        </ol>
        <div className="xr-controls__row">
          <button className="pill is-on" onClick={complete} disabled={finished}>
            {finished ? 'Procedure complete' : 'Confirm step'}
          </button>
          <button
            className="pill"
            onClick={() => {
              setStep(0)
              setDone([])
            }}
          >
            Reset
          </button>
          <span className="xr-progress">
            {done.length}/{STEPS.length} steps
          </span>
        </div>
      </div>

      <p className="demo__note">
        Stereo split view with a simulated 6DoF controller ray — the same scene rendered twice per frame, once per eye.
        That doubled frame cost is the reason XR content budgets at <strong>72–90 fps per eye</strong>. Real WebXR
        replaces the fixed eye offset with poses from <code>XRFrame.getViewerPose()</code>.
      </p>
    </div>
  )
}
