import { useEffect, useRef, useState } from 'react'

// Pixel streaming's whole trade is: unlimited fidelity, paid for in latency.
// You cannot feel that from a description, so this simulates it — your input is
// held in a queue for one round trip before the "server" renders it, and the
// resulting frame is held again on the way back. Drag the scene and feel it.

export default function PixelStreamingDemo() {
  const canvasRef = useRef(null)
  const [rtt, setRtt] = useState(45)
  const [bitrate, setBitrate] = useState(12)
  const [stats, setStats] = useState({ latency: 0, dropped: 0, fps: 0 })

  const rttRef = useRef(rtt)
  const bitrateRef = useRef(bitrate)
  rttRef.current = rtt
  bitrateRef.current = bitrate

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    let localYaw = 0.6 // what the user has asked for, right now
    let dragging = false
    let lastX = 0

    const inputQueue = [] // client → server, delayed by rtt/2
    const frameQueue = [] // server → client, delayed by rtt/2
    let serverYaw = localYaw
    let dropped = 0
    let frames = 0
    let lastFps = performance.now()

    const onDown = (e) => {
      dragging = true
      lastX = e.clientX
      canvas.setPointerCapture?.(e.pointerId)
    }
    const onUp = () => {
      dragging = false
    }
    const onMove = (e) => {
      if (!dragging) return
      const dx = e.clientX - lastX
      lastX = e.clientX
      localYaw += dx * 0.008
      inputQueue.push({ at: performance.now() + rttRef.current / 2, yaw: localYaw })
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointerleave', onUp)
    canvas.addEventListener('pointermove', onMove)

    // Draws the "photoreal" scene the server would be rendering.
    const renderScene = (yaw, quality) => {
      const off = document.createElement('canvas')
      off.width = Math.max(80, Math.round(w * quality))
      off.height = Math.max(50, Math.round(h * quality))
      const c = off.getContext('2d')
      const ow = off.width
      const oh = off.height

      const sky = c.createLinearGradient(0, 0, 0, oh)
      sky.addColorStop(0, '#16233f')
      sky.addColorStop(1, '#2a3355')
      c.fillStyle = sky
      c.fillRect(0, 0, ow, oh)

      // A ring of pillars, so rotation is legible.
      const cx = ow / 2
      const horizon = oh * 0.62
      c.fillStyle = '#0d1220'
      c.fillRect(0, horizon, ow, oh - horizon)

      const pillars = []
      for (let i = 0; i < 14; i++) {
        const a = yaw + (i / 14) * Math.PI * 2
        const z = Math.cos(a) * 3 + 4.2
        if (z < 0.6) continue
        pillars.push({ x: cx + (Math.sin(a) * 3 * (ow * 0.16)) / z, z, i })
      }
      pillars.sort((a, b) => b.z - a.z)
      for (const p of pillars) {
        const scale = (ow * 0.11) / p.z
        const hgt = scale * 3.1
        const shade = Math.max(0.18, 1 - p.z / 8)
        c.fillStyle = `rgb(${(232 * shade) | 0} ${(160 * shade) | 0} ${(110 * shade) | 0})`
        c.fillRect(p.x - scale / 2, horizon - hgt, scale, hgt)
        c.fillStyle = `rgba(0,0,0,${0.35 * shade})`
        c.fillRect(p.x - scale / 2, horizon - hgt, scale * 0.3, hgt)
      }
      return off
    }

    let raf = 0
    let stopped = false

    const tick = (now) => {
      if (stopped) return

      // Server side: consume any input that has finished its trip.
      while (inputQueue.length && inputQueue[0].at <= now) {
        serverYaw = inputQueue.shift().yaw
      }

      // Server renders a frame; quality falls with bitrate.
      const quality = Math.max(0.08, Math.min(1, bitrateRef.current / 25))
      if (frameQueue.length > 6) {
        frameQueue.shift()
        dropped++
      }
      frameQueue.push({ at: now + rttRef.current / 2, bitmap: renderScene(serverYaw, quality), sentAt: now })

      // Client side: display the newest frame that has arrived.
      let shown = null
      while (frameQueue.length && frameQueue[0].at <= now) shown = frameQueue.shift()

      if (shown) {
        ctx.imageSmoothingEnabled = true
        ctx.drawImage(shown.bitmap, 0, 0, w, h)
        frames++
        if (now - lastFps > 400) {
          setStats({
            latency: Math.round(now - shown.sentAt + rttRef.current / 2),
            dropped,
            fps: Math.round((frames * 1000) / (now - lastFps)),
          })
          frames = 0
          lastFps = now
        }
      }

      // Ghost outline: where the user has actually pointed, unrendered.
      ctx.strokeStyle = 'rgba(47,212,160,0.75)'
      ctx.lineWidth = 2
      const ghostX = w / 2 + Math.sin(localYaw) * 26
      const serverX = w / 2 + Math.sin(serverYaw) * 26
      ctx.beginPath()
      ctx.moveTo(w / 2, h - 16)
      ctx.lineTo(ghostX, h - 34)
      ctx.stroke()
      ctx.strokeStyle = 'rgba(229,72,77,0.75)'
      ctx.beginPath()
      ctx.moveTo(w / 2, h - 16)
      ctx.lineTo(serverX, h - 34)
      ctx.stroke()

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointerleave', onUp)
      canvas.removeEventListener('pointermove', onMove)
    }
  }, [])

  const gpuCostPerHour = 3.06 // roughly one A10G-class instance, on-demand
  const sessions = 50

  return (
    <div className="demo">
      <canvas ref={canvasRef} className="demo__surface demo__surface--tall" />
      <div className="xr-controls">
        <div className="xr-controls__row">
          <label className="slider">
            <span>RTT</span>
            <input type="range" min="8" max="260" step="2" value={rtt} onChange={(e) => setRtt(+e.target.value)} />
          </label>
          <span className="xr-progress">{rtt} ms round trip</span>
        </div>
        <div className="xr-controls__row">
          <label className="slider">
            <span>Bitrate</span>
            <input
              type="range"
              min="1"
              max="25"
              step="1"
              value={bitrate}
              onChange={(e) => setBitrate(+e.target.value)}
            />
          </label>
          <span className="xr-progress">{bitrate} Mb/s</span>
        </div>
        <dl className="xr-readout">
          <div>
            <dt>Glass-to-glass</dt>
            <dd>{stats.latency} ms</dd>
          </div>
          <div>
            <dt>Frames dropped</dt>
            <dd>{stats.dropped}</dd>
          </div>
          <div>
            <dt>GPU cost, {sessions} sessions</dt>
            <dd>${(gpuCostPerHour * sessions).toFixed(0)}/hr</dd>
          </div>
        </dl>
      </div>
      <p className="demo__note">
        <span className="tag tag--sim">Simulated</span> No WebRTC and no Unreal — a fake server renders into an
        offscreen canvas and both directions are delayed by half the RTT. <strong>Drag the scene.</strong> The green
        marker is where you pointed; the red one is where the server thinks you are. Push RTT to 260 ms and the gap
        becomes the reason twitch input never works over pixel streaming. Drop the bitrate and resolution collapses
        first — exactly the WebRTC degradation ladder. Fidelity is free here; latency and{' '}
        <strong>${(gpuCostPerHour * sessions).toFixed(0)}/hr for {sessions} concurrent users</strong> are the bill.
      </p>
    </div>
  )
}
