import { useEffect, useRef, useState } from 'react'

// The enterprise pattern Babylon.js gets used for: a 3D asset model bound to a
// live telemetry feed. The scene here is SVG rather than Babylon, but the data
// path — ingest, batch per frame, map sensor id to node, colour by threshold —
// is the one that actually matters in a digital twin.

const ASSETS = [
  { id: 'P-101', name: 'Feed pump', x: 60, y: 150, unit: '°C', base: 62, span: 10, warn: 74, alarm: 82 },
  { id: 'E-201', name: 'Heat exchanger', x: 170, y: 90, unit: '°C', base: 118, span: 14, warn: 136, alarm: 148 },
  { id: 'V-301', name: 'Separator', x: 300, y: 120, unit: 'bar', base: 8.4, span: 1.2, warn: 10.1, alarm: 11.2 },
  { id: 'C-401', name: 'Compressor', x: 300, y: 220, unit: 'rpm', base: 3200, span: 260, warn: 3620, alarm: 3800 },
  { id: 'T-501', name: 'Storage tank', x: 170, y: 250, unit: '%', base: 68, span: 12, warn: 88, alarm: 94 },
  { id: 'P-102', name: 'Transfer pump', x: 60, y: 250, unit: '°C', base: 58, span: 9, warn: 71, alarm: 79 },
]

const PIPES = [
  ['P-101', 'E-201'], ['E-201', 'V-301'], ['V-301', 'C-401'],
  ['C-401', 'T-501'], ['T-501', 'P-102'], ['P-102', 'P-101'],
]

const byId = Object.fromEntries(ASSETS.map((a) => [a.id, a]))

function stateOf(asset, value) {
  if (value >= asset.alarm) return 'alarm'
  if (value >= asset.warn) return 'warn'
  return 'ok'
}

export default function BabylonDemo() {
  const [values, setValues] = useState(() =>
    Object.fromEntries(ASSETS.map((a) => [a.id, a.base])),
  )
  const [rate, setRate] = useState(20)
  const [running, setRunning] = useState(true)
  const [log, setLog] = useState([])
  const [stats, setStats] = useState({ received: 0, applied: 0, dropped: 0 })

  const queue = useRef([])
  const drift = useRef(Object.fromEntries(ASSETS.map((a) => [a.id, 0])))
  const states = useRef(Object.fromEntries(ASSETS.map((a) => [a.id, 'ok'])))
  const rateRef = useRef(rate)
  rateRef.current = rate

  // Producer: stands in for an MQTT/WebSocket subscription.
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const perTick = Math.max(1, Math.round(rateRef.current / 20))
      for (let i = 0; i < perTick; i++) {
        const asset = ASSETS[(Math.random() * ASSETS.length) | 0]
        drift.current[asset.id] += (Math.random() - 0.47) * 0.16
        drift.current[asset.id] = Math.max(-1.1, Math.min(1.35, drift.current[asset.id]))
        const value = asset.base + drift.current[asset.id] * asset.span
        queue.current.push({ id: asset.id, value })
      }
    }, 50)
    return () => clearInterval(id)
  }, [running])

  // Consumer: drain the queue once per frame. This batching is the difference
  // between a twin that holds 60fps and one that dies at 500 msg/s.
  useEffect(() => {
    let raf = 0
    let stopped = false
    const MAX_PER_FRAME = 40

    const frame = () => {
      if (stopped) return
      const batch = queue.current
      if (batch.length) {
        const taken = batch.slice(-MAX_PER_FRAME)
        const dropped = Math.max(0, batch.length - MAX_PER_FRAME)
        queue.current = []

        const next = {}
        for (const msg of taken) next[msg.id] = msg.value
        setValues((prev) => ({ ...prev, ...next }))
        setStats((s) => ({
          received: s.received + batch.length,
          applied: s.applied + taken.length,
          dropped: s.dropped + dropped,
        }))

        for (const [id, value] of Object.entries(next)) {
          const asset = byId[id]
          const now = stateOf(asset, value)
          if (now !== states.current[id]) {
            const prevState = states.current[id]
            states.current[id] = now
            if (now !== 'ok' || prevState === 'alarm') {
              setLog((l) => [
                { id, state: now, value, asset: asset.name, seq: Math.random() },
                ...l.slice(0, 5),
              ])
            }
          }
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className="demo">
      <div className="twin">
        <svg className="twin__scene" viewBox="0 0 380 320" role="img" aria-label="Plant schematic with live sensors">
          {PIPES.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={byId[a].x}
              y1={byId[a].y}
              x2={byId[b].x}
              y2={byId[b].y}
              className="twin__pipe"
            />
          ))}
          {ASSETS.map((a) => {
            const v = values[a.id]
            const state = stateOf(a, v)
            return (
              <g key={a.id} className={`twin__asset twin__asset--${state}`}>
                <circle cx={a.x} cy={a.y} r={state === 'ok' ? 15 : 18} className="twin__halo" />
                <circle cx={a.x} cy={a.y} r={12} className="twin__body" />
                <text x={a.x} y={a.y + 4} className="twin__tag">
                  {a.id.split('-')[0]}
                </text>
                <text x={a.x} y={a.y - 22} className="twin__value">
                  {v >= 1000 ? Math.round(v) : v.toFixed(1)}
                  {a.unit}
                </text>
              </g>
            )
          })}
        </svg>

        <div className="twin__side">
          <div className="xr-controls__row">
            <button className="pill is-on" onClick={() => setRunning((r) => !r)}>
              {running ? 'Pause feed' : 'Resume feed'}
            </button>
          </div>
          <label className="slider">
            <span>Msg rate</span>
            <input type="range" min="20" max="1200" step="20" value={rate} onChange={(e) => setRate(+e.target.value)} />
          </label>
          <span className="xr-progress">{rate} msg/s</span>

          <dl className="xr-readout">
            <div>
              <dt>Received</dt>
              <dd>{stats.received.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Applied</dt>
              <dd>{stats.applied.toLocaleString()}</dd>
            </div>
            <div>
              <dt>Coalesced</dt>
              <dd>{stats.dropped.toLocaleString()}</dd>
            </div>
          </dl>

          <h5 className="twin__logtitle">Alarm log</h5>
          <ul className="twin__log">
            {log.length === 0 && <li className="is-empty">No threshold crossings yet.</li>}
            {log.map((e) => (
              <li key={e.seq} className={`is-${e.state}`}>
                <strong>{e.id}</strong> {e.asset} → {e.state.toUpperCase()} at{' '}
                {e.value >= 1000 ? Math.round(e.value) : e.value.toFixed(1)}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="demo__note">
        <span className="tag tag--sim">Simulated</span> Dummy telemetry, SVG instead of a Babylon scene — but the
        architecture is real. Push the rate to 1,200 msg/s: <strong>received</strong> climbs far faster than{' '}
        <strong>applied</strong>, because the consumer drains the queue once per frame and keeps only the newest value
        per asset. Rendering every message instead is the mistake that kills digital twins.
      </p>
    </div>
  )
}
