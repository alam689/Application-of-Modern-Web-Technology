// A ~100-line software renderer, just enough to fake XR scenes on a 2D canvas
// without pulling in Three.js. Painter's algorithm, flat shading, one light.

export const rotY = ([x, y, z], a) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [c * x + s * z, y, -s * x + c * z]
}

export const rotX = ([x, y, z], a) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [x, c * y - s * z, s * y + c * z]
}

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Perspective projection. Camera sits at the origin looking down +z. */
export function project([x, y, z], { w, h, fov = 520, eye = 0 }) {
  const zz = Math.max(z, 0.05)
  return { x: w / 2 + ((x - eye) * fov) / zz, y: h / 2 - (y * fov) / zz, z: zz }
}

/** Axis-aligned box mesh centred at `c` with half-extents `s`. */
export function box(c, s, color) {
  const [cx, cy, cz] = c
  const [sx, sy, sz] = s
  const verts = [
    [cx - sx, cy - sy, cz - sz],
    [cx + sx, cy - sy, cz - sz],
    [cx + sx, cy + sy, cz - sz],
    [cx - sx, cy + sy, cz - sz],
    [cx - sx, cy - sy, cz + sz],
    [cx + sx, cy - sy, cz + sz],
    [cx + sx, cy + sy, cz + sz],
    [cx - sx, cy + sy, cz + sz],
  ]
  const faces = [
    [0, 1, 2, 3],
    [5, 4, 7, 6],
    [4, 0, 3, 7],
    [1, 5, 6, 2],
    [3, 2, 6, 7],
    [4, 5, 1, 0],
  ].map((i) => ({ i, color }))
  return { verts, faces }
}

/** Combines meshes into one vertex/face list, re-basing face indices. */
export function merge(meshes) {
  const verts = []
  const faces = []
  for (const m of meshes) {
    const offset = verts.length
    verts.push(...m.verts)
    faces.push(...m.faces.map((f) => ({ ...f, i: f.i.map((n) => n + offset) })))
  }
  return { verts, faces }
}

const LIGHT = norm([-0.4, 0.8, -0.5])

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.min(255, ((n >> 16) & 255) * amount)
  const g = Math.min(255, ((n >> 8) & 255) * amount)
  const b = Math.min(255, (n & 255) * amount)
  return `rgb(${r | 0} ${g | 0} ${b | 0})`
}

/**
 * Transforms, sorts back-to-front and fills every face of a mesh.
 * `xform` maps a model-space vertex to camera space.
 */
export function drawMesh(ctx, mesh, xform, view, opts = {}) {
  const world = mesh.verts.map(xform)
  const screen = world.map((v) => project(v, view))

  const sorted = mesh.faces
    .map((f) => ({
      f,
      depth: f.i.reduce((acc, n) => acc + world[n][2], 0) / f.i.length,
    }))
    .sort((a, b) => b.depth - a.depth)

  for (const { f } of sorted) {
    const [a, b, c] = f.i.map((n) => world[n])
    const normal = norm(cross(sub(b, a), sub(c, a)))
    if (normal[2] > 0) continue // back-face cull

    const lambert = 0.45 + 0.55 * Math.max(0, dot(normal, LIGHT))
    ctx.beginPath()
    f.i.forEach((n, k) => {
      const p = screen[n]
      if (k === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    })
    ctx.closePath()
    ctx.globalAlpha = opts.alpha ?? 1
    ctx.fillStyle = shade(f.color, lambert)
    ctx.fill()
    if (opts.wire) {
      ctx.strokeStyle = opts.wire
      ctx.lineWidth = 1
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
}

/** Sets up a hi-dpi backing store and returns the CSS-pixel dimensions. */
export function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = canvas.clientWidth || 400
  const h = canvas.clientHeight || 240
  canvas.width = w * dpr
  canvas.height = h * dpr
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return { ctx, w, h }
}

/**
 * Drives a draw callback on rAF, but also paints one frame immediately so the
 * scene is visible in a backgrounded tab (where rAF never fires).
 */
export function loop(draw) {
  let raf = 0
  let stopped = false
  const start = performance.now()
  const frame = (now) => {
    if (stopped) return
    draw((now - start) / 1000)
    raf = requestAnimationFrame(frame)
  }
  draw(0)
  raf = requestAnimationFrame(frame)
  return () => {
    stopped = true
    cancelAnimationFrame(raf)
  }
}
