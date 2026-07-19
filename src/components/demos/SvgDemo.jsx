import { useState } from 'react'

const NODES = [
  { id: 'ui', label: 'React UI', x: 60, y: 40, note: 'State, routing, controls — plain DOM.' },
  { id: 'engine', label: 'Engine', x: 240, y: 40, note: 'Three.js / Babylon.js scene graph.' },
  { id: 'gpu', label: 'WebGPU', x: 240, y: 150, note: 'Render + compute pipelines on the device GPU.' },
  { id: 'wasm', label: 'WASM core', x: 60, y: 150, note: 'Ported C++/Rust numerics, SIMD enabled.' },
]

const EDGES = [
  ['ui', 'engine'],
  ['engine', 'gpu'],
  ['ui', 'wasm'],
  ['wasm', 'gpu'],
]

const byId = Object.fromEntries(NODES.map((n) => [n.id, n]))
const W = 120
const H = 46

/** Retained-mode vector graphics: each node is a focusable, styleable DOM element. */
export default function SvgDemo() {
  const [active, setActive] = useState('gpu')

  return (
    <div className="demo">
      <svg className="demo__surface" viewBox="0 0 420 240" role="img" aria-label="Rendering stack diagram">
        {EDGES.map(([from, to]) => {
          const a = byId[from]
          const b = byId[to]
          return (
            <line
              key={`${from}-${to}`}
              x1={a.x + W / 2}
              y1={a.y + H / 2}
              x2={b.x + W / 2}
              y2={b.y + H / 2}
              className="diagram__edge"
            />
          )
        })}
        {NODES.map((n) => (
          <g
            key={n.id}
            className={`diagram__node${active === n.id ? ' is-active' : ''}`}
            tabIndex={0}
            role="button"
            aria-pressed={active === n.id}
            onMouseEnter={() => setActive(n.id)}
            onFocus={() => setActive(n.id)}
            onClick={() => setActive(n.id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setActive(n.id)}
          >
            <rect x={n.x} y={n.y} width={W} height={H} rx={10} />
            <text x={n.x + W / 2} y={n.y + H / 2 + 5} textAnchor="middle">
              {n.label}
            </text>
          </g>
        ))}
      </svg>
      <p className="demo__note">
        <strong>{byId[active].label}</strong> — {byId[active].note} Every node is a real element: hover, click and{' '}
        <kbd>Tab</kbd> all work with no hit-testing code.
      </p>
    </div>
  )
}
