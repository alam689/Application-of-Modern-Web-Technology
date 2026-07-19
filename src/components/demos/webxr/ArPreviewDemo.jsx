import { useEffect, useRef, useState } from 'react'
import { box, merge, drawMesh, project, fitCanvas, loop, rotY, add } from './mini3d'

const FLOOR_Y = -1.15

// Dummy catalogue — the sort of payload a real AR preview would fetch per SKU.
const PRODUCTS = {
  chair: {
    label: 'Lounge chair',
    sku: 'FRN-1042',
    footprint: '0.62 × 0.60 m',
    mesh: merge([
      box([0, 0.45, 0], [0.28, 0.04, 0.28], '#d08a52'),
      box([0, 0.74, -0.24], [0.28, 0.26, 0.04], '#d08a52'),
      box([-0.23, 0.22, -0.23], [0.03, 0.22, 0.03], '#7a5136'),
      box([0.23, 0.22, -0.23], [0.03, 0.22, 0.03], '#7a5136'),
      box([-0.23, 0.22, 0.23], [0.03, 0.22, 0.03], '#7a5136'),
      box([0.23, 0.22, 0.23], [0.03, 0.22, 0.03], '#7a5136'),
    ]),
  },
  desk: {
    label: 'Standing desk',
    sku: 'FRN-2207',
    footprint: '1.20 × 0.60 m',
    mesh: merge([
      box([0, 0.74, 0], [0.6, 0.025, 0.3], '#b9c2d4'),
      box([-0.52, 0.37, 0], [0.04, 0.37, 0.24], '#4c5875'),
      box([0.52, 0.37, 0], [0.04, 0.37, 0.24], '#4c5875'),
      box([0, 0.1, 0], [0.5, 0.03, 0.04], '#4c5875'),
    ]),
  },
  scanner: {
    label: 'Bench scanner',
    sku: 'MED-0088',
    footprint: '0.70 × 0.50 m',
    mesh: merge([
      box([0, 0.16, 0], [0.35, 0.16, 0.25], '#e6ebf5'),
      box([0, 0.44, -0.12], [0.3, 0.14, 0.1], '#2c3550'),
      box([0, 0.44, -0.02], [0.24, 0.1, 0.01], '#3fd8c4'),
      box([0, 0.05, 0.2], [0.3, 0.04, 0.04], '#9aa5bf'),
    ]),
  },
}

/**
 * Simulated AR: a procedural "camera feed", a detected floor plane, a hit-test
 * reticle that follows the pointer, and a placed product anchored to the plane.
 */
export default function ArPreviewDemo() {
  const canvasRef = useRef(null)
  const [productId, setProductId] = useState('chair')
  const [scale, setScale] = useState(1)
  const [yaw, setYaw] = useState(0.4)
  const [placed, setPlaced] = useState({ x: 0, z: 3.4 })
  const [reticle, setReticle] = useState({ x: 0, z: 3.4 })
  const [hint, setHint] = useState('Plane detected — tap to place')

  // Latest values, read inside the animation loop without restarting it.
  const live = useRef({})
  live.current = { productId, scale, yaw, placed, reticle }

  useEffect(() => {
    const canvas = canvasRef.current
    const { ctx, w, h } = fitCanvas(canvas)
    const view = { w, h, fov: 420 }

    const draw = (t) => {
      const { productId: pid, scale: s, yaw: ry, placed: p, reticle: r } = live.current

      // --- fake camera feed: back wall, side walls, floor -------------------
      const wall = ctx.createLinearGradient(0, 0, 0, h)
      wall.addColorStop(0, '#2b3040')
      wall.addColorStop(1, '#1a1e2a')
      ctx.fillStyle = wall
      ctx.fillRect(0, 0, w, h)

      const horizon = project([0, 1.6, 9], view).y
      const floorGrad = ctx.createLinearGradient(0, horizon, 0, h)
      floorGrad.addColorStop(0, '#232838')
      floorGrad.addColorStop(1, '#171b26')
      ctx.fillStyle = floorGrad
      ctx.fillRect(0, project([0, FLOOR_Y, 9], view).y, w, h)

      // --- detected plane: grid, drawn as the tracking overlay would --------
      ctx.strokeStyle = 'rgba(124, 92, 255, 0.28)'
      ctx.lineWidth = 1
      for (let gx = -4; gx <= 4; gx++) {
        const a = project([gx * 0.6, FLOOR_Y, 1.2], view)
        const b = project([gx * 0.6, FLOOR_Y, 9], view)
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
      for (let gz = 2; gz <= 15; gz++) {
        const a = project([-2.4, FLOOR_Y, gz * 0.6], view)
        const b = project([2.4, FLOOR_Y, gz * 0.6], view)
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }

      // --- hit-test reticle -------------------------------------------------
      const rp = project([r.x, FLOOR_Y, r.z], view)
      const rr = (1400 / r.z) * 0.05
      ctx.strokeStyle = '#3fd8c4'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.ellipse(rp.x, rp.y, rr, rr * 0.38, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(rp.x, rp.y, rr * (0.5 + 0.12 * Math.sin(t * 3)), rr * 0.2, 0, 0, Math.PI * 2)
      ctx.stroke()

      // --- contact shadow ---------------------------------------------------
      const sp = project([p.x, FLOOR_Y, p.z], view)
      const sr = (1400 / p.z) * 0.055 * s
      ctx.fillStyle = 'rgba(0,0,0,0.42)'
      ctx.beginPath()
      ctx.ellipse(sp.x, sp.y + 2, sr, sr * 0.34, 0, 0, Math.PI * 2)
      ctx.fill()

      // --- the anchored product --------------------------------------------
      const mesh = PRODUCTS[pid].mesh
      drawMesh(ctx, mesh, (v) => add(rotY([v[0] * s, v[1] * s, v[2] * s], ry), [p.x, FLOOR_Y, p.z]), view, {
        wire: 'rgba(0,0,0,0.28)',
      })

      // --- AR HUD chrome ----------------------------------------------------
      ctx.strokeStyle = 'rgba(63, 216, 196, 0.85)'
      ctx.lineWidth = 2
      const m = 12
      const c = 16
      ;[
        [m, m, 1, 1],
        [w - m, m, -1, 1],
        [m, h - m, 1, -1],
        [w - m, h - m, -1, -1],
      ].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath()
        ctx.moveTo(cx + dx * c, cy)
        ctx.lineTo(cx, cy)
        ctx.lineTo(cx, cy + dy * c)
        ctx.stroke()
      })

      ctx.fillStyle = 'rgba(8, 10, 17, 0.72)'
      ctx.fillRect(m, h - m - 26, 186, 20)
      ctx.fillStyle = '#3fd8c4'
      ctx.font = '11px ui-monospace, monospace'
      ctx.fillText(`● tracking · plane @ y=${FLOOR_Y.toFixed(2)}m`, m + 8, h - m - 12)
    }

    return loop(draw)
  }, [])

  // Pointer position → a point on the floor plane, the same job a real
  // XRSession does with requestHitTestSource().
  const hitTest = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height
    const z = 2.2 + (1 - ny) * 4.2
    return { x: nx * z * 1.1, z }
  }

  const product = PRODUCTS[productId]

  return (
    <div className="demo">
      <canvas
        ref={canvasRef}
        className="demo__surface demo__surface--tall"
        onPointerMove={(e) => setReticle(hitTest(e))}
        onClick={(e) => {
          setPlaced(hitTest(e))
          setHint('Anchor created — object stays put as the camera moves')
        }}
      />

      <div className="xr-controls">
        <div className="xr-controls__row">
          {Object.entries(PRODUCTS).map(([id, p]) => (
            <button
              key={id}
              className={`pill${productId === id ? ' is-on' : ''}`}
              onClick={() => setProductId(id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="xr-controls__row">
          <label className="slider">
            <span>Scale</span>
            <input
              type="range"
              min="0.6"
              max="1.6"
              step="0.01"
              value={scale}
              onChange={(e) => setScale(+e.target.value)}
            />
          </label>
          <label className="slider">
            <span>Rotate</span>
            <input
              type="range"
              min="0"
              max="6.28"
              step="0.01"
              value={yaw}
              onChange={(e) => setYaw(+e.target.value)}
            />
          </label>
        </div>
        <dl className="xr-readout">
          <div>
            <dt>SKU</dt>
            <dd>{product.sku}</dd>
          </div>
          <div>
            <dt>Footprint</dt>
            <dd>{product.footprint}</dd>
          </div>
          <div>
            <dt>Anchor</dt>
            <dd>
              x {placed.x.toFixed(2)} · z {placed.z.toFixed(2)}
            </dd>
          </div>
        </dl>
      </div>

      <p className="demo__note">
        <strong>{hint}.</strong> Move the pointer to run the hit test, click to drop an anchor. Real WebXR swaps the
        procedural room for the device camera and the pointer for{' '}
        <code>XRSession.requestHitTestSource()</code> — the scene graph and anchor logic above are unchanged.
      </p>
    </div>
  )
}
