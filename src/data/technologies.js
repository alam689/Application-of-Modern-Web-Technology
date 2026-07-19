// Single source of truth for the explorer. Mirrors the comparison table in
// Modern_Alternatives_to_WebGL_Guide.md, extended with application detail.

export const TECHNOLOGIES = [
  {
    id: 'webgpu',
    name: 'WebGPU',
    tagline: 'Next-generation GPU API for the web',
    rating: 5,
    recommended: true,
    performance: 'Excellent',
    performanceScore: 92,
    browserSupport: 'Modern browsers',
    supportScore: 75,
    bestFor: ['AI', 'Medical Imaging', 'CAD', 'Games'],
    category: 'api',
    capability: 'webgpu',
    accent: '#7c5cff',
    summary:
      'Direct access to modern GPU pipelines, including compute shaders that WebGL never exposed. The default choice for anything new.',
    applications: [
      {
        title: 'On-device AI inference',
        detail:
          'Run ONNX / transformer models in the browser via compute shaders — no server round trip, no patient data leaving the device.',
      },
      {
        title: 'Volumetric medical imaging',
        detail:
          'Ray-march CT and MRI volumes at interactive frame rates; transfer-function edits update in a single compute pass.',
      },
      {
        title: 'CAD & engineering viewers',
        detail:
          'Millions of triangles with GPU-side culling and instancing, and far lower CPU overhead than WebGL draw calls.',
      },
    ],
    tradeoffs: ['Firefox support still maturing', 'Verbose API — pair it with an engine unless you need full control'],
    stack: ['React + TypeScript', 'WGSL shaders', 'ONNX Runtime Web', 'WebAssembly'],
  },
  {
    id: 'webgl',
    name: 'WebGL 2',
    tagline: 'The incumbent — universal reach, no compute',
    rating: 3,
    legacy: true,
    performance: 'Good',
    performanceScore: 62,
    browserSupport: 'Universal',
    supportScore: 100,
    bestFor: ['Legacy Support', 'Maximum Reach'],
    category: 'api',
    capability: 'webgl',
    accent: '#f2a33c',
    summary:
      'Fifteen years of tooling and effectively total device coverage. Still the correct answer when reach matters more than throughput — and the fallback path underneath every engine here.',
    applications: [
      {
        title: 'Guaranteed-reach 3D',
        detail:
          'Ships to every browser and device in the field today, including the older mobile hardware WebGPU has not reached.',
      },
      {
        title: 'The fallback tier',
        detail:
          'Three.js and Babylon.js both keep a WebGL renderer behind their WebGPU one — you get this path whether or not you ask for it.',
      },
      {
        title: 'Mature production pipelines',
        detail:
          'Existing GLSL shaders, debugging tools and Stack Overflow answers outnumber the WGSL equivalents by an order of magnitude.',
      },
    ],
    tradeoffs: [
      'No compute shaders — the gap that motivated WebGPU',
      'High CPU cost per draw call; the bottleneck is usually the API, not the GPU',
      'Global state-machine API that is easy to corrupt and hard to debug',
      'Capped at GLSL ES 3.0; no storage buffers, no bindless-style resources',
    ],
    stack: ['WebGL 2', 'GLSL ES 3.0', 'Three.js / Babylon.js', 'Spector.js for debugging'],
    versus: [
      { feature: 'Compute shaders', webgl: false, webgpu: true },
      { feature: 'Modern GPU API', webgl: false, webgpu: true },
      { feature: 'AI acceleration', webgl: 'Limited', webgpu: 'Excellent' },
      { feature: 'Large-data visualisation', webgl: 'Good', webgpu: 'Excellent' },
      { feature: 'Device coverage today', webgl: 'Universal', webgpu: 'Modern only' },
    ],
  },
  {
    id: 'threejs',
    name: 'Three.js',
    tagline: 'The default 3D framework of the web',
    rating: 5,
    performance: 'High',
    performanceScore: 78,
    browserSupport: 'Excellent',
    supportScore: 98,
    bestFor: ['3D Applications'],
    category: 'engine',
    capability: 'webgl',
    accent: '#22c1a4',
    summary:
      'Scene graph, materials, loaders and post-processing out of the box, with a WebGPU renderer alongside the WebGL one.',
    applications: [
      {
        title: 'Product configurators',
        detail: 'GLTF models, PBR materials and HDR environments — the shortest path from asset to shippable viewer.',
      },
      {
        title: 'Data-driven 3D scenes',
        detail: 'Instanced meshes let a scatter plot of hundreds of thousands of points stay in one draw call.',
      },
      {
        title: 'Marketing & storytelling',
        detail: 'Scroll-linked cameras and post effects, backed by the largest example corpus of any web 3D library.',
      },
    ],
    tradeoffs: ['Fast-moving API with frequent breaking releases', 'You still own performance budgeting'],
    stack: ['React Three Fiber', 'drei', 'GLTF / Draco', 'postprocessing'],
  },
  {
    id: 'babylonjs',
    name: 'Babylon.js',
    tagline: 'Batteries-included enterprise 3D engine',
    rating: 5,
    performance: 'High',
    performanceScore: 80,
    browserSupport: 'Excellent',
    supportScore: 96,
    bestFor: ['Enterprise 3D'],
    category: 'engine',
    capability: 'webgl',
    accent: '#ff6b57',
    summary:
      'Physics, XR, node materials, an inspector and a WebGPU backend ship in the box — strong fit for long-lived internal tools.',
    applications: [
      {
        title: 'Digital twins',
        detail: 'Stream MQTT / WebSocket telemetry onto a live plant or building model with per-asset state colouring.',
      },
      {
        title: 'BIM & facility review',
        detail: 'Large IFC/GLTF scenes with section planes, measurement and annotation layers.',
      },
      {
        title: 'Training simulators',
        detail: 'Built-in physics and WebXR make seated or room-scale procedure training a configuration task.',
      },
    ],
    tradeoffs: ['Larger bundle than Three.js', 'Fewer community snippets for niche effects'],
    stack: ['Babylon.js', 'Havok physics', 'MQTT over WebSockets', 'WebGPU backend'],
  },
  {
    id: 'playcanvas',
    name: 'PlayCanvas',
    tagline: 'Cloud-editor game engine for the browser',
    rating: 4,
    performance: 'High',
    performanceScore: 82,
    browserSupport: 'Excellent',
    supportScore: 95,
    bestFor: ['Web Games'],
    category: 'engine',
    capability: 'webgl',
    accent: '#ffa62b',
    summary:
      'A hosted editor plus a small runtime. Artists and engineers collaborate in one browser tab and publish to a URL.',
    applications: [
      {
        title: 'Playable ads & mini-games',
        detail: 'Runtime measured in tens of kilobytes, so the game starts before a heavier engine finishes downloading.',
      },
      {
        title: 'Interactive brand experiences',
        detail: 'Non-engineers tune scenes in the editor while the build pipeline stays automated.',
      },
      {
        title: 'Lightweight 3D commerce',
        detail: 'Fast cold start on mid-range mobile, where Unity Web builds tend to stall.',
      },
    ],
    tradeoffs: ['Editor workflow is SaaS-hosted', 'Smaller asset marketplace than Unity'],
    stack: ['PlayCanvas Engine', 'PlayCanvas Editor', 'Ammo.js physics'],
  },
  {
    id: 'unity-web',
    name: 'Unity Web',
    tagline: 'Mature game engine, exported to the browser',
    rating: 4,
    performance: 'Very High',
    performanceScore: 86,
    browserSupport: 'Good',
    supportScore: 70,
    bestFor: ['AAA Games'],
    category: 'engine',
    capability: 'wasm',
    accent: '#4c8dff',
    summary:
      'Compiles an existing Unity project to WebAssembly + WebGL/WebGPU. Reuse of an established pipeline is the whole argument.',
    applications: [
      {
        title: 'Porting existing titles',
        detail: 'Ship a browser demo of a shipped game without a second codebase.',
      },
      {
        title: 'Complex interactive training',
        detail: 'Timeline, animation and AI tooling that would take months to rebuild on the open web stack.',
      },
      {
        title: 'Multiplayer sessions',
        detail: 'Netcode and relay services carry over from the native build.',
      },
    ],
    tradeoffs: ['Multi-megabyte downloads and slow cold start', 'Mobile browser memory limits bite quickly'],
    stack: ['Unity 6 Web', 'WebAssembly', 'Addressables', 'Brotli compression'],
  },
  {
    id: 'pixel-streaming',
    name: 'Unreal Pixel Streaming',
    tagline: 'Render on the server, stream pixels to any browser',
    rating: 5,
    performance: 'Ultra',
    performanceScore: 98,
    browserSupport: 'Any browser',
    supportScore: 99,
    bestFor: ['High-end Graphics'],
    category: 'streaming',
    capability: 'webrtc',
    accent: '#e5484d',
    summary:
      'The client is a WebRTC video element. Fidelity is bounded by the GPU in the datacentre, not by the device in the hand.',
    applications: [
      {
        title: 'Photoreal architectural review',
        detail: 'Lumen and Nanite scenes reviewed by clients on a laptop or tablet with zero install.',
      },
      {
        title: 'Automotive configurators',
        detail: 'Ray-traced paint and interiors that no in-browser renderer can match today.',
      },
      {
        title: 'Simulation & defence training',
        detail: 'Assets never leave the server — often the deciding factor for regulated content.',
      },
    ],
    tradeoffs: ['GPU cost scales linearly with concurrent users', 'Latency is bounded by network round trip'],
    stack: ['Unreal Engine 5', 'WebRTC', 'Signalling server', 'GPU autoscaling'],
  },
  {
    id: 'canvas2d',
    name: 'Canvas 2D',
    tagline: 'Immediate-mode raster drawing',
    rating: 2,
    performance: 'Low',
    performanceScore: 35,
    browserSupport: 'Excellent',
    supportScore: 100,
    bestFor: ['Charts', 'UI'],
    category: 'primitive',
    capability: 'canvas2d',
    accent: '#8b93a7',
    summary:
      'Universal, trivial to learn, CPU-bound. Correct for thousands of shapes per frame — wrong for hundreds of thousands.',
    applications: [
      {
        title: 'Charts & dashboards',
        detail: 'The rendering layer under most charting libraries; redraw cost is proportional to what you draw.',
      },
      {
        title: 'Sparklines & timelines',
        detail: 'Cheaper than a DOM node per data point once the series gets long.',
      },
      {
        title: 'Image manipulation',
        detail: 'Direct pixel access via ImageData for filters, thumbnails and cropping.',
      },
    ],
    tradeoffs: ['Single-threaded unless moved to an OffscreenCanvas worker', 'No retained scene graph — you redraw everything'],
    stack: ['Canvas 2D', 'OffscreenCanvas', 'Web Workers'],
  },
  {
    id: 'svg',
    name: 'SVG',
    tagline: 'Retained-mode vector graphics in the DOM',
    rating: 2,
    performance: 'Low',
    performanceScore: 30,
    browserSupport: 'Excellent',
    supportScore: 100,
    bestFor: ['Diagrams'],
    category: 'primitive',
    capability: 'svg',
    accent: '#6f7d95',
    summary:
      'Every shape is a real element — inspectable, styleable with CSS, focusable, and readable by assistive technology.',
    applications: [
      {
        title: 'Diagrams & flowcharts',
        detail: 'Nodes and edges respond to CSS hover and keyboard focus without any hit-testing code.',
      },
      {
        title: 'Accessible data graphics',
        detail: 'Titles, roles and labels on each element — the accessible option among rendering primitives.',
      },
      {
        title: 'Icons & resolution-independent UI',
        detail: 'Crisp at any DPI and animatable with plain CSS transitions.',
      },
    ],
    tradeoffs: ['Layout and paint cost grows with node count', 'Past a few thousand nodes, move to Canvas'],
    stack: ['SVG', 'D3.js', 'CSS animation'],
  },
  {
    id: 'wasm-webgpu',
    name: 'WebAssembly + WebGPU',
    tagline: 'Native-speed compute paired with GPU compute',
    rating: 5,
    performance: 'Outstanding',
    performanceScore: 96,
    browserSupport: 'Modern',
    supportScore: 74,
    bestFor: ['Scientific Computing'],
    category: 'compute',
    capability: 'wasm',
    accent: '#00b8d9',
    summary:
      'Port an existing C++ / Rust numerical core to WASM, hand the parallel kernels to WebGPU, keep React for the UI.',
    applications: [
      {
        title: 'Simulation in the browser',
        detail: 'CFD, FEA and Monte Carlo workloads that previously required a desktop install.',
      },
      {
        title: 'Genomics & signal processing',
        detail: 'SIMD-accelerated WASM for sequential passes, GPU compute for the embarrassingly parallel ones.',
      },
      {
        title: 'Reusing legacy numerical code',
        detail: 'Decades-old validated Fortran/C libraries compiled to WASM instead of rewritten in JavaScript.',
      },
    ],
    tradeoffs: ['Toolchain and debugging complexity', 'Copy cost across the JS ↔ WASM ↔ GPU boundary needs care'],
    stack: ['Rust / C++ → WASM', 'wasm-bindgen', 'WebGPU compute', 'SharedArrayBuffer'],
  },
  {
    id: 'webxr',
    name: 'WebXR',
    tagline: 'VR and AR sessions from a web page',
    rating: 4,
    performance: 'High',
    performanceScore: 76,
    browserSupport: 'Supported devices',
    supportScore: 55,
    bestFor: ['VR', 'AR'],
    category: 'api',
    capability: 'webxr',
    accent: '#c04cff',
    summary:
      'A device and input abstraction, not a renderer — you drive it with Three.js or Babylon.js. Distribution is a URL, not a store listing.',
    applications: [
      {
        title: 'AR product preview',
        detail: 'Place furniture or equipment in a room from a link, with no app install in the way.',
      },
      {
        title: 'Immersive training',
        detail: 'Hand and controller tracking for procedure rehearsal on standalone headsets.',
      },
      {
        title: 'Collaborative design review',
        detail: 'Multiple reviewers in one CAD scene, joining from a shared URL.',
      },
    ],
    tradeoffs: ['Device support varies sharply, especially on iOS', 'Frame budget halves — you render twice per frame'],
    stack: ['WebXR Device API', 'Three.js / Babylon.js', 'Hand tracking', 'WebRTC for co-presence'],
  },
]

export const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'api', label: 'Graphics APIs' },
  { id: 'engine', label: 'Engines' },
  { id: 'streaming', label: 'Streaming' },
  { id: 'compute', label: 'Compute' },
  { id: 'primitive', label: 'Primitives' },
]

// Domain → recommended stack, from the guide's "Recommended Technology Stacks".
export const STACKS = [
  {
    id: 'telemedicine',
    name: 'AI Telemedicine',
    blurb: 'Diagnostic imaging with inference on the device.',
    layers: ['WebGPU', 'Cornerstone3D', 'VTK.js', 'ONNX Runtime Web', 'WebAssembly', 'WebRTC'],
    techIds: ['webgpu', 'wasm-webgpu', 'threejs'],
  },
  {
    id: 'digital-twin',
    name: 'Digital Twin',
    blurb: 'Live plant and building models fed by sensor telemetry.',
    layers: ['WebGPU', 'Babylon.js', 'WebAssembly', 'MQTT', 'WebSockets'],
    techIds: ['webgpu', 'babylonjs', 'wasm-webgpu'],
  },
  {
    id: 'gis',
    name: 'Geospatial / GIS',
    blurb: 'Globe-scale terrain with millions of plotted features.',
    layers: ['WebGPU', 'CesiumJS', 'Deck.gl'],
    techIds: ['webgpu', 'threejs', 'canvas2d'],
  },
  {
    id: 'immersive',
    name: 'Immersive Training',
    blurb: 'Headset-delivered procedure rehearsal, distributed by URL.',
    layers: ['WebXR', 'Babylon.js', 'WebGPU', 'WebRTC'],
    techIds: ['webxr', 'babylonjs', 'pixel-streaming'],
  },
]
