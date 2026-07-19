import { useEffect, useMemo, useRef, useState } from 'react'

// Three.js's core value is the scene graph: transforms compose down the tree, so
// rotating a parent moves every descendant. This is a ~100-line software
// renderer demonstrating that idea — not the library itself.

const SCENE = {
  id: 'scene',
  name: 'Scene',
  spin: 0,
  children: [
    {
      id: 'rig',
      name: 'Group "turntable"',
      spin: 0.5,
      children: [
        {
          id: 'hub',
          name: 'Mesh "hub"',
          pos: [0, 0, 0],
          size: 0.55,
          color: [124, 92, 255],
          spin: 0.8,
          children: [],
        },
        {
          id: 'armA',
          name: 'Group "arm A"',
          pos: [1.5, 0, 0],
          spin: 1.6,
          children: [
            { id: 'podA', name: 'Mesh "pod A"', pos: [0, 0, 0], size: 0.3, color: [47, 212, 160], spin: 0, children: [] },
            { id: 'tipA', name: 'Mesh "tip A"', pos: [0.55, 0, 0], size: 0.16, color: [255, 182, 72], spin: 0, children: [] },
          ],
        },
        {
          id: 'armB',
          name: 'Group "arm B"',
          pos: [-1.5, 0, 0],
          spin: -1.2,
          children: [
            { id: 'podB', name: 'Mesh "pod B"', pos: [0, 0, 0], size: 0.3, color: [0, 184, 217], spin: 0, children: [] },
            { id: 'tipB', name: 'Mesh "tip B"', pos: [-0.55, 0, 0], size: 0.16, color: [229, 72, 77], spin: 0, children: [] },
          ],
        },
      ],
    },
  ],
}

const CUBE_VERTS = [
  [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
  [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
]
const CUBE_FACES = [
  { idx: [0, 1, 2, 3], n: [0, 0, -1] },
  { idx: [5, 4, 7, 6], n: [0, 0, 1] },
  { idx: [4, 0, 3, 7], n: [-1, 0, 0] },
  { idx: [1, 5, 6, 2], n: [1, 0, 0] },
  { idx: [3, 2, 6, 7], n: [0, 1, 0] },
  { idx: [4, 5, 1, 0], n: [0, -1, 0] },
]

const rotY = (a) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [c, 0, s, 0, 1, 0, -s, 0, c]
}
const apply = (m, [x, y, z]) => [
  m[0] * x + m[1] * y + m[2] * z,
  m[3] * x + m[4] * y + m[5] * z,
  m[6] * x + m[7] * y + m[8] * z,
]
const mul = (a, b) => {
  const out = new Array(9)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]
    }
  }
  return out
}

function flatten(node, depth = 0, out = []) {
  out.push({ node, depth })
  node.children?.forEach((c) => flatten(c, depth + 1, out))
  return out
}

export default function ThreeDemo() {
  const canvasRef = useRef(null)
  const [hidden, setHidden] = useState(() => new Set())
  const [speed, setSpeed] = useState(1)
  const [drawn, setDrawn] = useState(0)
  const hiddenRef = useRef(hidden)
  const speedRef = useRef(speed)
  hiddenRef.current = hidden
  speedRef.current = speed

  const nodes = useMemo(() => flatten(SCENE), [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    let raf = 0
    let stopped = false
    const start = performance.now()

    const render = (now) => {
      const t = ((now - start) / 1000) * speedRef.current
      ctx.fillStyle = '#0a0d16'
      ctx.fillRect(0, 0, w, h)

      // Walk the graph, composing parent transforms into world transforms.
      const faces = []
      const walk = (node, parentRot, parentPos) => {
        if (hiddenRef.current.has(node.id)) return
        const local = rotY((node.spin || 0) * t)
        const rot = mul(parentRot, local)
        const offset = node.pos ? apply(parentRot, node.pos) : [0, 0, 0]
        const pos = [parentPos[0] + offset[0], parentPos[1] + offset[1], parentPos[2] + offset[2]]

        if (node.size) {
          for (const face of CUBE_FACES) {
            const pts = face.idx.map((i) => {
              const v = CUBE_VERTS[i].map((c) => c * node.size)
              const r = apply(rot, v)
              return [r[0] + pos[0], r[1] + pos[1], r[2] + pos[2]]
            })
            const n = apply(rot, face.n)
            const depth = pts.reduce((s, p) => s + p[2], 0) / 4
            faces.push({ pts, n, depth, color: node.color })
          }
        }
        node.children?.forEach((c) => walk(c, rot, pos))
      }
      walk(SCENE, [1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 0, 0])

      // Painter's algorithm — a depth buffer is what a real GPU gives you.
      faces.sort((a, b) => a.depth - b.depth)

      const project = ([x, y, z]) => {
        const d = 6
        const s = (d / (d - z)) * Math.min(w, h) * 0.28
        return [w / 2 + x * s, h / 2 - y * s * 0.92]
      }

      let painted = 0
      for (const f of faces) {
        if (f.n[2] > 0.02) continue // back-face cull
        const light = Math.max(0.25, 0.35 + 0.65 * Math.max(0, -f.n[2] * 0.6 + f.n[1] * 0.5 + 0.4))
        const [r, g, b] = f.color
        ctx.beginPath()
        const p0 = project(f.pts[0])
        ctx.moveTo(p0[0], p0[1])
        for (let i = 1; i < f.pts.length; i++) {
          const p = project(f.pts[i])
          ctx.lineTo(p[0], p[1])
        }
        ctx.closePath()
        ctx.fillStyle = `rgb(${r * light | 0} ${g * light | 0} ${b * light | 0})`
        ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.09)'
        ctx.stroke()
        painted++
      }
      setDrawn(painted)

      if (!stopped) raf = requestAnimationFrame(render)
    }
    render(start)
    raf = requestAnimationFrame(render)

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
    }
  }, [])

  const toggle = (id) =>
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="demo">
      <div className="scenegraph">
        <canvas ref={canvasRef} className="scenegraph__view" />
        <div className="scenegraph__tree">
          <h4>Scene graph</h4>
          <ul>
            {nodes.map(({ node, depth }) => (
              <li key={node.id} style={{ paddingLeft: `${depth * 12}px` }}>
                <label className={hidden.has(node.id) ? 'is-off' : ''}>
                  <input type="checkbox" checked={!hidden.has(node.id)} onChange={() => toggle(node.id)} />
                  <span>{node.name}</span>
                  {node.spin ? <em>spin {node.spin}</em> : null}
                </label>
              </li>
            ))}
          </ul>
          <label className="slider">
            <span>Time</span>
            <input type="range" min="0" max="2" step="0.1" value={speed} onChange={(e) => setSpeed(+e.target.value)} />
          </label>
        </div>
      </div>

      <p className="demo__note">
        <span className="tag tag--sim">Simulated</span> A hand-written software renderer, not Three.js — but the model
        is the one Three.js gives you. Hide <strong>Group “turntable”</strong> and its whole subtree vanishes; hide{' '}
        <strong>Group “arm A”</strong> and its pod and tip go with it. Transforms compose down the tree, so the tips
        inherit three rotations at once. {drawn} faces sorted and painted per frame on the CPU — the depth sort is the
        job a real GPU depth buffer does for free.
      </p>
    </div>
  )
}
