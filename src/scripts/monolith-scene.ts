import * as THREE from 'three';

export interface MonolithSceneHandle {
  setStageTarget: (stage: number) => void;
  setActiveBay: (bayIndex: number) => void; // -1 = all trunk, 0..3 = specific port
  destroy: () => void;
}

const CODES = ['SFP+', 'MTX', 'VEC', 'DAT', 'SYNC', 'CACHE', '10G-LR', 'IO', 'NODE', 'VLAN', 'OPS', 'CORE'];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface TexturePack {
  emissiveDark: THREE.CanvasTexture;
  emissiveLight: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

function createMonolithTextures(seed: number, isPrimary: boolean, bankLabel: string): TexturePack {
  const size = 1024;
  const rng = mulberry32(seed);

  const makeCanvas = (mode: 'dark' | 'light' | 'bump'): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    if (mode === 'dark') {
      ctx.fillStyle = '#070a10';
    } else if (mode === 'light') {
      ctx.fillStyle = '#e8edf5';
    } else {
      ctx.fillStyle = '#181818';
    }
    ctx.fillRect(0, 0, size, size);

    const strokeMain =
      mode === 'dark' ? 'rgba(232, 239, 249, 0.78)' : mode === 'light' ? 'rgba(11, 15, 23, 0.82)' : '#c8c8c8';
    const strokeDim =
      mode === 'dark' ? 'rgba(163, 177, 198, 0.28)' : mode === 'light' ? 'rgba(15, 23, 42, 0.30)' : '#525252';
    const fillBright =
      mode === 'dark' ? 'rgba(238, 242, 248, 0.95)' : mode === 'light' ? 'rgba(11, 15, 23, 0.92)' : '#ededed';
    const fillCyan =
      mode === 'dark' ? 'rgba(103, 232, 249, 0.92)' : mode === 'light' ? 'rgba(14, 116, 144, 0.85)' : '#9e9e9e';
    const fillAmber =
      mode === 'dark' ? 'rgba(251, 191, 36, 0.90)' : mode === 'light' ? 'rgba(180, 83, 9, 0.84)' : '#a8a8a8';

    // Outer technical bezel rule
    ctx.strokeStyle = strokeDim;
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, size - 36, size - 36);

    // Subtle structural cross-lines
    ctx.strokeStyle = strokeDim;
    ctx.lineWidth = 1;
    for (let g = 1; g < 8; g++) {
      const y = (size / 8) * g;
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(size - 22, y);
      ctx.stroke();
    }

    // Precision tick ruler along the left edge
    ctx.fillStyle = strokeDim;
    for (let y = 40; y < size - 40; y += 16) {
      const w = y % 64 === 0 ? 18 : 8;
      ctx.fillRect(26, y, w, 1.5);
    }

    // Stacked Rigley inverted status strips at 3 tiers on primary slabs
    if (isPrimary) {
      const strips = [
        { y: 42, text: bankLabel, w: 268, tag: 'OPEN' },
        { y: 446, text: 'CACHE.BUS // SYNCED', w: 244, tag: 'ACTIVE' },
        { y: 814, text: 'TRUNK.LINK // 10G-LR', w: 256, tag: 'LOCKED' },
      ];
      strips.forEach((st) => {
        ctx.fillStyle = fillBright;
        ctx.fillRect(54, st.y, st.w, 26);
        if (mode !== 'bump') {
          ctx.fillStyle = mode === 'dark' ? '#070a10' : '#f3f5f9';
          ctx.font = '600 14px monospace';
          ctx.fillText(st.text, 66, st.y + 18);
        }
        ctx.fillStyle = strokeDim;
        ctx.fillRect(54 + st.w + 18, st.y + 12, 340, 2);
        ctx.strokeStyle = strokeMain;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(860, st.y + 1, 96, 24);
        if (mode !== 'bump') {
          ctx.fillStyle = strokeMain;
          ctx.font = '600 13px monospace';
          ctx.fillText(st.tag, 876, st.y + 18);
        }
      });
    }

    // Ultra-dense 1px square [ ] port socket banks filling entire slab face
    const cols = isPrimary ? 8 : 10;
    const rows = isPrimary ? 14 : 14;
    const padX = 56;
    const padY = 92;
    const cellW = (size - padX * 2) / cols;
    const cellH = (size - padY - 82) / rows;

    for (let r = 0; r < rows; r++) {
      // Leave clean breathing clearance around mid/lower inverted status strips
      if (isPrimary && (r === 6 || r === 12)) continue;
      const bankActive = rng() > 0.16;
      for (let c = 0; c < cols; c++) {
        const roll = rng();
        if (!bankActive && roll < 0.22) continue;

        const x = padX + c * cellW + 5;
        const y = padY + r * cellH + 5;
        const w = Math.min(54, cellW - 14);
        const h = Math.min(34, cellH - 14);

        // Outer crisp 1px port socket
        ctx.strokeStyle = roll > 0.56 ? strokeMain : strokeDim;
        ctx.lineWidth = roll > 0.78 ? 2 : 1.25;
        ctx.strokeRect(x, y, w, h);

        // Razor-sharp rectangular LED bar inside active sockets (no fuzzy glow blobs)
        if (roll > 0.62) {
          ctx.fillStyle = roll > 0.93 ? fillAmber : roll > 0.80 ? fillCyan : fillBright;
          ctx.fillRect(x + 6, y + h - 10, Math.max(10, w * 0.42), 4.5);
        }

        // Tiny code glyph beside selected sockets
        if (mode !== 'bump' && roll > 0.68) {
          ctx.fillStyle = roll > 0.86 ? strokeMain : strokeDim;
          ctx.font = '500 9.5px monospace';
          const lbl = CODES[Math.floor(rng() * CODES.length)];
          ctx.fillText(lbl, x + 5, y + 12);
        }
      }

      // Horizontal bus trace linking adjacent ports in a row
      if (rng() > 0.35) {
        const lineY = padY + r * cellH + cellH * 0.5;
        ctx.fillStyle = rng() > 0.62 ? fillBright : strokeDim;
        ctx.fillRect(padX, lineY, size * (0.28 + rng() * 0.6), 1.5);
      }
    }

    // Bottom numeric telemetry strip
    if (mode !== 'bump') {
      ctx.fillStyle = strokeMain;
      ctx.font = '500 13px monospace';
      for (let i = 0; i < 4; i++) {
        const n = (rng() * 9.5 + 0.1).toFixed(6);
        ctx.fillText(`${n}  E-${i + 1}`, 76 + i * 224, size - 48);
      }
    }

    return c;
  };

  const emissiveDark = new THREE.CanvasTexture(makeCanvas('dark'));
  emissiveDark.colorSpace = THREE.SRGBColorSpace;
  emissiveDark.anisotropy = 4;

  const emissiveLight = new THREE.CanvasTexture(makeCanvas('light'));
  emissiveLight.colorSpace = THREE.SRGBColorSpace;
  emissiveLight.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(makeCanvas('bump'));
  bumpMap.anisotropy = 4;

  return { emissiveDark, emissiveLight, bumpMap };
}

interface BaySlab {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  edgeMat: THREE.LineBasicMaterial;
  textures: TexturePack;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  portAnchor: THREE.Vector3;
}

interface FiberBundle {
  bayIndex: number;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  mesh: THREE.LineSegments;
}

export function initMonolithScene(canvas: HTMLCanvasElement): MonolithSceneHandle | null {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const isTouch = window.matchMedia('(hover: none)').matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: !isMobile,
      powerPreference: 'high-performance',
    });
  } catch {
    canvas.remove();
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const darkFogColor = new THREE.Color('#06080d');
  const lightFogColor = new THREE.Color('#f3f5f9');
  scene.background = darkFogColor.clone();
  const fog = new THREE.FogExp2('#06080d', 0.026);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 140);
  camera.position.set(1.5, 1.0, 22);

  // Subtle architectural lighting for metallic bevel sheen
  const ambient = new THREE.AmbientLight('#b8c7dc', 0.45);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight('#eef2f8', 1.65);
  keyLight.position.set(12, 16, 18);
  scene.add(keyLight);

  const cyanRim = new THREE.PointLight('#67e8f9', 24, 52, 1.4);
  cyanRim.position.set(9, 4, 8);
  scene.add(cyanRim);

  const amberRim = new THREE.PointLight('#fbbf24', 10, 44, 1.5);
  amberRim.position.set(-10, -5, 6);
  scene.add(amberRim);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const slabGroup = new THREE.Group();
  worldGroup.add(slabGroup);

  const fiberGroup = new THREE.Group();
  worldGroup.add(fiberGroup);

  // ── 4 PRIMARY MONOLITH BAY SLABS (pushed right of Hero text reading zone) ──
  const baySpecs = [
    {
      label: 'SFP-01 // UNIFI CORE',
      seed: 101,
      size: new THREE.Vector3(4.8, 6.0, 1.6),
      pos: new THREE.Vector3(6.4, 2.7, 1.8),
      rot: new THREE.Euler(0.06, -0.34, 0.0),
    },
    {
      label: 'MTX-02 // AI MATRIX',
      seed: 202,
      size: new THREE.Vector3(4.4, 6.4, 1.8),
      pos: new THREE.Vector3(11.4, 1.0, -1.4),
      rot: new THREE.Euler(-0.04, -0.50, 0.0),
    },
    {
      label: 'APP-03 // CORE-IO',
      seed: 303,
      size: new THREE.Vector3(5.4, 5.1, 1.5),
      pos: new THREE.Vector3(7.0, -3.6, 0.6),
      rot: new THREE.Euler(-0.08, -0.26, 0.0),
    },
    {
      label: 'OPS-04 // STEWARDSHIP',
      seed: 404,
      size: new THREE.Vector3(4.0, 5.6, 1.7),
      pos: new THREE.Vector3(0.4, -3.0, -5.2),
      rot: new THREE.Euler(0.05, 0.28, 0.0),
    },
  ];

  const primaryBays: BaySlab[] = [];

  baySpecs.forEach((spec, idx) => {
    const textures = createMonolithTextures(spec.seed, true, spec.label);
    const geo = new THREE.BoxGeometry(spec.size.x, spec.size.y, spec.size.z);
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0c111b'),
      metalness: 0.76,
      roughness: 0.28,
      emissive: new THREE.Color('#dbeafe'),
      emissiveMap: textures.emissiveDark,
      emissiveIntensity: 0.95,
      bumpMap: textures.bumpMap,
      bumpScale: 0.045,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(spec.pos);
    mesh.rotation.copy(spec.rot);

    // Crisp Rigley 1px edge highlight wireframe
    const edgeGeo = new THREE.EdgesGeometry(geo);
    const edgeMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#dce6f5'),
      transparent: true,
      opacity: idx === 0 ? 0.52 : 0.26,
    });
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    mesh.add(edges);

    slabGroup.add(mesh);

    primaryBays.push({
      mesh,
      material: mat,
      edgeMat,
      textures,
      basePos: spec.pos.clone(),
      baseRot: spec.rot.clone(),
      portAnchor: spec.pos.clone().add(new THREE.Vector3(spec.size.x * 0.3, 0, spec.size.z * 0.45)),
    });
  });

  // ── 20 RECESSED ARCHITECTURAL BACKGROUND SUB-SLABS ──
  const bgTexturesA = createMonolithTextures(777, false, 'NODE.A');
  const bgTexturesB = createMonolithTextures(888, false, 'NODE.B');
  const bgMatA = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#090d16'),
    metalness: 0.65,
    roughness: 0.42,
    emissive: new THREE.Color('#c7d7ee'),
    emissiveMap: bgTexturesA.emissiveDark,
    emissiveIntensity: 0.55,
    bumpMap: bgTexturesA.bumpMap,
    bumpScale: 0.025,
  });
  const bgMatB = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0a0f18'),
    metalness: 0.62,
    roughness: 0.45,
    emissive: new THREE.Color('#94a3b8'),
    emissiveMap: bgTexturesB.emissiveDark,
    emissiveIntensity: 0.38,
    bumpMap: bgTexturesB.bumpMap,
    bumpScale: 0.02,
  });
  const bgEdgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#a3b1c6'),
    transparent: true,
    opacity: 0.14,
  });

  const rngBg = mulberry32(2026);
  const bgSlabs: { mesh: THREE.Mesh; basePos: THREE.Vector3; speed: number }[] = [];

  for (let i = 0; i < 20; i++) {
    const w = 1.6 + rngBg() * 4.4;
    const h = 2.2 + rngBg() * 7.2;
    const d = 0.8 + rngBg() * 2.2;
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (4.2 + rngBg() * 14.5) + (side === 1 ? 2.0 : -3.5);
    const y = (rngBg() - 0.5) * 18;
    const z = -6.5 - rngBg() * 22;

    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, i % 2 === 0 ? bgMatA : bgMatB);
    mesh.position.set(x, y, z);
    mesh.rotation.y = side * -0.22;

    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), bgEdgeMat);
    mesh.add(edges);

    slabGroup.add(mesh);
    bgSlabs.push({ mesh, basePos: mesh.position.clone(), speed: 0.25 + rngBg() * 0.4 });
  }

  // Deep central architectural corridor rails (frame Rigley 00:11.000 light spine)
  const railMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#94a3b8'),
    transparent: true,
    opacity: 0.16,
  });
  const railPts: number[] = [];
  for (let r = 0; r < 10; r++) {
    const z = 4 - r * 3.8;
    const span = 14;
    railPts.push(-span, -6.8, z, span, -6.8, z);
    railPts.push(-span, 7.6, z, span, 7.6, z);
  }
  const railGeo = new THREE.BufferGeometry();
  railGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPts, 3));
  worldGroup.add(new THREE.LineSegments(railGeo, railMat));

  // Central luminous optical spine (becomes focal axis in Stage 3 / Protocol corridor)
  const spineGeo = new THREE.PlaneGeometry(1.1, 46);
  const spineMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.08 },
      uLightMode: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uLightMode;
      varying vec2 vUv;
      void main() {
        float x = abs(vUv.x - 0.5) * 2.0;
        float core = exp(-x * x * 18.0);
        float halo = exp(-x * x * 3.2) * 0.4;
        float wave = 0.72 + 0.28 * sin(vUv.y * 18.0 - uTime * 2.4);
        vec3 colDark = mix(vec3(0.40, 0.90, 0.98), vec3(0.94, 0.96, 0.99), core);
        vec3 colLight = mix(vec3(0.06, 0.45, 0.56), vec3(0.11, 0.30, 0.84), core);
        vec3 col = mix(colDark, colLight, uLightMode);
        gl_FragColor = vec4(col, (core + halo) * wave * uIntensity);
      }
    `,
  });
  const spineMesh = new THREE.Mesh(spineGeo, spineMat);
  spineMesh.rotation.x = Math.PI / 2;
  spineMesh.position.set(0, -1.6, -12);
  worldGroup.add(spineMesh);

  // ── 3D CATENARY FIBER-OPTIC BUNDLES WITH PRISMATIC DISPERSION ──
  const strandsPerBundle = isMobile ? 22 : 52;
  const segmentsPerStrand = isMobile ? 28 : 42;

  const fiberDefs = [
    // Bay 0 -> Bay 1 graceful catenary sweep
    {
      bayIndex: 0,
      seed: 11,
      p0: new THREE.Vector3(7.9, 2.2, 2.3),
      p1: new THREE.Vector3(9.0, -0.8, 2.8),
      p2: new THREE.Vector3(10.2, -0.6, 0.5),
      p3: new THREE.Vector3(10.7, 2.0, -0.6),
      spread: 1.08,
    },
    // Bay 1 vertical optical waterfall (signature Rigley cover composition)
    {
      bayIndex: 1,
      seed: 22,
      p0: new THREE.Vector3(11.9, 3.0, -0.6),
      p1: new THREE.Vector3(11.6, -2.0, 0.9),
      p2: new THREE.Vector3(11.2, -6.8, 2.1),
      p3: new THREE.Vector3(10.7, -15.0, 2.8),
      spread: 1.38,
    },
    // Bay 0 -> Bay 2 downward arc
    {
      bayIndex: 2,
      seed: 33,
      p0: new THREE.Vector3(5.0, 1.4, 2.5),
      p1: new THREE.Vector3(4.3, -1.5, 3.2),
      p2: new THREE.Vector3(5.4, -2.4, 2.3),
      p3: new THREE.Vector3(7.0, -2.6, 1.2),
      spread: 0.96,
    },
    // Bay 2 -> Bay 3 deep bridge
    {
      bayIndex: 3,
      seed: 44,
      p0: new THREE.Vector3(5.0, -4.4, 1.1),
      p1: new THREE.Vector3(2.8, -5.8, -0.3),
      p2: new THREE.Vector3(0.9, -5.2, -2.4),
      p3: new THREE.Vector3(0.2, -2.4, -4.2),
      spread: 1.02,
    },
    // Upper intake bundle feeding Bay 0 from ceiling
    {
      bayIndex: 0,
      seed: 55,
      p0: new THREE.Vector3(8.2, 13.0, -0.8),
      p1: new THREE.Vector3(7.6, 8.4, 0.9),
      p2: new THREE.Vector3(7.0, 5.9, 1.9),
      p3: new THREE.Vector3(6.6, 3.8, 2.5),
      spread: 0.95,
    },
    // Right-edge sweeping diagonal return bundle
    {
      bayIndex: 1,
      seed: 66,
      p0: new THREE.Vector3(11.2, 0.5, -0.5),
      p1: new THREE.Vector3(8.6, -3.8, 2.7),
      p2: new THREE.Vector3(7.1, -7.8, 3.3),
      p3: new THREE.Vector3(5.4, -14.0, 1.6),
      spread: 1.15,
    },
  ];

  const fiberBundles: FiberBundle[] = [];

  for (const def of fiberDefs) {
    const rng = mulberry32(def.seed * 97 + 13);
    const totalSegs = strandsPerBundle * segmentsPerStrand;
    const positions = new Float32Array(totalSegs * 2 * 3);
    const aT = new Float32Array(totalSegs * 2);
    const aSeed = new Float32Array(totalSegs * 2);
    const aHue = new Float32Array(totalSegs * 2);

    let pIdx = 0;
    let vIdx = 0;

    for (let s = 0; s < strandsPerBundle; s++) {
      const f = (s / Math.max(1, strandsPerBundle - 1) - 0.5) * 2;
      const off0 = new THREE.Vector3(
        f * def.spread * 0.42 + (rng() - 0.5) * 0.14,
        (rng() - 0.5) * 0.36,
        (rng() - 0.5) * 0.45
      );
      const offMid = new THREE.Vector3(
        f * def.spread * 0.92 + (rng() - 0.5) * 0.4,
        (rng() - 0.5) * 0.72,
        (rng() - 0.5) * 0.85
      );
      const off3 = new THREE.Vector3(
        f * def.spread * 0.38 + (rng() - 0.5) * 0.18,
        (rng() - 0.5) * 0.28,
        (rng() - 0.5) * 0.4
      );

      const curve = new THREE.CubicBezierCurve3(
        def.p0.clone().add(off0),
        def.p1.clone().add(offMid),
        def.p2.clone().add(offMid),
        def.p3.clone().add(off3)
      );
      const pts = curve.getPoints(segmentsPerStrand);
      const strandSeed = rng() * 10.0;
      const strandHue = rng(); // 0..1 prismatic tint shift

      for (let k = 0; k < segmentsPerStrand; k++) {
        const a = pts[k];
        const b = pts[k + 1];
        positions[pIdx++] = a.x;
        positions[pIdx++] = a.y;
        positions[pIdx++] = a.z;
        positions[pIdx++] = b.x;
        positions[pIdx++] = b.y;
        positions[pIdx++] = b.z;

        const t0 = k / segmentsPerStrand;
        const t1 = (k + 1) / segmentsPerStrand;
        aT[vIdx] = t0;
        aSeed[vIdx] = strandSeed;
        aHue[vIdx] = strandHue;
        vIdx++;
        aT[vIdx] = t1;
        aSeed[vIdx] = strandSeed;
        aHue[vIdx] = strandHue;
        vIdx++;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
    geo.setAttribute('aHue', new THREE.BufferAttribute(aHue, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uBoost: { value: 0.45 },
        uLightMode: { value: 0 },
      },
      vertexShader: `
        attribute float aT;
        attribute float aSeed;
        attribute float aHue;
        varying float vT;
        varying float vSeed;
        varying float vHue;
        void main() {
          vT = aT;
          vSeed = aSeed;
          vHue = aHue;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uBoost;
        uniform float uLightMode;
        varying float vT;
        varying float vSeed;
        varying float vHue;

        float pulseAt(float t, float speed, float offset) {
          float phase = fract(t * 1.1 - uTime * speed + offset);
          return pow(max(0.0, 1.0 - abs(phase - 0.5) * 4.8), 2.6);
        }

        void main() {
          float spd = 0.20 + fract(vSeed * 0.37) * 0.22;
          float off = vSeed * 0.71;

          // Wider chromatic dispersion across RGB channels matching Rigley optical cables
          float pR = pulseAt(vT, spd, off + 0.045);
          float pG = pulseAt(vT, spd, off);
          float pB = pulseAt(vT, spd, off - 0.048);

          float core = (pR + pG + pB) * 0.333;
          float prism = abs(pR - pB);

          vec3 baseDark = mix(vec3(0.46, 0.58, 0.76), vec3(0.42, 0.88, 0.96), vHue * 0.65);
          vec3 darkPulse = vec3(pR * 0.98 + 0.18, pG * 1.00 + 0.22, pB * 1.05 + 0.26);
          darkPulse += mix(vec3(0.08, 0.85, 0.78), vec3(0.96, 0.66, 0.14), step(0.68, vHue)) * prism * 1.35;
          vec3 colDark = mix(baseDark, darkPulse, clamp(core * 1.45 + prism * 1.2, 0.0, 1.0));

          vec3 baseLight = mix(vec3(0.16, 0.24, 0.38), vec3(0.05, 0.44, 0.58), vHue);
          vec3 colLight = mix(baseLight, vec3(0.07, 0.30, 0.84), clamp(core * 1.15, 0.0, 1.0));

          vec3 color = mix(colDark, colLight, uLightMode);
          float edgeFade = smoothstep(0.0, 0.06, vT) * smoothstep(1.0, 0.92, vT);
          float alphaDark = (0.28 + core * 0.72) * (0.55 + uBoost * 0.75) * edgeFade;
          float alphaLight = (0.30 + core * 0.58) * (0.58 + uBoost * 0.56) * edgeFade;
          gl_FragColor = vec4(color, mix(alphaDark, alphaLight, uLightMode));
        }
      `,
    });

    const mesh = new THREE.LineSegments(geo, mat);
    fiberGroup.add(mesh);
    fiberBundles.push({ bayIndex: def.bayIndex, geometry: geo, material: mat, mesh });
  }

  // ── STATE & CAMERA STAGES ──
  let stageTarget = 0;
  let smoothStage = 0;
  let activeBay = 0; // 0..3 or -1 (all)
  let mouseX = 0;
  let mouseY = 0;
  let rafId = 0;
  let destroyed = false;
  let isLight = !document.documentElement.classList.contains('dark');

  function applyTheme() {
    isLight = !document.documentElement.classList.contains('dark');
    const bg = isLight ? lightFogColor : darkFogColor;
    scene.background = bg.clone();
    fog.color.copy(bg);
    fog.density = isLight ? 0.022 : 0.026;
    renderer.toneMappingExposure = isLight ? 1.05 : 1.14;

    cyanRim.intensity = isLight ? 4 : 24;
    amberRim.intensity = isLight ? 2 : 10;

    primaryBays.forEach((bay) => {
      if (isLight) {
        // Diffuse drafting-plate albedo so 1px [ ] port cells pop sharply on silver slabs
        bay.material.map = bay.textures.emissiveLight;
        bay.material.emissiveMap = null;
        bay.material.emissive.set('#06080d');
        bay.material.emissiveIntensity = 0;
        bay.material.color.set('#f8fafc');
        bay.material.metalness = 0.08;
        bay.material.roughness = 0.86;
        bay.edgeMat.color.set('#0b0f17');
      } else {
        bay.material.map = null;
        bay.material.emissiveMap = bay.textures.emissiveDark;
        bay.material.emissive.set('#dbeafe');
        bay.material.emissiveIntensity = 0.95;
        bay.material.color.set('#0c111b');
        bay.material.metalness = 0.76;
        bay.material.roughness = 0.28;
        bay.edgeMat.color.set('#dce6f5');
      }
      bay.material.needsUpdate = true;
    });

    if (isLight) {
      bgMatA.map = bgTexturesA.emissiveLight;
      bgMatA.emissiveMap = null;
      bgMatA.emissive.set('#06080d');
      bgMatA.emissiveIntensity = 0;
      bgMatA.color.set('#edf2f7');
      bgMatA.metalness = 0.06;
      bgMatA.roughness = 0.90;

      bgMatB.map = bgTexturesB.emissiveLight;
      bgMatB.emissiveMap = null;
      bgMatB.emissive.set('#06080d');
      bgMatB.emissiveIntensity = 0;
      bgMatB.color.set('#f1f5f9');
      bgMatB.metalness = 0.06;
      bgMatB.roughness = 0.90;
    } else {
      bgMatA.map = null;
      bgMatA.emissiveMap = bgTexturesA.emissiveDark;
      bgMatA.emissive.set('#c7d7ee');
      bgMatA.emissiveIntensity = 0.58;
      bgMatA.color.set('#090d16');
      bgMatA.metalness = 0.65;
      bgMatA.roughness = 0.42;

      bgMatB.map = null;
      bgMatB.emissiveMap = bgTexturesB.emissiveDark;
      bgMatB.emissive.set('#94a3b8');
      bgMatB.emissiveIntensity = 0.42;
      bgMatB.color.set('#0a0f18');
      bgMatB.metalness = 0.62;
      bgMatB.roughness = 0.45;
    }
    bgMatA.needsUpdate = true;
    bgMatB.needsUpdate = true;

    bgEdgeMat.color.set(isLight ? '#1e293b' : '#a3b1c6');
    bgEdgeMat.opacity = isLight ? 0.42 : 0.16;
    railMat.color.set(isLight ? '#334155' : '#94a3b8');
    railMat.opacity = isLight ? 0.36 : 0.18;

    spineMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    spineMat.uniforms.uLightMode.value = isLight ? 1 : 0;

    fiberBundles.forEach((b) => {
      b.material.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
      b.material.uniforms.uLightMode.value = isLight ? 1 : 0;
      b.material.needsUpdate = true;
    });
  }

  const themeObserver = new MutationObserver(() => {
    applyTheme();
    if (reducedMotion) renderFrame(0);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  function resize() {
    const w = Math.max(1, canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (reducedMotion) renderFrame(0);
  }
  window.addEventListener('resize', resize);

  const onMouseMove = (e: MouseEvent) => {
    if (isTouch || reducedMotion) return;
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  document.addEventListener('mousemove', onMouseMove, { passive: true });

  // Camera waypoint presets across stages 0..4
  const camPos = [
    new THREE.Vector3(-0.2, 0.4, 21.5),   // 0: Hero — monolith cluster pushed right
    new THREE.Vector3(-3.6, 1.4, 24.5),   // 1: Extrusion — angled strata view
    new THREE.Vector3(2.8, 0.6, 26.2),    // 2: Patchbay — balanced rack backdrop
    new THREE.Vector3(0.0, 0.4, 15.8),    // 3: Signal corridor — down central axis
    new THREE.Vector3(1.8, -0.2, 23.0),   // 4: Symmetry lock
  ];
  const camLook = [
    new THREE.Vector3(2.8, 0.2, 0.0),
    new THREE.Vector3(4.2, 0.0, -1.5),
    new THREE.Vector3(4.8, -0.6, -1.0),
    new THREE.Vector3(0.0, -0.2, -16.0),
    new THREE.Vector3(2.6, -0.4, -2.5),
  ];

  const targetPosVec = new THREE.Vector3();
  const targetLookVec = new THREE.Vector3();
  const currentLookVec = camLook[0].clone();

  function renderFrame(elapsed: number) {
    smoothStage += (stageTarget - smoothStage) * (reducedMotion ? 1 : 0.065);
    const s = Math.max(0, Math.min(4, smoothStage));
    const idx = Math.min(3, Math.floor(s));
    const f = s - idx;
    const smoothF = f * f * (3 - 2 * f);

    targetPosVec.lerpVectors(camPos[idx], camPos[idx + 1], smoothF);
    targetLookVec.lerpVectors(camLook[idx], camLook[idx + 1], smoothF);

    if (isMobile) {
      targetPosVec.x -= 0.4;
      targetPosVec.z += 5.0;
    }

    targetPosVec.x += mouseX * 1.15;
    targetPosVec.y -= mouseY * 0.72;

    if (reducedMotion) {
      camera.position.copy(targetPosVec);
      currentLookVec.copy(targetLookVec);
    } else {
      camera.position.lerp(targetPosVec, 0.08);
      currentLookVec.lerp(targetLookVec, 0.08);
    }
    camera.lookAt(currentLookVec);

    // Extrusion separation peaked around stage 1
    const extrudeAmt = Math.max(0, 1 - Math.abs(s - 1.0) * 1.25);

    primaryBays.forEach((bay, i) => {
      const baySelected = activeBay === -1 || activeBay === i;
      if (isLight) {
        bay.material.emissiveIntensity = 0;
        bay.material.color.set(baySelected ? '#f8fafc' : '#d8e1ed');
      } else {
        const targetEmissive = baySelected ? 1.28 : 0.45;
        bay.material.emissiveIntensity +=
          (targetEmissive - bay.material.emissiveIntensity) * (reducedMotion ? 1 : 0.09);
      }

      const targetEdge = baySelected ? (isLight ? 0.82 : 0.58) : isLight ? 0.30 : 0.16;
      bay.edgeMat.opacity += (targetEdge - bay.edgeMat.opacity) * (reducedMotion ? 1 : 0.09);

      // Pronounced architectural extrusion drift peaked around Stage 1
      const yShift = (i - 1.5) * extrudeAmt * 2.2;
      const zShift = (i % 2 === 0 ? 1 : -1) * extrudeAmt * 4.0;
      const bob = reducedMotion ? 0 : Math.sin(elapsed * 0.45 + i * 1.3) * 0.14;
      bay.mesh.position.set(bay.basePos.x, bay.basePos.y + yShift + bob, bay.basePos.z + zShift);
      bay.mesh.rotation.y = bay.baseRot.y + (reducedMotion ? 0 : Math.sin(elapsed * 0.22 + i) * 0.025);
    });

    bgSlabs.forEach((bg, i) => {
      if (!reducedMotion) {
        bg.mesh.position.y = bg.basePos.y + Math.sin(elapsed * 0.18 * bg.speed + i) * 0.35;
      }
    });

    // Corridor optical spine swells when crossing Stage 3
    const corridorPeak = Math.exp(-Math.pow(s - 3.0, 2) / 0.55);
    spineMat.uniforms.uTime.value = elapsed;
    spineMat.uniforms.uIntensity.value = (isLight ? 0.12 : 0.09) + corridorPeak * (isLight ? 0.35 : 0.62);

    // Fiber optical dispersion pulse shaders
    fiberBundles.forEach((bundle) => {
      bundle.material.uniforms.uTime.value = elapsed;
      const boosted = activeBay === -1 || activeBay === bundle.bayIndex ? 1.0 : 0.16;
      const cur = bundle.material.uniforms.uBoost.value as number;
      bundle.material.uniforms.uBoost.value = reducedMotion ? boosted : cur + (boosted - cur) * 0.1;
    });

    renderer.render(scene, camera);
  }

  applyTheme();
  resize();

  const t0 = performance.now();
  function loop(now: number) {
    if (destroyed) return;
    if (!document.hidden) {
      renderFrame((now - t0) * 0.001);
    }
    rafId = requestAnimationFrame(loop);
  }

  if (reducedMotion) {
    // Render one crisp static architectural frame with zero ongoing motion
    renderFrame(2.2);
  } else {
    rafId = requestAnimationFrame(loop);
  }

  const onVisibility = () => {
    if (!document.hidden && !reducedMotion && !rafId && !destroyed) {
      rafId = requestAnimationFrame(loop);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  (window as any).__craftaiMonolithReady = true;
  window.dispatchEvent(new CustomEvent('craftai:monolith-ready'));

  return {
    setStageTarget: (stage: number) => {
      stageTarget = Math.max(0, Math.min(4, stage));
      if (reducedMotion) renderFrame(2.2);
    },
    setActiveBay: (bayIndex: number) => {
      activeBay = bayIndex;
      if (reducedMotion) renderFrame(2.2);
    },
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('visibilitychange', onVisibility);
      themeObserver.disconnect();
      renderer.dispose();
    },
  };
}
