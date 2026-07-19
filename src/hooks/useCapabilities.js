import { useEffect, useState } from 'react'

const PENDING = { status: 'pending', detail: 'Detecting…' }

async function detectWebGPU() {
  if (!('gpu' in navigator)) {
    return { status: 'no', detail: 'navigator.gpu not exposed' }
  }
  try {
    const adapter = await navigator.gpu.requestAdapter()
    if (!adapter) return { status: 'partial', detail: 'API present, no adapter available' }
    const info = adapter.info ?? {}
    const name = [info.vendor, info.architecture].filter(Boolean).join(' ')
    return { status: 'yes', detail: name || 'Adapter acquired' }
  } catch (err) {
    return { status: 'partial', detail: `Adapter request failed: ${err.message}` }
  }
}

function detectWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return { status: 'partial', detail: 'WebGL 2 unavailable' }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'WebGL 2 context'
    return { status: 'yes', detail: String(renderer).slice(0, 48) }
  } catch {
    return { status: 'no', detail: 'Context creation threw' }
  }
}

function detectWasm() {
  if (typeof WebAssembly !== 'object') return { status: 'no', detail: 'WebAssembly missing' }
  const threads = typeof SharedArrayBuffer === 'function'
  return {
    status: 'yes',
    detail: threads ? 'WASM + threads (SharedArrayBuffer)' : 'WASM, single-threaded',
  }
}

async function detectWebXR() {
  if (!('xr' in navigator)) return { status: 'no', detail: 'navigator.xr not exposed' }
  try {
    const vr = await navigator.xr.isSessionSupported('immersive-vr')
    const ar = await navigator.xr.isSessionSupported('immersive-ar')
    if (!vr && !ar) return { status: 'partial', detail: 'API present, no immersive device' }
    return { status: 'yes', detail: [vr && 'immersive-vr', ar && 'immersive-ar'].filter(Boolean).join(' · ') }
  } catch (err) {
    return { status: 'partial', detail: err.message }
  }
}

function detectCanvas2D() {
  const ok = !!document.createElement('canvas').getContext('2d')
  const offscreen = typeof OffscreenCanvas === 'function'
  return {
    status: ok ? 'yes' : 'no',
    detail: ok ? (offscreen ? 'Canvas 2D + OffscreenCanvas' : 'Canvas 2D') : 'Unavailable',
  }
}

function detectSVG() {
  const ok = typeof SVGElement === 'function'
  return { status: ok ? 'yes' : 'no', detail: ok ? 'Inline SVG supported' : 'Unavailable' }
}

function detectWebRTC() {
  const ok = typeof RTCPeerConnection === 'function'
  return { status: ok ? 'yes' : 'no', detail: ok ? 'RTCPeerConnection available' : 'Unavailable' }
}

/**
 * Probes the browser for every capability the catalogue depends on.
 * Async probes (WebGPU, WebXR) start as `pending` and settle in place.
 */
export function useCapabilities() {
  const [caps, setCaps] = useState(() => ({
    webgpu: PENDING,
    webgl: detectWebGL(),
    wasm: detectWasm(),
    webxr: PENDING,
    canvas2d: detectCanvas2D(),
    svg: detectSVG(),
    webrtc: detectWebRTC(),
  }))

  useEffect(() => {
    let alive = true
    const settle = (key) => (result) => alive && setCaps((prev) => ({ ...prev, [key]: result }))
    detectWebGPU().then(settle('webgpu'))
    detectWebXR().then(settle('webxr'))
    return () => {
      alive = false
    }
  }, [])

  return caps
}

export const CAPABILITY_LABELS = {
  webgpu: 'WebGPU',
  webgl: 'WebGL 2',
  wasm: 'WebAssembly',
  webxr: 'WebXR',
  canvas2d: 'Canvas 2D',
  svg: 'SVG',
  webrtc: 'WebRTC',
}
