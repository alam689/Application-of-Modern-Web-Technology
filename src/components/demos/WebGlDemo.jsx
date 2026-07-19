import { useEffect, useRef, useState } from 'react'

const MAX_POINTS = 200_000

// All motion happens in the vertex shader: the CPU uploads a seed buffer once
// and thereafter sends one uniform per frame. This is the contrast with the
// Canvas 2D demo, where every particle costs a JS iteration.
const VERT = `#version 300 es
in vec2 a_seed;
uniform float u_time;
uniform float u_aspect;
out vec3 v_color;

vec3 palette(float t) {
  return 0.55 + 0.45 * cos(6.2831 * (t + vec3(0.0, 0.33, 0.66)));
}

void main() {
  float angle = a_seed.x * 6.2831;
  float r = a_seed.y;
  float spin = u_time * (0.12 + 0.5 * r);
  float radius = 0.18 + 0.72 * sqrt(r);

  vec2 p = vec2(cos(angle + spin), sin(angle + spin) * 0.82) * radius;
  p.y += 0.09 * sin(u_time * 0.9 + angle * 3.0);
  p.x += 0.06 * cos(u_time * 0.7 + r * 9.0);

  gl_Position = vec4(p.x / u_aspect, p.y, 0.0, 1.0);
  gl_PointSize = 1.0 + 2.2 * (1.0 - r);
  v_color = palette(r * 0.6 + 0.08);
}`

const FRAG = `#version 300 es
precision mediump float;
in vec3 v_color;
out vec4 outColor;

void main() {
  vec2 d = gl_PointCoord - 0.5;
  float falloff = 1.0 - smoothstep(0.15, 0.5, length(d));
  if (falloff <= 0.0) discard;
  // Damped so the dense core accumulates into a glow rather than clipping to white.
  float a = falloff * 0.42;
  outColor = vec4(v_color * a, a);
}`

function compile(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || 'shader compile failed')
  }
  return shader
}

export default function WebGlDemo() {
  const canvasRef = useRef(null)
  const [count, setCount] = useState(120_000)
  const [fps, setFps] = useState(0)
  const [error, setError] = useState(null)
  const [renderer, setRenderer] = useState('')
  const countRef = useRef(count)
  countRef.current = count

  useEffect(() => {
    const canvas = canvasRef.current
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = canvas.clientWidth * dpr
    canvas.height = canvas.clientHeight * dpr

    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
    if (!gl) {
      setError('This browser does not provide a WebGL 2 context.')
      return
    }

    let program, buffer, vao
    try {
      program = gl.createProgram()
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT))
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'link failed')
      }
    } catch (err) {
      setError(err.message)
      return
    }

    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    setRenderer(dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)).slice(0, 40) : 'WebGL 2')

    // One upload, reused for every frame and every particle count.
    const seeds = new Float32Array(MAX_POINTS * 2)
    for (let i = 0; i < MAX_POINTS; i++) {
      seeds[i * 2] = Math.random()
      seeds[i * 2 + 1] = Math.random()
    }

    vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(program, 'a_seed')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    gl.useProgram(program)
    const uTime = gl.getUniformLocation(program, 'u_time')
    const uAspect = gl.getUniformLocation(program, 'u_aspect')
    gl.uniform1f(uAspect, canvas.width / canvas.height)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE) // additive

    const start = performance.now()
    let raf = 0
    let stopped = false
    let frames = 0
    let last = start

    const draw = (now) => {
      gl.clearColor(0.04, 0.05, 0.086, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(uTime, (now - start) / 1000)
      gl.drawArrays(gl.POINTS, 0, countRef.current)

      frames += 1
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)))
        frames = 0
        last = now
      }
    }

    const frame = (now) => {
      if (stopped) return
      draw(now)
      raf = requestAnimationFrame(frame)
    }
    draw(start) // paint once, so a backgrounded tab is not blank
    raf = requestAnimationFrame(frame)

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program)
    }
  }, [])

  if (error) {
    return (
      <div className="demo">
        <div className="demo__fallback">
          <strong>WebGL 2 unavailable</strong>
          <span>{error}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="demo">
      <canvas ref={canvasRef} className="demo__surface" />
      <div className="xr-controls">
        <div className="xr-controls__row">
          <label className="slider">
            <span>Particles</span>
            <input
              type="range"
              min="10000"
              max={MAX_POINTS}
              step="10000"
              value={count}
              onChange={(e) => setCount(+e.target.value)}
            />
          </label>
          <span className="xr-progress">{count.toLocaleString()} points · 1 draw call</span>
        </div>
        <dl className="xr-readout">
          <div>
            <dt>Renderer</dt>
            <dd>{renderer}</dd>
          </div>
          <div>
            <dt>Frame rate</dt>
            <dd>{fps} fps</dd>
          </div>
          <div>
            <dt>CPU work per frame</dt>
            <dd>2 uniforms</dd>
          </div>
        </dl>
      </div>
      <p className="demo__note">
        Every particle is positioned by the vertex shader, so raising the count costs the CPU nothing — compare the
        Canvas 2D demo, which stalls at a few thousand. This is what WebGL does well.{' '}
        <strong>What it cannot do is compute</strong>: to make these particles collide or sort, the data has to come
        back to JavaScript. That round trip is the gap WebGPU closes.
      </p>
    </div>
  )
}
