# Modern Web Graphics — Technology Explorer

A React + Vite app that turns the comparison table in
[Modern_Alternatives_to_WebGL_Guide.md](Modern_Alternatives_to_WebGL_Guide.md) into an
interactive explorer: each of the ten technologies gets a card, a detail drawer describing
concrete applications and trade-offs, and — where it can be demonstrated in-page — a live demo.

## Run

```bash
npm install
npm run dev      # http://localhost:5199
npm run build
```

## What it does

- **Live capability probing** — on load the app queries `navigator.gpu`, `navigator.xr`,
  WebGL 2, WebAssembly (+ `SharedArrayBuffer` for threads), Canvas 2D, SVG and `RTCPeerConnection`,
  and labels each card with whether it actually runs on the current browser.
- **Filter and sort** — by category (APIs / engines / streaming / compute / primitives), by
  rating, performance or browser support, and a "runs on this browser" toggle driven by the probes.
The catalogue carries the guide's ten technologies plus **WebGL 2** — the baseline everything else
is measured against, and the fallback path underneath Three.js and Babylon.js. Its detail drawer
also renders the guide's WebGL-vs-WebGPU feature table.

- **A demo for every one of the 11 technologies**, none requiring a dependency beyond React. Each
  is tagged in the UI as **Real** (genuinely running the API) or **Simulated / Modelled** (standing
  in for something that can't run in a plain browser tab), so the distinction is never implied away:

  *Real:*
  - **WebAssembly + WebGPU** — a 140-byte WASM module **hand-assembled byte by byte at runtime**
    (no toolchain, no fetch) exporting a Collatz kernel, benchmarked against identical JavaScript.
    Measured 12.2× faster at n=200k on this machine. The `x` local is `i64` deliberately: an `i32`
    silently wraps where the JS reference (doubles) does not, and the demo's own correctness check
    catches it if that ever regresses.
  - **WebGPU** — a WGSL compute shader writes a Mandelbrot escape-time image into a storage
    texture each frame (4,096 workgroups at 512×512); a render pass blits it. Falls back to an
    explanatory panel when WebGPU is unavailable.
  - **WebGL 2** — up to 200,000 additively-blended points in a *single* draw call, positioned
    entirely by the vertex shader, so the count slider costs the CPU nothing. Deliberately paired
    against the Canvas 2D demo below (which stalls at a few thousand) and the WebGPU one above
    (which can do what this cannot: feed results back without a GPU→JS round trip).
  - **Canvas 2D** — 900 CPU-drawn particles with a live fps readout, to make the CPU ceiling visible.
  - **SVG** — a focusable, keyboard-navigable stack diagram, showing what retained-mode DOM
    graphics buys you.

  *Simulated — each built to make one specific trade-off felt, not just described:*
  - **Three.js** — a software-rendered scene graph. Hiding a `Group` hides its whole subtree;
    transforms compose down the tree so the arm tips inherit three rotations at once. Painter's
    algorithm on the CPU, which is precisely the job a GPU depth buffer does for free.
  - **Babylon.js** — a digital twin: six plant assets on an SVG schematic fed by dummy telemetry at
    20–1,200 msg/s, with threshold alarms and an event log. The consumer drains the queue **once per
    frame** and keeps only the newest value per asset, so *received* climbs far faster than
    *applied* — rendering every message is the mistake that kills real twins.
  - **PlayCanvas** — a playable pointer-steered mini-game on an entity/component update loop, with a
    live entity count. Its point is cold-start: interactive immediately.
  - **Unity Web** — the other side of that trade, as an arithmetic model of the load pipeline
    (download → Brotli → WASM instantiate → heap warm-up → first frame), with build-size and
    connection presets. A 28 MB build on cable is 10.2s to first frame; the PlayCanvas equivalent
    is ~0.7s. Slow 3G shows why mobile Unity Web is a hard sell.
  - **Unreal Pixel Streaming** — a fake server renders into an offscreen canvas and **both
    directions are delayed by half the RTT**. Drag the scene: a green marker shows where you
    pointed, red where the server thinks you are. At 260 ms the gap explains why twitch input never
    works over streaming. Bitrate collapses resolution first, and the readout carries the GPU bill.
  - **WebXR** — three *simulated* applications behind tabs, all driven by dummy scene and presence
    data so they run on an ordinary desktop browser with no headset:
    - *AR product preview* — procedural "camera feed", a detected floor plane, a hit-test reticle
      that follows the pointer, and a product anchored where you click (stands in for
      `XRSession.requestHitTestSource()`).
    - *Immersive training* — stereo split view with a per-eye camera offset and a simulated 6DoF
      controller ray, plus a four-step procedure checklist. Renders the scene twice per frame, which
      is the point: it's why XR content budgets at 72–90 fps per eye.
    - *Collaborative design review* — orbitable CAD assembly with three scripted peer cursors,
      annotation pins, and a follow-a-reviewer camera handoff (stands in for pose updates over an
      `RTCDataChannel`).

    All three share [mini3d.js](src/components/demos/webxr/mini3d.js), a ~100-line software renderer
    (painter's algorithm, flat shading, back-face culling) written to avoid adding Three.js for
    what are illustrative scenes. Each demo is labelled as simulated in the UI.
- **Recommended stacks** — the guide's domain stacks (telemedicine, digital twin, GIS, immersive
  training) as layer lists that link back into the relevant technology detail.

## Learning path

The second top-level view (**Learning path** in the nav) is the menu for the planned enterprise
book: 25 chapters across 7 parts, budgeted at 150 pages and 129 Mermaid diagrams.

- **Part menu** with per-part completion counts, plus level filter and full-text search across
  chapter titles, summaries and topic bullets.
- **Reading tracks** — curated orders for AI Telemedicine (12 ch / 80 pp), Digital Twin, Geospatial
  and Games & Realtime, so a reader targeting one domain gets a sequence rather than a tag filter.
- **Expandable chapters** showing the summary, 3–6 topic bullets, diagram/page budget, and a
  cross-link into the matching technology card where one exists.
- **Progress tracking** persisted to `localStorage` (`mwg:curriculum-progress`), degrading to
  in-memory if storage is unavailable.

Chapter content lives in [curriculum.js](src/data/curriculum.js). **The prose is not written** —
this is the table of contents, outlines and reading tracker only.

## Layout

```
src/
├── App.jsx                    view switching, filter/sort state, layout
├── data/
│   ├── technologies.js        the catalogue — all copy and scores live here
│   └── curriculum.js          book parts, chapters, reading tracks
├── hooks/
│   ├── useCapabilities.js     feature detection
│   └── useProgress.js         localStorage reading progress
└── components/
    ├── CurriculumView.jsx     the learning-path menu
    ├── CapabilityBar, Controls, TechCard, TechDetail, StackPanel, Stars, Meter
    └── demos/                 one per technology — WebGpuDemo, WebGlDemo, WasmDemo, ThreeDemo,
                               BabylonDemo, PlayCanvasDemo, UnityDemo, PixelStreamingDemo,
                               CanvasDemo, SvgDemo, WebXrDemo (+ webxr/ sub-demos)
        └── webxr/             mini3d.js + ArPreviewDemo, TrainingDemo, ReviewDemo
```

To add or edit a technology, change `src/data/technologies.js` only — the UI is driven from it.

## Note on verification

Built and loaded successfully; the WebGPU compute pipeline initialises on an Intel adapter in the
in-app browser. The Canvas fps readout shows 0 when the preview pane is backgrounded — browsers
do not fire `requestAnimationFrame` in hidden tabs. Open the page in a visible window to see it run.
