import { useEffect, useState } from 'react'

// Unity Web's defining characteristic in the browser is not frame rate — it is
// cold start. This models the load pipeline arithmetically so the trade-off is
// visible: download, decompress, instantiate, warm the heap, then first frame.

const CONNECTIONS = [
  { id: 'fiber', label: 'Fiber', mbps: 120 },
  { id: 'cable', label: 'Cable', mbps: 35 },
  { id: 'lte', label: '4G', mbps: 12 },
  { id: '3g', label: 'Slow 3G', mbps: 1.6 },
]

const PRESETS = [
  { id: 'unity', label: 'Unity Web build', mb: 28, engine: 'unity' },
  { id: 'unity-lite', label: 'Unity, stripped + Addressables', mb: 11, engine: 'unity' },
  { id: 'playcanvas', label: 'PlayCanvas equivalent', mb: 2.4, engine: 'light' },
  { id: 'three', label: 'Three.js + GLTF', mb: 1.6, engine: 'light' },
]

// Rough but defensible constants: Brotli ~28 MB/s decompress, WASM compile
// ~18 MB/s, IL2CPP heap warm-up is roughly fixed per build.
function model(mb, mbps, engine) {
  const download = (mb * 8) / mbps
  const decompress = engine === 'unity' ? mb / 28 : mb / 45
  const instantiate = engine === 'unity' ? mb / 18 : mb / 60
  const warmup = engine === 'unity' ? 0.9 : 0.12
  const firstFrame = engine === 'unity' ? 0.35 : 0.08
  return [
    { label: 'Download', s: download, color: '#4c8dff' },
    { label: 'Brotli decompress', s: decompress, color: '#7c5cff' },
    { label: 'WASM instantiate', s: instantiate, color: '#c04cff' },
    { label: 'Heap warm-up', s: warmup, color: '#ff6b57' },
    { label: 'First frame', s: firstFrame, color: '#2fd4a0' },
  ]
}

export default function UnityDemo() {
  const [preset, setPreset] = useState(PRESETS[0])
  const [conn, setConn] = useState(CONNECTIONS[1])
  const [elapsed, setElapsed] = useState(0)
  const [playing, setPlaying] = useState(false)

  const stages = model(preset.mb, conn.mbps, preset.engine)
  const total = stages.reduce((n, s) => n + s.s, 0)

  useEffect(() => {
    if (!playing) return
    let raf = 0
    const start = performance.now()
    const tick = (now) => {
      const t = (now - start) / 1000
      setElapsed(Math.min(t, total))
      if (t < total) raf = requestAnimationFrame(tick)
      else setPlaying(false)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, total])

  const replay = () => {
    setElapsed(0)
    setPlaying(true)
  }

  let cursor = 0
  const active = stages.find((s) => {
    const within = elapsed >= cursor && elapsed < cursor + s.s
    cursor += s.s
    return within
  })

  return (
    <div className="demo">
      <div className="coldstart">
        <div className="coldstart__controls">
          <div className="coldstart__group">
            <h5>Build</h5>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                className={`pill${preset.id === p.id ? ' is-on' : ''}`}
                onClick={() => {
                  setPreset(p)
                  setElapsed(0)
                  setPlaying(false)
                }}
              >
                {p.label} <em>{p.mb} MB</em>
              </button>
            ))}
          </div>
          <div className="coldstart__group">
            <h5>Connection</h5>
            {CONNECTIONS.map((c) => (
              <button
                key={c.id}
                className={`pill${conn.id === c.id ? ' is-on' : ''}`}
                onClick={() => {
                  setConn(c)
                  setElapsed(0)
                  setPlaying(false)
                }}
              >
                {c.label} <em>{c.mbps} Mb/s</em>
              </button>
            ))}
          </div>
        </div>

        <div className="coldstart__viz">
          <div className="coldstart__bar">
            {stages.map((s) => (
              <span
                key={s.label}
                className="coldstart__seg"
                style={{ width: `${(s.s / total) * 100}%`, background: s.color }}
                title={`${s.label}: ${s.s.toFixed(2)}s`}
              />
            ))}
            <span className="coldstart__playhead" style={{ left: `${(elapsed / total) * 100}%` }} />
          </div>

          <ul className="coldstart__legend">
            {stages.map((s) => (
              <li key={s.label}>
                <span className="coldstart__dot" style={{ background: s.color }} />
                {s.label}
                <strong>{s.s.toFixed(2)}s</strong>
              </li>
            ))}
          </ul>

          <div className="xr-controls__row">
            <button className="wasm__run" onClick={replay} disabled={playing}>
              {playing ? `Loading… ${active?.label ?? ''}` : 'Replay cold start'}
            </button>
            <span className="coldstart__total">
              <strong>{total.toFixed(1)}s</strong> to first frame
            </span>
          </div>
        </div>
      </div>

      <p className="demo__note">
        <span className="tag tag--sim">Modelled</span> Arithmetic, not a real Unity build — but the constants are
        realistic and the shape is right. A 28 MB Unity build on cable is{' '}
        <strong>{model(28, 35, 'unity').reduce((n, s) => n + s.s, 0).toFixed(1)}s</strong> before anything is
        interactive; the PlayCanvas equivalent is{' '}
        <strong>{model(2.4, 35, 'light').reduce((n, s) => n + s.s, 0).toFixed(1)}s</strong>. Switch to Slow 3G to see
        why mobile Unity Web is a hard sell. Unity buys you a mature editor and a shipped-game pipeline; you pay for it
        here, before the user sees a pixel.
      </p>
    </div>
  )
}
