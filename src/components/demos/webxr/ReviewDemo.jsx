import { useEffect, useRef, useState } from 'react'
import { box, merge, drawMesh, project, fitCanvas, loop, rotX, rotY } from './mini3d'

// Stand-in for a CAD assembly: a bracket with a boss and two ribs.
const ASSEMBLY = merge([
  box([0, -0.35, 0], [0.9, 0.08, 0.55], '#8f9bb8'),
  box([0, 0.05, -0.35], [0.9, 0.35, 0.08], '#a7b2cc'),
  box([-0.55, -0.05, -0.1], [0.08, 0.28, 0.22], '#7c88a6'),
  box([0.55, -0.05, -0.1], [0.08, 0.28, 0.22], '#7c88a6'),
  box([0, 0.3, 0.05], [0.22, 0.22, 0.22], '#c6cfe4'),
])

// Dummy presence — in production these arrive over a WebRTC data channel.
const PEERS = [
  { id: 'a', name: 'Priya', role: 'Mechanical', color: '#3fd8c4', phase: 0 },
  { id: 'b', name: 'Marc', role: 'Manufacturing', color: '#ffb648', phase: 2.1 },
  { id: 'c', name: 'Dana', role: 'QA', color: '#ff6b9d', phase: 4.2 },
]

const NOTES = [
  { id: 1, at: [-0.55, 0.1, -0.1], author: 'Priya', text: 'Rib thickness is below the 4 mm draft minimum.' },
  { id: 2, at: [0, 0.42, 0.2], author: 'Marc', text: 'Boss needs a relief pocket or it will trap swarf.' },
  { id: 3, at: [0.6, -0.3, 0.3], author: 'Dana', text: 'No datum feature here — inspection cannot fixture it.' },
]

const CENTER = [0, 0, 5.2]

export default function ReviewDemo() {
  const canvasRef = useRef(null)
  const [cam, setCam] = useState({ yaw: 0.6, pitch: 0.25 })
  const [openNote, setOpenNote] = useState(NOTES[0].id)
  const [following, setFollowing] = useState(null)
  const drag = useRef(null)
  const live = useRef({})
  live.current = { cam, openNote, following }

  useEffect(() => {
    const canvas = canvasRef.current
    const { ctx, w, h } = fitCanvas(canvas)
    const view = { w, h, fov: 460 }

    const toCamera = (v, yaw, pitch) => {
      const r = rotX(rotY(v, yaw), pitch)
      return [r[0] + CENTER[0], r[1] + CENTER[1], r[2] + CENTER[2]]
    }

    return loop((t) => {
      const { cam: c, openNote: note, following: follow } = live.current
      // When following a peer, their orbit drives the camera instead of yours.
      const peer = PEERS.find((p) => p.id === follow)
      const yaw = peer ? peer.phase + t * 0.35 : c.yaw
      const pitch = peer ? 0.2 + 0.12 * Math.sin(t * 0.6) : c.pitch

      const bg = ctx.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, '#151a29')
      bg.addColorStop(1, '#0a0d16')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // ground grid
      ctx.strokeStyle = 'rgba(124, 92, 255, 0.16)'
      for (let g = -4; g <= 4; g++) {
        const a = project(toCamera([g * 0.35, -0.55, -1.4], yaw, pitch), view)
        const b = project(toCamera([g * 0.35, -0.55, 1.4], yaw, pitch), view)
        const cc = project(toCamera([-1.4, -0.55, g * 0.35], yaw, pitch), view)
        const d = project(toCamera([1.4, -0.55, g * 0.35], yaw, pitch), view)
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.moveTo(cc.x, cc.y)
        ctx.lineTo(d.x, d.y)
        ctx.stroke()
      }

      drawMesh(ctx, ASSEMBLY, (v) => toCamera(v, yaw, pitch), view, { wire: 'rgba(10,13,22,0.45)' })

      // annotation pins
      NOTES.forEach((n) => {
        const p = project(toCamera(n.at, yaw, pitch), view)
        const on = n.id === note
        ctx.fillStyle = on ? '#7c5cff' : 'rgba(124, 92, 255, 0.45)'
        ctx.beginPath()
        ctx.arc(p.x, p.y, on ? 11 : 8, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#fff'
        ctx.font = '600 11px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(n.id), p.x, p.y + 0.5)
      })
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'

      // peer cursors orbiting the part
      PEERS.forEach((peerItem) => {
        const a = peerItem.phase + t * 0.5
        const local = [Math.cos(a) * 1.15, 0.15 + 0.35 * Math.sin(a * 1.7), Math.sin(a) * 1.15]
        const p = project(toCamera(local, yaw, pitch), view)
        ctx.fillStyle = peerItem.color
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(p.x + 11, p.y + 4)
        ctx.lineTo(p.x + 4.5, p.y + 5)
        ctx.lineTo(p.x + 3, p.y + 12)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = 'rgba(8,10,17,0.8)'
        const label = peerItem.name
        ctx.font = '11px system-ui, sans-serif'
        const tw = ctx.measureText(label).width
        ctx.fillRect(p.x + 12, p.y + 8, tw + 10, 16)
        ctx.fillStyle = peerItem.color
        ctx.fillText(label, p.x + 17, p.y + 20)
      })

      if (peer) {
        ctx.fillStyle = 'rgba(63, 216, 196, 0.14)'
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = peer.color
        ctx.lineWidth = 2
        ctx.strokeRect(1, 1, w - 2, h - 2)
        ctx.fillStyle = peer.color
        ctx.font = '600 12px system-ui, sans-serif'
        ctx.fillText(`Following ${peer.name}'s view`, 14, 24)
      }
    })
  }, [])

  const onPointerDown = (e) => {
    drag.current = { x: e.clientX, y: e.clientY, ...cam }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e) => {
    if (!drag.current) return
    setFollowing(null)
    setCam({
      yaw: drag.current.yaw + (e.clientX - drag.current.x) * 0.008,
      pitch: Math.max(-0.6, Math.min(0.9, drag.current.pitch + (e.clientY - drag.current.y) * 0.005)),
    })
  }
  const onPointerUp = () => {
    drag.current = null
  }

  const note = NOTES.find((n) => n.id === openNote)

  return (
    <div className="demo">
      <canvas
        ref={canvasRef}
        className="demo__surface demo__surface--tall xr-grab"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="xr-controls">
        <div className="xr-peers">
          <span className="xr-peers__title">In session</span>
          {PEERS.map((p) => (
            <button
              key={p.id}
              className={`xr-peer${following === p.id ? ' is-on' : ''}`}
              style={{ '--peer': p.color }}
              onClick={() => setFollowing(following === p.id ? null : p.id)}
            >
              <span className="xr-peer__dot" />
              <span>
                <strong>{p.name}</strong>
                <em>{p.role}</em>
              </span>
              <span className="xr-peer__cta">{following === p.id ? 'Stop' : 'Follow'}</span>
            </button>
          ))}
        </div>

        <div className="xr-notes">
          <div className="xr-controls__row">
            {NOTES.map((n) => (
              <button
                key={n.id}
                className={`pill${openNote === n.id ? ' is-on' : ''}`}
                onClick={() => setOpenNote(n.id)}
              >
                Note {n.id}
              </button>
            ))}
          </div>
          <blockquote className="xr-note">
            <p>{note.text}</p>
            <cite>— {note.author}</cite>
          </blockquote>
        </div>
      </div>

      <p className="demo__note">
        Drag to orbit; the three peer cursors and their annotations are replayed from dummy data. Click{' '}
        <strong>Follow</strong> to hand camera control to another reviewer — the mechanic behind “join from a shared
        URL”. Production swaps the scripted paths for pose updates on a <code>RTCDataChannel</code>.
      </p>
    </div>
  )
}
