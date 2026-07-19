import { useEffect, useRef } from 'react'
import Stars from './Stars'
import CanvasDemo from './demos/CanvasDemo'
import SvgDemo from './demos/SvgDemo'
import WebGpuDemo from './demos/WebGpuDemo'
import WebXrDemo from './demos/WebXrDemo'
import WebGlDemo from './demos/WebGlDemo'
import WasmDemo from './demos/WasmDemo'
import ThreeDemo from './demos/ThreeDemo'
import BabylonDemo from './demos/BabylonDemo'
import PlayCanvasDemo from './demos/PlayCanvasDemo'
import UnityDemo from './demos/UnityDemo'
import PixelStreamingDemo from './demos/PixelStreamingDemo'

const DEMOS = {
  webgpu: WebGpuDemo,
  webgl: WebGlDemo,
  threejs: ThreeDemo,
  babylonjs: BabylonDemo,
  playcanvas: PlayCanvasDemo,
  'unity-web': UnityDemo,
  'pixel-streaming': PixelStreamingDemo,
  'wasm-webgpu': WasmDemo,
  canvas2d: CanvasDemo,
  svg: SvgDemo,
  webxr: WebXrDemo,
}

function VersusCell({ value }) {
  if (typeof value === 'boolean') {
    return (
      <td className={value ? 'versus--yes' : 'versus--no'}>
        <span aria-hidden="true">{value ? '✓' : '✕'}</span>
        <span className="sr-only">{value ? 'yes' : 'no'}</span>
      </td>
    )
  }
  return <td>{value}</td>
}

export default function TechDetail({ tech, capability, onClose }) {
  const panelRef = useRef(null)
  const Demo = DEMOS[tech.id]

  useEffect(() => {
    panelRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label={`${tech.name} details`}>
      <div className="drawer__scrim" onClick={onClose} />
      <aside
        className="drawer__panel"
        ref={panelRef}
        tabIndex={-1}
        style={{ '--accent': tech.accent }}
      >
        <button className="drawer__close" onClick={onClose} aria-label="Close details">
          ✕
        </button>

        <header className="drawer__head">
          <h2>{tech.name}</h2>
          <p className="drawer__tagline">{tech.tagline}</p>
          <Stars value={tech.rating} />
          <p className="drawer__summary">{tech.summary}</p>
        </header>

        <dl className="drawer__facts">
          <div>
            <dt>Performance</dt>
            <dd>{tech.performance}</dd>
          </div>
          <div>
            <dt>Browser support</dt>
            <dd>{tech.browserSupport}</dd>
          </div>
          <div>
            <dt>Best for</dt>
            <dd>{tech.bestFor.join(', ')}</dd>
          </div>
          <div>
            <dt>On this device</dt>
            <dd className={`livedot livedot--${capability?.status ?? 'pending'}`}>{capability?.detail ?? '—'}</dd>
          </div>
        </dl>

        {Demo && (
          <section className="drawer__section">
            <h3>Live demo</h3>
            <Demo capability={capability} />
          </section>
        )}

        {tech.versus && (
          <section className="drawer__section">
            <h3>WebGL vs WebGPU</h3>
            <table className="versus">
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  <th scope="col">WebGL</th>
                  <th scope="col">WebGPU</th>
                </tr>
              </thead>
              <tbody>
                {tech.versus.map((row) => (
                  <tr key={row.feature}>
                    <th scope="row">{row.feature}</th>
                    <VersusCell value={row.webgl} />
                    <VersusCell value={row.webgpu} />
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section className="drawer__section">
          <h3>Applications</h3>
          <ol className="applist">
            {tech.applications.map((a) => (
              <li key={a.title}>
                <strong>{a.title}</strong>
                <span>{a.detail}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="drawer__section">
          <h3>Trade-offs</h3>
          <ul className="bullets">
            {tech.tradeoffs.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>

        <section className="drawer__section">
          <h3>Typical stack</h3>
          <ul className="chips">
            {tech.stack.map((s) => (
              <li key={s} className="chip chip--solid">
                {s}
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  )
}
