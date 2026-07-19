import { useEffect, useRef, useState } from 'react'

// A compute shader writes a Mandelbrot escape-time image into a storage texture,
// then a render pass samples it. Compute is the capability WebGL never had.
const COMPUTE_WGSL = /* wgsl */ `
struct Params { zoom: f32, cx: f32, cy: f32, dim: f32 };
@group(0) @binding(0) var out_tex: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(1) var<uniform> params: Params;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let size = vec2<u32>(u32(params.dim), u32(params.dim));
  if (gid.x >= size.x || gid.y >= size.y) { return; }

  let uv = (vec2<f32>(f32(gid.x), f32(gid.y)) / params.dim - 0.5) * 2.0;
  let c = vec2<f32>(uv.x * params.zoom + params.cx, uv.y * params.zoom + params.cy);

  var z = vec2<f32>(0.0, 0.0);
  var i = 0u;
  loop {
    if (i >= 220u || dot(z, z) > 4.0) { break; }
    z = vec2<f32>(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    i = i + 1u;
  }

  let t = f32(i) / 220.0;
  let colour = vec3<f32>(
    0.5 + 0.5 * cos(6.2831 * (t + 0.00)),
    0.5 + 0.5 * cos(6.2831 * (t + 0.33)),
    0.5 + 0.5 * cos(6.2831 * (t + 0.66))
  ) * select(1.0, 0.0, i >= 220u);
  textureStore(out_tex, vec2<i32>(gid.xy), vec4<f32>(colour, 1.0));
}
`

const RENDER_WGSL = /* wgsl */ `
@group(0) @binding(0) var samp: sampler;
@group(0) @binding(1) var tex: texture_2d<f32>;

struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };

@vertex
fn vs(@builtin(vertex_index) vi: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0),
    vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(1.0, 1.0)
  );
  let p = quad[vi];
  var out: VsOut;
  out.pos = vec4<f32>(p, 0.0, 1.0);
  out.uv = vec2<f32>(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  return out;
}

@fragment
fn fs(in: VsOut) -> @location(0) vec4<f32> {
  return textureSample(tex, samp, in.uv);
}
`

const DIM = 512

export default function WebGpuDemo() {
  const canvasRef = useRef(null)
  const [state, setState] = useState({ status: 'init', message: 'Requesting adapter…' })

  useEffect(() => {
    let disposed = false
    let raf = 0
    let device = null

    async function run() {
      if (!('gpu' in navigator)) {
        setState({ status: 'unsupported', message: 'This browser does not expose navigator.gpu.' })
        return
      }
      const adapter = await navigator.gpu.requestAdapter()
      if (!adapter) {
        setState({ status: 'unsupported', message: 'WebGPU is present but no GPU adapter is available.' })
        return
      }
      device = await adapter.requestDevice()
      if (disposed) return

      const canvas = canvasRef.current
      canvas.width = DIM
      canvas.height = DIM
      const context = canvas.getContext('webgpu')
      const format = navigator.gpu.getPreferredCanvasFormat()
      context.configure({ device, format, alphaMode: 'opaque' })

      const storage = device.createTexture({
        size: [DIM, DIM],
        format: 'rgba8unorm',
        usage:
          GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
      })
      const uniform = device.createBuffer({
        size: 16,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      })

      const computePipeline = device.createComputePipeline({
        layout: 'auto',
        compute: { module: device.createShaderModule({ code: COMPUTE_WGSL }), entryPoint: 'main' },
      })
      const renderModule = device.createShaderModule({ code: RENDER_WGSL })
      const renderPipeline = device.createRenderPipeline({
        layout: 'auto',
        vertex: { module: renderModule, entryPoint: 'vs' },
        fragment: { module: renderModule, entryPoint: 'fs', targets: [{ format }] },
        primitive: { topology: 'triangle-list' },
      })

      const computeBind = device.createBindGroup({
        layout: computePipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: storage.createView() },
          { binding: 1, resource: { buffer: uniform } },
        ],
      })
      const renderBind = device.createBindGroup({
        layout: renderPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }) },
          { binding: 1, resource: storage.createView() },
        ],
      })

      setState({ status: 'running', message: `${adapter.info?.vendor || 'GPU'} · compute pipeline live` })

      const start = performance.now()
      const groups = Math.ceil(DIM / 8)

      const frame = () => {
        if (disposed) return
        const t = (performance.now() - start) / 1000
        const zoom = 1.6 * Math.exp(-0.35 * (1 + Math.sin(t * 0.35)))
        device.queue.writeBuffer(uniform, 0, new Float32Array([zoom, -0.743644, 0.131826, DIM]))

        const encoder = device.createCommandEncoder()
        const cpass = encoder.beginComputePass()
        cpass.setPipeline(computePipeline)
        cpass.setBindGroup(0, computeBind)
        cpass.dispatchWorkgroups(groups, groups)
        cpass.end()

        const rpass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: context.getCurrentTexture().createView(),
              clearValue: { r: 0, g: 0, b: 0, a: 1 },
              loadOp: 'clear',
              storeOp: 'store',
            },
          ],
        })
        rpass.setPipeline(renderPipeline)
        rpass.setBindGroup(0, renderBind)
        rpass.draw(6)
        rpass.end()

        device.queue.submit([encoder.finish()])
        raf = requestAnimationFrame(frame)
      }
      raf = requestAnimationFrame(frame)
    }

    run().catch((err) => !disposed && setState({ status: 'error', message: err.message }))

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      device?.destroy?.()
    }
  }, [])

  return (
    <div className="demo">
      {state.status === 'running' || state.status === 'init' ? (
        <canvas ref={canvasRef} className="demo__surface demo__surface--square" />
      ) : (
        <div className="demo__fallback">
          <strong>WebGPU unavailable</strong>
          <span>{state.message}</span>
          <span className="demo__fallback-hint">
            Chrome or Edge 113+ on desktop, or Safari 26+, will run this compute pipeline.
          </span>
        </div>
      )}
      <p className="demo__note">
        {state.status === 'running' ? state.message : state.message} — {DIM}×{DIM} escape-time iterations dispatched
        across {Math.ceil(DIM / 8) ** 2} workgroups every frame, then blitted. The same dispatch shape carries an AI
        kernel or a volume ray-march.
      </p>
    </div>
  )
}
