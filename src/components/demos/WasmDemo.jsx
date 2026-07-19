import { useEffect, useRef, useState } from 'react'

// A real WebAssembly module, hand-assembled at runtime — no toolchain, no fetch.
// It exports collatz(n): the summed stopping time of the Collatz sequence for
// 1..n. Chosen because it is pure i32 arithmetic in a tight loop, which is
// exactly the shape of code people port to WASM.
//
//   fn collatz(n) { let sum = 0;
//     for k in 1..=n { let (mut x, mut s) = (k, 0);
//       while x != 1 { x = if x % 2 == 0 { x / 2 } else { 3 * x + 1 }; s += 1 }
//       sum += s }
//     sum }

const uleb = (n) => {
  const out = []
  do {
    let byte = n & 0x7f
    n >>>= 7
    if (n) byte |= 0x80
    out.push(byte)
  } while (n)
  return out
}
const section = (id, payload) => [id, ...uleb(payload.length), ...payload]
const vec = (items) => [...uleb(items.length), ...items.flat()]

// Locals: 1 = k (i32), 2 = steps (i32), 3 = sum (i32), 4 = x (i64).
// x must be i64: Collatz trajectories for k < 500,000 peak well above 2^31, and
// an i32 would silently wrap where the JavaScript reference (doubles) does not.
const BODY = [
  0x41, 0x00, 0x21, 0x03, /* sum = 0 */ 0x41, 0x01, 0x21, 0x01 /* k = 1 */,
  0x02, 0x40, //                          block $exit
  0x03, 0x40, //                            loop $next_k
  0x20, 0x01, 0x20, 0x00, 0x4a, 0x0d, 0x01, //  if k > n: br $exit
  0x20, 0x01, 0xad, 0x21, 0x04, //              x = i64(k)
  0x41, 0x00, 0x21, 0x02, //                    steps = 0
  0x02, 0x40, //                                block $done
  0x03, 0x40, //                                  loop $step
  0x20, 0x04, 0x42, 0x01, 0x51, 0x0d, 0x01, //      if x == 1: br $done
  0x20, 0x04, 0x42, 0x01, 0x83, 0x50, //            (x & 1) == 0 ?
  0x04, 0x40, //                                    if
  0x20, 0x04, 0x42, 0x02, 0x80, 0x21, 0x04, //        x /= 2
  0x05, //                                          else
  0x20, 0x04, 0x42, 0x03, 0x7e, 0x42, 0x01, 0x7c, 0x21, 0x04, // x = 3x + 1
  0x0b, //                                          end
  0x20, 0x02, 0x41, 0x01, 0x6a, 0x21, 0x02, //      steps += 1
  0x0c, 0x00, //                                    br $step
  0x0b, //                                        end loop
  0x0b, //                                      end block
  0x20, 0x03, 0x20, 0x02, 0x6a, 0x21, 0x03, //  sum += steps
  0x20, 0x01, 0x41, 0x01, 0x6a, 0x21, 0x01, //  k += 1
  0x0c, 0x00, //                                br $next_k
  0x0b, //                                    end loop
  0x0b, //                                  end block
  0x20, 0x03, 0x0b, //                      return sum
]

function buildModule() {
  const entry = [0x02, 0x03, 0x7f, 0x01, 0x7e, ...BODY] // 3 i32 locals + 1 i64
  return new Uint8Array([
    0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, // magic + version
    ...section(1, vec([[0x60, 0x01, 0x7f, 0x01, 0x7f]])), // type: (i32) -> i32
    ...section(3, vec([[0x00]])), // one function, type 0
    ...section(7, vec([[0x07, 99, 111, 108, 108, 97, 116, 122, 0x00, 0x00]])), // export "collatz"
    ...section(10, vec([[...uleb(entry.length), ...entry]])),
  ])
}

// The identical algorithm in JavaScript, for an honest comparison.
function collatzJs(n) {
  let sum = 0
  for (let k = 1; k <= n; k++) {
    let x = k
    let steps = 0
    while (x !== 1) {
      // `x % 2`, not `x & 1` — bitwise ops coerce to i32 and would corrupt the
      // large intermediates this sequence produces.
      x = x % 2 === 0 ? x / 2 : 3 * x + 1
      steps++
    }
    sum += steps
  }
  return sum
}

const SIZES = [
  { label: '50k', n: 50_000 },
  { label: '200k', n: 200_000 },
  { label: '500k', n: 500_000 },
]

function time(fn, n) {
  const t0 = performance.now()
  const result = fn(n)
  return { ms: performance.now() - t0, result }
}

export default function WasmDemo() {
  const [mod, setMod] = useState({ status: 'init' })
  const [size, setSize] = useState(SIZES[1])
  const [runs, setRuns] = useState([])
  const [busy, setBusy] = useState(false)
  const wasmFn = useRef(null)

  useEffect(() => {
    try {
      const bytes = buildModule()
      const instance = new WebAssembly.Instance(new WebAssembly.Module(bytes))
      wasmFn.current = instance.exports.collatz
      setMod({ status: 'ready', bytes: bytes.length })
    } catch (err) {
      setMod({ status: 'error', message: err.message })
    }
  }, [])

  const run = () => {
    if (!wasmFn.current) return
    setBusy(true)
    // Yield first so the button paint lands before we block the thread.
    setTimeout(() => {
      wasmFn.current(1000) // warm both JITs
      collatzJs(1000)
      const w = time(wasmFn.current, size.n)
      const j = time(collatzJs, size.n)
      setRuns((prev) => [
        { n: size.n, label: size.label, wasm: w.ms, js: j.ms, agree: w.result === j.result, checksum: w.result },
        ...prev.slice(0, 4),
      ])
      setBusy(false)
    }, 30)
  }

  if (mod.status === 'error') {
    return (
      <div className="demo">
        <div className="demo__fallback">
          <strong>WebAssembly unavailable</strong>
          <span>{mod.message}</span>
        </div>
      </div>
    )
  }

  const latest = runs[0]
  const ratio = latest ? latest.js / latest.wasm : null

  return (
    <div className="demo">
      <div className="wasm">
        <div className="wasm__head">
          <span className="tag tag--live">Real module</span>
          <span className="wasm__bytes">
            {mod.bytes ?? '…'} bytes assembled in-page · no toolchain, no network
          </span>
        </div>

        <div className="xr-controls__row">
          <div className="wasm__sizes">
            {SIZES.map((s) => (
              <button
                key={s.label}
                className={`pill${size.label === s.label ? ' is-on' : ''}`}
                onClick={() => setSize(s)}
                disabled={busy}
              >
                n = {s.label}
              </button>
            ))}
          </div>
          <button className="wasm__run" onClick={run} disabled={busy || mod.status !== 'ready'}>
            {busy ? 'Running…' : 'Benchmark'}
          </button>
        </div>

        {latest && (
          <>
            <div className="wasm__bars">
              <div className="wasm__bar">
                <span className="wasm__bar-label">WASM</span>
                <div className="wasm__track">
                  <span
                    className="wasm__fill wasm__fill--wasm"
                    style={{ width: `${(latest.wasm / Math.max(latest.wasm, latest.js)) * 100}%` }}
                  />
                </div>
                <span className="wasm__ms">{latest.wasm.toFixed(1)} ms</span>
              </div>
              <div className="wasm__bar">
                <span className="wasm__bar-label">JS</span>
                <div className="wasm__track">
                  <span
                    className="wasm__fill wasm__fill--js"
                    style={{ width: `${(latest.js / Math.max(latest.wasm, latest.js)) * 100}%` }}
                  />
                </div>
                <span className="wasm__ms">{latest.js.toFixed(1)} ms</span>
              </div>
            </div>

            <dl className="xr-readout">
              <div>
                <dt>Speed-up</dt>
                <dd>{ratio >= 1 ? `${ratio.toFixed(2)}× WASM` : `${(1 / ratio).toFixed(2)}× JS`}</dd>
              </div>
              <div>
                <dt>Results agree</dt>
                <dd>{latest.agree ? `yes · ${latest.checksum.toLocaleString()}` : 'NO — bug'}</dd>
              </div>
              <div>
                <dt>Runs kept</dt>
                <dd>{runs.length}</dd>
              </div>
            </dl>
          </>
        )}
      </div>

      <p className="demo__note">
        {latest ? (
          ratio >= 1.15 ? (
            <>
              WASM is <strong>{ratio.toFixed(2)}× faster</strong> here — the gain integer-heavy kernels usually show.
            </>
          ) : (
            <>
              WASM and JS came out within <strong>noise</strong> on this run — the honest outcome when the JIT happens
              to compile the loop just as well. <strong>Measure before you port.</strong>
            </>
          )
        ) : (
          <>Press Benchmark to race the WASM module against identical JavaScript.</>
        )}{' '}
        WASM earns its place on bigger things — SIMD, threads, and reusing a validated C++ core you are not going to
        rewrite. The GPU half of this pairing is in the WebGPU demo.
      </p>
    </div>
  )
}
