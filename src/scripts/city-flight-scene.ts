import * as THREE from 'three';

export interface CityTelemetry {
  mode: string;
  traceId: string;
  targetCode: string;
  targetLabel: string;
  targetCoords: string;
  altMeters: number;
  isSubsurface: boolean;
  headingDeg: number;
  fovDeg: number;
  rollDeg: number;
  pitchDeg: number;
  frameCount: number;
  activeSector: number; // 0..3 or -1 all
  sectorStates: ('SCAN' | 'CLEAR' | 'MATCH' | 'PEND')[];
  screenTarget: { x: number; y: number; visible: boolean };
  rxCaption: string;
  shotIndex: number; // 0..4 in cinema mode
  resyncActive: boolean;
  flightActive: boolean;
  flightProgress: number; // 0..1
}

export interface CityFlightHandle {
  setStageTarget: (stage: number) => void;
  setActiveBay: (bayIndex: number) => void;
  setFlightDemo: (active: boolean, initialTimeSec?: number) => void;
  finishBootDive: () => void;
  seekFlightTime: (sec: number) => void;
  destroy: () => void;
}

interface SectorSpec {
  id: string;
  short: string;
  code: string;
  label: string;
  coords: string;
  targetPos: THREE.Vector3;
  hoverCam: THREE.Vector3;
  color: string;
}

const SECTORS: SectorSpec[] = [
  {
    id: 'unifi',
    short: 'LAX-01',
    code: 'TGT-01 // UNIFI 10G',
    label: 'UNIFI 10G CORE',
    coords: '34.0522 N 118.2437 W',
    targetPos: new THREE.Vector3(-16, 12, -14),
    hoverCam: new THREE.Vector3(-8, 44, 10),
    color: '#fb923c',
  },
  {
    id: 'ai',
    short: 'LAX-02',
    code: 'TGT-02 // AI MATRIX',
    label: 'AI WORKFLOW MATRIX',
    coords: '34.0538 N 118.2461 W',
    targetPos: new THREE.Vector3(16, 18, -20),
    hoverCam: new THREE.Vector3(10, 42, 6),
    color: '#fb923c',
  },
  {
    id: 'software',
    short: 'LAX-03',
    code: 'TGT-03 // CORE-IO',
    label: 'CUSTOM SOFTWARE HQ',
    coords: '34.0499 N 118.2504 W',
    targetPos: new THREE.Vector3(-14, 14, 18),
    hoverCam: new THREE.Vector3(-6, 40, 40),
    color: '#38bdf8',
  },
  {
    id: 'infra',
    short: 'LAX-04',
    code: 'TGT-04 // OPS GUARD',
    label: 'SUB-SURFACE VAULT',
    coords: '34.0510 N 118.2420 W',
    targetPos: new THREE.Vector3(15, 11, 14),
    hoverCam: new THREE.Vector3(8, 38, 36),
    color: '#fb923c',
  },
];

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

function appendBoxTriangles(
  out: number[],
  cx: number,
  by: number,
  cz: number,
  w: number,
  h: number,
  d: number
) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = by;
  const y1 = by + h;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;

  // Front (+Z)
  out.push(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y0, z1, x1, y1, z1, x0, y1, z1);
  // Back (-Z)
  out.push(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y0, z0, x0, y1, z0, x1, y1, z0);
  // Left (-X)
  out.push(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y0, z0, x0, y1, z1, x0, y1, z0);
  // Right (+X)
  out.push(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y0, z1, x1, y1, z0, x1, y1, z1);
  // Top (+Y)
  out.push(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z1, x1, y1, z0, x0, y1, z0);
}

function appendBoxEdges(
  out: number[],
  cx: number,
  by: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  withFloorBands: boolean
) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = by;
  const y1 = by + h;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;

  // 4 verticals
  out.push(x0, y0, z0, x0, y1, z0);
  out.push(x1, y0, z0, x1, y1, z0);
  out.push(x1, y0, z1, x1, y1, z1);
  out.push(x0, y0, z1, x0, y1, z1);

  // Top & bottom rings
  const ring = (y: number) => {
    out.push(x0, y, z0, x1, y, z0);
    out.push(x1, y, z0, x1, y, z1);
    out.push(x1, y, z1, x0, y, z1);
    out.push(x0, y, z1, x0, y, z0);
  };
  ring(y0);
  ring(y1);

  // Subtle architectural louver / floor bands on taller towers
  if (withFloorBands && h >= 10) {
    const step = h >= 28 ? 3.8 : 3.2;
    for (let y = y0 + step; y < y1 - 1.2; y += step) {
      ring(y);
    }
  }
}

function appendCage(out: number[], center: THREE.Vector3, w: number, h: number, d: number) {
  appendBoxEdges(out, center.x, center.y - h / 2, center.z, w, h, d, false);
  // Extra corner ticks
  const hw = w * 0.54;
  const hd = d * 0.54;
  const topY = center.y + h / 2 + 0.5;
  const botY = center.y - h / 2 - 0.5;
  out.push(
    center.x - hw, topY, center.z - hd, center.x - hw + 1.4, topY, center.z - hd,
    center.x + hw, topY, center.z - hd, center.x + hw - 1.4, topY, center.z - hd,
    center.x - hw, topY, center.z + hd, center.x - hw + 1.4, topY, center.z + hd,
    center.x + hw, topY, center.z + hd, center.x + hw - 1.4, topY, center.z + hd,
    center.x - hw, botY, center.z - hd, center.x - hw + 1.4, botY, center.z - hd,
    center.x + hw, botY, center.z + hd, center.x + hw - 1.4, botY, center.z + hd
  );
}

const CINEMA_DURATION = 20.0; // seconds

export function initCityFlightScene(
  canvas: HTMLCanvasElement,
  onTelemetry: (t: CityTelemetry) => void
): CityFlightHandle | null {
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

  const scene = new THREE.Scene();
  const darkBg = new THREE.Color('#06080d');
  const lightBg = new THREE.Color('#f3f5f9');
  scene.background = darkBg.clone();
  const fog = new THREE.FogExp2('#06080d', 0.0046);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(48, 1, 0.2, 260);
  camera.position.set(26, 78, 66);

  const cityGroup = new THREE.Group();
  const subsurfaceGroup = new THREE.Group();
  scene.add(cityGroup);
  scene.add(subsurfaceGroup);

  // ── 1. PROCEDURAL HIDDEN-LINE CAD WIREFRAME METROPOLIS (~430 buildings) ──
  const rng = mulberry32(4120360);
  const solidTris: number[] = [];
  const edgeLines: number[] = [];
  const accentEdgeLines: number[] = [];

  // Central HQ hero tower (for low-angle Stage 4 lock, matching t30.jpg)
  const hqX = 16;
  const hqZ = -20;
  appendBoxTriangles(solidTris, hqX, 0, hqZ, 11, 34, 10);
  appendBoxEdges(edgeLines, hqX, 0, hqZ, 11, 34, 10, true);
  appendBoxTriangles(solidTris, hqX - 0.4, 34, hqZ + 0.3, 8.2, 12, 7.2);
  appendBoxEdges(edgeLines, hqX - 0.4, 34, hqZ + 0.3, 8.2, 12, 7.2, true);
  // Vertical facade louver mullions on HQ tower crown (t30.jpg)
  for (let mx = -3.4; mx <= 3.4; mx += 1.7) {
    edgeLines.push(hqX - 0.4 + mx, 34.4, hqZ + 3.92, hqX - 0.4 + mx, 45.6, hqZ + 3.92);
    edgeLines.push(hqX - 0.4 + 4.12, 34.4, hqZ + 0.3 + mx * 0.8, hqX - 0.4 + 4.12, 45.6, hqZ + 0.3 + mx * 0.8);
  }
  // Roof signage frame + cross ribs on HQ tower (like t30.jpg TGT QFRONT)
  appendBoxEdges(accentEdgeLines, hqX - 0.4, 37.2, hqZ + 4.02, 6.2, 4.4, 0.25, false);
  for (let sy = 38.0; sy <= 40.8; sy += 0.9) {
    accentEdgeLines.push(hqX - 3.3, sy, hqZ + 4.15, hqX + 2.5, sy, hqZ + 4.15);
  }
  appendBoxEdges(accentEdgeLines, hqX - 0.4, 46.0, hqZ + 0.3, 8.2, 0.4, 7.2, false);

  // 4 landmark sector towers anchored to SECTORS[0..3]
  const landmarks = [
    { x: -16, z: -14, w: 10.5, d: 9.5, h: 26 },
    { x: 16, z: -20, w: 11.2, d: 10.2, h: 34 },
    { x: -14, z: 18, w: 11.0, d: 9.0, h: 22 },
    { x: 15, z: 14, w: 10.0, d: 10.0, h: 19 },
  ];
  landmarks.forEach((lm, idx) => {
    if (idx !== 1) {
      appendBoxTriangles(solidTris, lm.x, 0, lm.z, lm.w, lm.h, lm.d);
      appendBoxEdges(edgeLines, lm.x, 0, lm.z, lm.w, lm.h, lm.d, true);
      // Stepped crown
      appendBoxTriangles(solidTris, lm.x, lm.h, lm.z, lm.w * 0.65, 4.2, lm.d * 0.65);
      appendBoxEdges(edgeLines, lm.x, lm.h, lm.z, lm.w * 0.65, 4.2, lm.d * 0.65, false);
    }
  });

  // Procedural urban grid keeping clear canyon avenues along x = 0 and z = 0
  const maxBuildings = isMobile ? 320 : 500;
  let placed = 0;

  for (let gx = -96; gx <= 96 && placed < maxBuildings; gx += 9.5) {
    for (let gz = -112; gz <= 84 && placed < maxBuildings; gz += 9.5) {
      // Leave crisp cross-avenue canyon along x in [-7.5, 7.5] and z in [-7.5, 7.5]
      if (Math.abs(gx) < 8.2 || Math.abs(gz) < 8.2) continue;

      // Avoid colliding with the 4 hero landmark footprints
      let nearLandmark = false;
      for (const lm of landmarks) {
        if (Math.abs(gx - lm.x) < lm.w * 0.72 + 2.2 && Math.abs(gz - lm.z) < lm.d * 0.72 + 2.2) {
          nearLandmark = true;
          break;
        }
      }
      if (nearLandmark) continue;

      if (rng() < 0.06) continue;

      const cx = gx + (rng() - 0.5) * 1.8;
      const cz = gz + (rng() - 0.5) * 1.8;
      const distCenter = Math.hypot(cx, cz);

      const isDowntown = distCenter < 38;
      const isMid = distCenter < 68;
      const w = 4.0 + rng() * (isDowntown ? 4.2 : 4.8);
      const d = 4.0 + rng() * (isDowntown ? 4.2 : 4.8);

      let h = 3.2 + rng() * 6.5;
      if (isDowntown) h = 11.0 + Math.pow(rng(), 1.35) * 38.0;
      else if (isMid) h = 5.5 + Math.pow(rng(), 1.6) * 20.0;

      // Highlight canyon walls framing x=0 avenue slightly taller for dramatic t08.jpg shot
      if (Math.abs(gx) > 8.2 && Math.abs(gx) < 16.5 && gz < 38 && gz > -78) {
        h = Math.max(h, 16 + rng() * 26);
      }

      appendBoxTriangles(solidTris, cx, 0, cz, w, h, d);
      appendBoxEdges(edgeLines, cx, 0, cz, w, h, d, distCenter < 56 && rng() > 0.26);

      // Optional stepped setback crown on tall towers
      if (h > 22 && rng() > 0.36) {
        const sw = w * (0.55 + rng() * 0.25);
        const sd = d * (0.55 + rng() * 0.25);
        const sh = 3.5 + rng() * 7.5;
        appendBoxTriangles(solidTris, cx, h, cz, sw, sh, sd);
        appendBoxEdges(edgeLines, cx, h, cz, sw, sh, sd, false);
      }
      placed++;
    }
  }

  // Batched occluding building mass mesh (gives true hidden-line CAD depth!)
  const solidGeo = new THREE.BufferGeometry();
  solidGeo.setAttribute('position', new THREE.Float32BufferAttribute(solidTris, 3));
  const solidMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#06080d'),
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    transparent: true,
    opacity: 1,
  });
  const solidMesh = new THREE.Mesh(solidGeo, solidMat);
  cityGroup.add(solidMesh);

  // Subtle ground plane to occlude sub-surface vault while above ground
  const groundGeo = new THREE.PlaneGeometry(240, 240);
  const groundMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#070a10'),
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -0.05;
  cityGroup.add(groundMesh);

  // Batched crisp 1px wireframe edges with custom shader for fog + RESYNC RGB glitch pulse
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeLines, 3));
  const edgeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color('#eef4fc') },
      uFogColor: { value: new THREE.Color('#06080d') },
      uFogDensity: { value: 0.0046 },
      uOpacity: { value: 0.88 },
      uResync: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      uniform float uResync;
      uniform float uTime;
      varying float vDist;
      varying float vHeight;
      void main() {
        vec3 p = position;
        if (uResync > 0.01) {
          float slice = sin(p.y * 0.45 + uTime * 38.0);
          p.x += slice * uResync * 0.75;
        }
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vDist = -mvPos.z;
        vHeight = p.y;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uOpacity;
      uniform float uResync;
      varying float vDist;
      varying float vHeight;
      void main() {
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * vDist * vDist);
        float hBoost = smoothstep(0.0, 26.0, vHeight) * 0.34 + 0.78;
        vec3 col = mix(uColor, vec3(0.98, 0.57, 0.24), uResync * 0.48);
        vec3 finalCol = mix(col * hBoost, uFogColor, clamp(fogF * 0.85, 0.0, 1.0));
        gl_FragColor = vec4(finalCol, uOpacity * (1.0 - fogF * 0.55));
      }
    `,
  });
  const edgeMesh = new THREE.LineSegments(edgeGeo, edgeMat);
  cityGroup.add(edgeMesh);

  // Subtle amber architectural highlight lines (HQ frame)
  const accentEdgeGeo = new THREE.BufferGeometry();
  accentEdgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(accentEdgeLines, 3));
  const accentEdgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#fb923c'),
    transparent: true,
    opacity: 0.92,
  });
  cityGroup.add(new THREE.LineSegments(accentEdgeGeo, accentEdgeMat));

  // ── 2. STREET GRID, CROSSWALKS & OVERHEAD CANYON CABLES (t08.jpg) ──
  const streetLines: number[] = [];
  for (let z = -100; z <= 80; z += 9.5) {
    streetLines.push(-95, 0.04, z, 95, 0.04, z);
  }
  for (let x = -95; x <= 95; x += 9.5) {
    streetLines.push(x, 0.04, -104, x, 0.04, 84);
  }
  // Dashed lane centerline down x=0 canyon avenue
  for (let z = -92; z <= 72; z += 6.2) {
    streetLines.push(0, 0.08, z, 0, 0.08, z + 3.0);
  }
  // Overhead utility/fiber catenary lines spanning the central street canyon (t08.jpg)
  for (let z = -54; z <= 32; z += 9.5) {
    const h = 9.0 + ((Math.abs(z) * 3) % 6);
    const segs = 6;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const x0 = -8.5 + t0 * 17.0;
      const x1 = -8.5 + t1 * 17.0;
      const sag0 = Math.sin(t0 * Math.PI) * 1.15;
      const sag1 = Math.sin(t1 * Math.PI) * 1.15;
      streetLines.push(x0, h - sag0, z, x1, h - sag1, z);
    }
  }
  // Intersection crosswalk bars + diagonal scramble markings around (0, 0, 0)
  for (let c = -5.5; c <= 5.5; c += 0.95) {
    streetLines.push(c, 0.1, -7.2, c, 0.1, -4.6);
    streetLines.push(c, 0.1, 4.6, c, 0.1, 7.2);
    streetLines.push(-7.2, 0.1, c, -4.6, 0.1, c);
    streetLines.push(4.6, 0.1, c, 7.2, 0.1, c);
  }
  // Scramble diagonal dashed crosswalk lines (t35.jpg)
  for (let s = -4.2; s <= 4.2; s += 1.4) {
    streetLines.push(s, 0.12, s, s + 0.85, 0.12, s + 0.85);
    streetLines.push(s, 0.12, -s, s + 0.85, 0.12, -(s + 0.85));
  }
  // Street-canyon vertical curb light bollards along central avenue (t08.jpg)
  for (let z = -66; z <= 48; z += 11) {
    streetLines.push(-6.8, 0.05, z, -6.8, 2.2, z);
    streetLines.push(6.8, 0.05, z, 6.8, 2.2, z);
  }
  const streetGeo = new THREE.BufferGeometry();
  streetGeo.setAttribute('position', new THREE.Float32BufferAttribute(streetLines, 3));
  const streetMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#cbd5e1'),
    transparent: true,
    opacity: 0.62,
  });
  cityGroup.add(new THREE.LineSegments(streetGeo, streetMat));

  // ── 3. EXPRESSWAY SPLINE ARTERIES + 800 STREAMING LIGHT PACKETS ──
  const arteryCurves = [
    // North-south central avenue fiber/transit artery
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.1, 0.35, 78),
      new THREE.Vector3(-2.0, 0.35, 22),
      new THREE.Vector3(-1.8, 0.35, -18),
      new THREE.Vector3(-2.1, 0.35, -88),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.1, 0.35, -88),
      new THREE.Vector3(2.0, 0.35, -18),
      new THREE.Vector3(1.8, 0.35, 22),
      new THREE.Vector3(2.1, 0.35, 78),
    ]),
    // East-west crossing avenue (westbound)
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-88, 0.38, -2.0),
      new THREE.Vector3(-26, 0.38, -1.8),
      new THREE.Vector3(24, 0.38, -2.0),
      new THREE.Vector3(88, 0.38, -1.8),
    ]),
    // East-west crossing avenue (eastbound, grounded cleanly at street level — no mid-air clipping)
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(88, 0.38, 2.0),
      new THREE.Vector3(24, 0.38, 1.8),
      new THREE.Vector3(-26, 0.38, 2.0),
      new THREE.Vector3(-88, 0.38, 1.8),
    ]),
  ];

  const arteryRibbonLines: number[] = [];
  arteryCurves.forEach((curve, ci) => {
    const pts = curve.getPoints(96);
    const laneOffsets = [-0.9, 0, 0.9];
    for (const lo of laneOffsets) {
      for (let i = 0; i < pts.length - 1; i++) {
        const ox = ci >= 2 ? 0 : lo;
        const oz = ci >= 2 ? lo : 0;
        arteryRibbonLines.push(
          pts[i].x + ox, pts[i].y, pts[i].z + oz,
          pts[i + 1].x + ox, pts[i + 1].y, pts[i + 1].z + oz
        );
      }
    }
  });
  const arteryGeo = new THREE.BufferGeometry();
  arteryGeo.setAttribute('position', new THREE.Float32BufferAttribute(arteryRibbonLines, 3));
  const arteryMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#dbe4f0'),
    transparent: true,
    opacity: 0.72,
  });
  cityGroup.add(new THREE.LineSegments(arteryGeo, arteryMat));

  // Elevated dashed golden optical transit arcs sweeping across the skyline (t04.jpg)
  const arcLines: number[] = [];
  const arcCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-56, 18, 22),
      new THREE.Vector3(-18, 26, -8),
      new THREE.Vector3(24, 22, -26),
      new THREE.Vector3(64, 15, -36),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-34, 14, -46),
      new THREE.Vector3(4, 24, -12),
      new THREE.Vector3(42, 18, 22),
    ]),
  ];
  arcCurves.forEach((curve) => {
    const pts = curve.getPoints(90);
    for (let i = 0; i < pts.length - 1; i += 2) {
      arcLines.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
    }
  });
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcLines, 3));
  const arcMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#fb923c'),
    transparent: true,
    opacity: 0.76,
  });
  cityGroup.add(new THREE.LineSegments(arcGeo, arcMat));

  // Streaming GPU-driven light packets + motion streaks along all 4 splines
  const packetCount = isMobile ? 420 : 840;
  const pktBasePos = new Float32Array(packetCount * 3);
  const pktStreakPos = new Float32Array(packetCount * 6);
  const pktStreakCol = new Float32Array(packetCount * 6);
  const pktColors = new Float32Array(packetCount * 3);
  const pktSizes = new Float32Array(packetCount);
  const pktMeta: { curveIdx: number; t: number; speed: number; laneOffset: number }[] = [];

  const cWhite = new THREE.Color('#f1f5f9');
  const cOrange = new THREE.Color('#fb923c');
  const cCyan = new THREE.Color('#38bdf8');
  const cLightInk = new THREE.Color('#0b0f17');

  for (let i = 0; i < packetCount; i++) {
    const curveIdx = i % arteryCurves.length;
    const t = rng();
    const speed = 0.036 + rng() * 0.062;
    const laneOffset = (rng() - 0.5) * 2.4;
    pktMeta.push({ curveIdx, t, speed, laneOffset });

    const pos = arteryCurves[curveIdx].getPointAt(Math.min(0.999, Math.max(0, t)));
    pktBasePos[i * 3] = pos.x + laneOffset * 0.5;
    pktBasePos[i * 3 + 1] = pos.y + 0.14;
    pktBasePos[i * 3 + 2] = pos.z + laneOffset * 0.5;

    const r = rng();
    const col = r > 0.68 ? cOrange : r > 0.36 ? cCyan : cWhite;
    pktColors[i * 3] = col.r;
    pktColors[i * 3 + 1] = col.g;
    pktColors[i * 3 + 2] = col.b;
    pktSizes[i] = 2.6 + rng() * 3.8;

    pktStreakCol[i * 6] = col.r * 0.2;
    pktStreakCol[i * 6 + 1] = col.g * 0.2;
    pktStreakCol[i * 6 + 2] = col.b * 0.2;
    pktStreakCol[i * 6 + 3] = col.r;
    pktStreakCol[i * 6 + 4] = col.g;
    pktStreakCol[i * 6 + 5] = col.b;
  }

  const pktGeo = new THREE.BufferGeometry();
  pktGeo.setAttribute('position', new THREE.BufferAttribute(pktBasePos, 3));
  pktGeo.setAttribute('aColor', new THREE.BufferAttribute(pktColors, 3));
  pktGeo.setAttribute('aSize', new THREE.BufferAttribute(pktSizes, 1));

  const pktMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uLightMode: { value: 0 },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (74.0 / max(1.0, -mvPos.z)), 2.4, 8.8);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uLightMode;
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = 1.0 - smoothstep(0.0, 0.5, d);
        vec3 col = mix(vColor, mix(vec3(0.76, 0.25, 0.05), vec3(0.01, 0.41, 0.63), vColor.b), uLightMode);
        gl_FragColor = vec4(col, glow * mix(0.98, 0.84, uLightMode));
      }
    `,
  });
  const pktPoints = new THREE.Points(pktGeo, pktMat);
  cityGroup.add(pktPoints);

  const pktStreakGeo = new THREE.BufferGeometry();
  pktStreakGeo.setAttribute('position', new THREE.BufferAttribute(pktStreakPos, 3));
  pktStreakGeo.setAttribute('color', new THREE.BufferAttribute(pktStreakCol, 3));
  const pktStreakMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
  });
  cityGroup.add(new THREE.LineSegments(pktStreakGeo, pktStreakMat));

  // ── 4. 1,800 PLAZA / INTERSECTION PEDESTRIAN & ENDPOINT PARTICLES (t35.jpg) ──
  const crowdCount = isMobile ? 900 : 1800;
  const crowdPos = new Float32Array(crowdCount * 3);
  const crowdSeed = new Float32Array(crowdCount);
  for (let i = 0; i < crowdCount; i++) {
    // Cluster tightly around central intersection (0,0,0) and along both avenues
    const r = rng();
    if (r < 0.56) {
      crowdPos[i * 3] = (rng() - 0.5) * 14.8;
      crowdPos[i * 3 + 2] = (rng() - 0.5) * 14.8;
    } else if (r < 0.78) {
      crowdPos[i * 3] = (rng() - 0.5) * 10.2;
      crowdPos[i * 3 + 2] = (rng() - 0.5) * 78.0;
    } else {
      crowdPos[i * 3] = (rng() - 0.5) * 78.0;
      crowdPos[i * 3 + 2] = (rng() - 0.5) * 10.2;
    }
    crowdPos[i * 3 + 1] = 0.24 + rng() * 0.45;
    crowdSeed[i] = rng() * Math.PI * 2;
  }
  const crowdGeo = new THREE.BufferGeometry();
  crowdGeo.setAttribute('position', new THREE.BufferAttribute(crowdPos, 3));
  crowdGeo.setAttribute('aSeed', new THREE.BufferAttribute(crowdSeed, 1));
  const crowdMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uLightMode: { value: 0 },
    },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      varying float vBright;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.65 + aSeed) * 0.34;
        p.z += cos(uTime * 0.58 + aSeed * 1.3) * 0.34;
        vBright = 0.58 + 0.42 * sin(uTime * 1.8 + aSeed * 2.1);
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(2.8 * (48.0 / max(2.0, -mvPos.z)), 2.0, 5.8);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uLightMode;
      varying float vBright;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        vec3 col = mix(vec3(0.95, 0.97, 0.99), vec3(0.08, 0.12, 0.20), uLightMode);
        gl_FragColor = vec4(col, (1.0 - smoothstep(0.0, 0.5, d)) * vBright * 0.95);
      }
    `,
  });
  cityGroup.add(new THREE.Points(crowdGeo, crowdMat));

  // ── 5. EXPANDING RADAR SHOCKWAVE & 3D TARGET CAGE (t35.jpg) ──
  const radarGeo = new THREE.PlaneGeometry(38, 38);
  const radarMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPulseStart: { value: 0 },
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
      uniform float uPulseStart;
      uniform float uLightMode;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float dist = length(p);
        // Razor-crisp sweeping ring with faint thin halo (t35.jpg)
        float cyc = fract((uTime - uPulseStart) * 0.34);
        float radius = mix(0.24, 0.88, cyc);
        float crispRing = smoothstep(0.032, 0.0, abs(dist - radius)) * (1.0 - cyc * 0.55);
        float softHalo = smoothstep(0.11, 0.0, abs(dist - radius)) * (1.0 - cyc * 0.65) * 0.26;
        float innerRef = smoothstep(0.012, 0.0, abs(dist - 0.42)) * 0.35;

        // Sharp 1px tactical orange perimeter frame around crossing
        float boxDist = max(abs(p.x), abs(p.y));
        float boxLine = smoothstep(0.009, 0.0, abs(boxDist - 0.48)) * 0.96;

        vec3 amber = mix(vec3(0.98, 0.57, 0.24), vec3(0.76, 0.25, 0.05), uLightMode);
        vec3 white = mix(vec3(0.95, 0.97, 0.99), vec3(0.07, 0.10, 0.16), uLightMode);

        vec3 col = mix(white, amber, clamp(boxLine + softHalo * 1.1, 0.0, 1.0));
        float alpha = clamp(crispRing * 0.92 + softHalo + boxLine * 0.88 + innerRef, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const radarMesh = new THREE.Mesh(radarGeo, radarMat);
  radarMesh.rotation.x = -Math.PI / 2;
  radarMesh.position.set(0, 0.32, 0);
  cityGroup.add(radarMesh);

  // Target wireframe cages marking the active sector
  const cageGeo = new THREE.BufferGeometry();
  const cageLines: number[] = [];
  appendCage(cageLines, new THREE.Vector3(0, 0, 0), 14, 22, 14);
  cageGeo.setAttribute('position', new THREE.Float32BufferAttribute(cageLines, 3));
  const cageMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#fb923c'),
    transparent: true,
    opacity: 0.82,
  });
  const targetCage = new THREE.LineSegments(cageGeo, cageMat);
  targetCage.position.set(SECTORS[0].targetPos.x, 12, SECTORS[0].targetPos.z);
  cityGroup.add(targetCage);

  // ── 6. SUB-SURFACE UNDERGROUND INFRASTRUCTURE VAULT (t20.jpg / 00:40.000) ──
  const subLines: number[] = [];
  const subSolid: number[] = [];
  const vaultY = -14;
  const vaultH = 8.5;
  const vaultW = 14;

  // Floor & ceiling perspective grids running z = +34 to -78 (t20.jpg)
  for (let z = 34; z >= -78; z -= 3) {
    subLines.push(-vaultW / 2, vaultY, z, vaultW / 2, vaultY, z);
    if (z % 6 === 0) {
      subLines.push(-vaultW / 2, vaultY + vaultH, z, vaultW / 2, vaultY + vaultH, z);
    }
  }
  for (let x = -vaultW / 2; x <= vaultW / 2; x += 2.8) {
    subLines.push(x, vaultY, 34, x, vaultY, -78);
    subLines.push(x, vaultY + vaultH, 34, x, vaultY + vaultH, -78);
  }
  // Rhythmic structural columns & recessed overhead coffer ceiling panels
  const subStripLines: number[] = [];
  for (let z = 24; z >= -72; z -= 12) {
    appendBoxTriangles(subSolid, -vaultW / 2 + 1.0, vaultY, z, 1.35, vaultH, 1.35);
    appendBoxEdges(subLines, -vaultW / 2 + 1.0, vaultY, z, 1.35, vaultH, 1.35, false);
    appendBoxTriangles(subSolid, vaultW / 2 - 1.0, vaultY, z, 1.35, vaultH, 1.35);
    appendBoxEdges(subLines, vaultW / 2 - 1.0, vaultY, z, 1.35, vaultH, 1.35, false);
    subLines.push(-vaultW / 2, vaultY + vaultH - 0.8, z, vaultW / 2, vaultY + vaultH - 0.8, z);
    // Overhead linear LED light strips running along ceiling
    subStripLines.push(-3.6, vaultY + vaultH - 0.15, z + 4, -3.6, vaultY + vaultH - 0.15, z - 4);
    subStripLines.push(3.6, vaultY + vaultH - 0.15, z + 4, 3.6, vaultY + vaultH - 0.15, z - 4);
  }
  // Subtle concrete wall panel banding lines along corridor walls (t20.jpg)
  for (let wy = vaultY + 1.4; wy < vaultY + vaultH; wy += 1.8) {
    subLines.push(-vaultW / 2, wy, 34, -vaultW / 2, wy, -78);
    subLines.push(vaultW / 2, wy, 34, vaultW / 2, wy, -78);
  }

  // 3 spaced orange underground node cages set deep enough to never clip the camera
  const subCageLines: number[] = [];
  [-18, -38, -58].forEach((cz, idx) => {
    const cx = idx % 2 === 0 ? -2.6 : 2.6;
    appendCage(subCageLines, new THREE.Vector3(cx, vaultY + 2.8, cz), 2.8, 4.0, 2.2);
  });

  const subSolidGeo = new THREE.BufferGeometry();
  subSolidGeo.setAttribute('position', new THREE.Float32BufferAttribute(subSolid, 3));
  const subSolidMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#131b29') });
  subsurfaceGroup.add(new THREE.Mesh(subSolidGeo, subSolidMat));

  // Subtle floor & ceiling concrete slab fills for rich architectural depth
  const subSlabGeo = new THREE.PlaneGeometry(vaultW, 114);
  const subSlabMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#101724'), side: THREE.DoubleSide });
  const subFloor = new THREE.Mesh(subSlabGeo, subSlabMat);
  subFloor.rotation.x = -Math.PI / 2;
  subFloor.position.set(0, vaultY - 0.05, -22);
  subsurfaceGroup.add(subFloor);
  const subCeil = new THREE.Mesh(subSlabGeo, subSlabMat);
  subCeil.rotation.x = Math.PI / 2;
  subCeil.position.set(0, vaultY + vaultH + 0.05, -22);
  subsurfaceGroup.add(subCeil);

  const subLineGeo = new THREE.BufferGeometry();
  subLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(subLines, 3));
  const subLineMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#e2e8f0'),
    transparent: true,
    opacity: 0.78,
  });
  subsurfaceGroup.add(new THREE.LineSegments(subLineGeo, subLineMat));

  const subStripGeo = new THREE.BufferGeometry();
  subStripGeo.setAttribute('position', new THREE.Float32BufferAttribute(subStripLines, 3));
  const subStripMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#38bdf8'),
    transparent: true,
    opacity: 0.85,
  });
  subsurfaceGroup.add(new THREE.LineSegments(subStripGeo, subStripMat));

  const subCageGeo = new THREE.BufferGeometry();
  subCageGeo.setAttribute('position', new THREE.Float32BufferAttribute(subCageLines, 3));
  const subCageMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#fb923c'),
    transparent: true,
    opacity: 0.9,
  });
  subsurfaceGroup.add(new THREE.LineSegments(subCageGeo, subCageMat));

  // Center luminous walkway fiber rails underground
  const subSpineGeo = new THREE.BufferGeometry();
  subSpineGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-0.4, vaultY + 0.08, 34, -0.4, vaultY + 0.08, -78, 0.4, vaultY + 0.08, 34, 0.4, vaultY + 0.08, -78], 3)
  );
  subsurfaceGroup.add(new THREE.LineSegments(subSpineGeo, subCageMat));

  // ── 7. STATE, THEME & CAMERA DIRECTOR ──
  let isLight = !document.documentElement.classList.contains('dark');
  let stageTarget = 0;
  let smoothStage = 0;
  let activeBay = 0;
  let mouseX = 0;
  let mouseY = 0;
  let bootDone = reducedMotion;
  let bootStart = performance.now();
  let flightActive = false;
  let flightTime = 0;
  let flightSeekOverride: number | null = null;
  let lastNow = performance.now();
  let frameCount = 0;
  let destroyed = false;
  let rafId = 0;
  let pulseStartTime = 0;

  function applyTheme() {
    isLight = !document.documentElement.classList.contains('dark');
    const bg = isLight ? lightBg : darkBg;
    scene.background = bg.clone();
    fog.color.copy(bg);
    solidMat.color.set(isLight ? '#e8edf5' : '#06080d');
    groundMat.color.set(isLight ? '#edf2f7' : '#070a10');
    edgeMat.uniforms.uColor.value.set(isLight ? '#0b0f17' : '#eef4fc');
    edgeMat.uniforms.uFogColor.value.copy(bg);
    edgeMat.uniforms.uOpacity.value = isLight ? 0.78 : 0.88;
    accentEdgeMat.color.set(isLight ? '#c2410c' : '#fb923c');
    arcMat.color.set(isLight ? '#c2410c' : '#fb923c');
    streetMat.color.set(isLight ? '#475569' : '#cbd5e1');
    streetMat.opacity = isLight ? 0.56 : 0.62;
    arteryMat.color.set(isLight ? '#1e293b' : '#dbe4f0');
    pktStreakMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    pktMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    pktMat.uniforms.uLightMode.value = isLight ? 1 : 0;
    crowdMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    crowdMat.uniforms.uLightMode.value = isLight ? 1 : 0;
    radarMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    radarMat.uniforms.uLightMode.value = isLight ? 1 : 0;
    cageMat.color.set(isLight ? '#c2410c' : '#fb923c');
    subSolidMat.color.set(isLight ? '#e2e8f0' : '#131b29');
    subSlabMat.color.set(isLight ? '#edf2f7' : '#101724');
    subLineMat.color.set(isLight ? '#1e293b' : '#e2e8f0');
    subStripMat.color.set(isLight ? '#0284c7' : '#38bdf8');
    subCageMat.color.set(isLight ? '#c2410c' : '#fb923c');
    void cLightInk;
  }

  const themeObs = new MutationObserver(() => {
    applyTheme();
    if (reducedMotion) renderStep(0, 0);
  });
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  function resize() {
    const w = Math.max(1, canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (reducedMotion) renderStep(0, 0);
  }
  window.addEventListener('resize', resize);

  const onMouseMove = (e: MouseEvent) => {
    if (isTouch || reducedMotion || flightActive) return;
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  document.addEventListener('mousemove', onMouseMove, { passive: true });

  // Scroll stage camera keyframes
  const scrollPos = [
    new THREE.Vector3(-2, 46, 62),    // 0: Hero aerial skyline (open canyon vista)
    new THREE.Vector3(0, 4.4, 38),    // 1: Street canyon dive (t08.jpg)
    new THREE.Vector3(2, 48, 16),     // 2: Overhead radar sweep (t35.jpg)
    new THREE.Vector3(0, -10.0, 26),  // 3: Sub-surface vault (t20.jpg)
    new THREE.Vector3(2, 12, 6),      // 4: Low-angle HQ tower lock (open avenue sightline)
  ];
  const scrollLook = [
    new THREE.Vector3(0, 6, -18),
    new THREE.Vector3(0, 5.2, -46),
    new THREE.Vector3(0, 0, -4),
    new THREE.Vector3(0, -10.5, -52),
    new THREE.Vector3(15.6, 36, -16),
  ];
  const scrollFov = [46, 58, 48, 55, 50];
  const scrollRoll = [0, -2.4, 0, 0, 1.2];

  // 20-second 5-shot Cinema Flight Director timeline (mirudake.ai reel sequence)
  const cinemaShots = [
    {
      start: 0,
      end: 4.2,
      mode: 'TRACE',
      sector: 0,
      p0: new THREE.Vector3(-2, 50, 66),
      p1: new THREE.Vector3(0, 36, 40),
      l0: new THREE.Vector3(0, 5, -18),
      l1: new THREE.Vector3(0, 4, -22),
      fov0: 46,
      fov1: 48,
      roll0: -1.1,
      roll1: 0.4,
      rx: 'Los Angeles, mapped as one connected optical stack: UniFi networks, AI agents, and custom software.',
    },
    {
      start: 4.2,
      end: 8.6,
      mode: 'CANYON',
      sector: 1,
      p0: new THREE.Vector3(0, 5.2, 42),
      p1: new THREE.Vector3(0, 4.0, -24),
      l0: new THREE.Vector3(0, 6.2, -46),
      l1: new THREE.Vector3(0, 5.5, -76),
      fov0: 56,
      fov1: 62,
      roll0: -2.4,
      roll1: 1.8,
      rx: 'Running the backbone avenue. Every switch, access point, and API route engineered for zero guesswork.',
    },
    {
      start: 8.6,
      end: 13.0,
      mode: 'SWEEP',
      sector: 1,
      p0: new THREE.Vector3(4, 48, 16),
      p1: new THREE.Vector3(1, 34, 6),
      l0: new THREE.Vector3(0, 0, -2),
      l1: new THREE.Vector3(0, 0, -2),
      fov0: 48,
      fov1: 44,
      roll0: 0,
      roll1: 0,
      rx: 'Match. All four layers converging across one radar-verified operational matrix.',
    },
    {
      start: 13.0,
      end: 16.8,
      mode: 'SUB-SURFACE',
      sector: 3,
      p0: new THREE.Vector3(0, -10.2, 26),
      p1: new THREE.Vector3(0, -10.4, -4),
      l0: new THREE.Vector3(0, -10.8, -56),
      l1: new THREE.Vector3(0, -10.8, -76),
      fov0: 56,
      fov1: 54,
      roll0: 0,
      roll1: -0.9,
      rx: 'Below the surface: automated 3-2-1 backups, least-privilege SSO, and continuous uptime probes.',
    },
    {
      start: 16.8,
      end: 20.0,
      mode: 'LOCK',
      sector: 1,
      p0: new THREE.Vector3(1.5, 11, 8),
      p1: new THREE.Vector3(3.0, 15, -2),
      l0: new THREE.Vector3(15.6, 33, -16),
      l1: new THREE.Vector3(15.6, 36, -16),
      fov0: 54,
      fov1: 48,
      roll0: 1.0,
      roll1: 0,
      rx: 'One direct engineer in Los Angeles, from physical fiber trunk to production software.',
    },
  ];

  const tmpVec = new THREE.Vector3();
  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  const curLook = scrollLook[0].clone();
  const projVec = new THREE.Vector3();

  const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function renderStep(elapsedSec: number, dtSec: number) {
    frameCount++;

    // Update GPU light packets & motion streaks along expressway splines
    const safeDt = Math.max(0, Math.min(0.05, Number.isFinite(dtSec) ? dtSec : 0));
    if (!reducedMotion) {
      const posAttr = pktGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const streakAttr = pktStreakGeo.getAttribute('position') as THREE.BufferAttribute;
      const sArr = streakAttr.array as Float32Array;
      for (let i = 0; i < packetCount; i++) {
        const m = pktMeta[i];
        m.t = (((m.t + m.speed * safeDt) % 1.0) + 1.0) % 1.0;
        const tHead = Math.min(0.999, Math.max(0, m.t));
        const tTail = Math.max(0, tHead - 0.032);
        const curve = arteryCurves[m.curveIdx];
        const p = curve.getPointAt(tHead);
        const pTail = curve.getPointAt(tTail);
        if (!p || !pTail) continue;
        const ox = m.laneOffset * 0.5;
        arr[i * 3] = p.x + ox;
        arr[i * 3 + 1] = p.y + 0.14;
        arr[i * 3 + 2] = p.z + ox;

        sArr[i * 6] = pTail.x + ox;
        sArr[i * 6 + 1] = pTail.y + 0.14;
        sArr[i * 6 + 2] = pTail.z + ox;
        sArr[i * 6 + 3] = p.x + ox;
        sArr[i * 6 + 4] = p.y + 0.14;
        sArr[i * 6 + 5] = p.z + ox;
      }
      posAttr.needsUpdate = true;
      streakAttr.needsUpdate = true;
    }

    crowdMat.uniforms.uTime.value = elapsedSec;
    radarMat.uniforms.uTime.value = elapsedSec;
    edgeMat.uniforms.uTime.value = elapsedSec;

    let modeLabel = 'TRACE';
    let rollDeg = 0;
    let fovDeg = 48;
    let activeSectorIdx = activeBay >= 0 ? activeBay : 1;
    let rxCaption = '';
    let shotIndex = 0;
    let resyncAmount = 0;
    let flightProgress = 0;

    if (flightActive) {
      const t = flightSeekOverride !== null ? flightSeekOverride % CINEMA_DURATION : flightTime % CINEMA_DURATION;
      flightProgress = t / CINEMA_DURATION;
      const shot =
        cinemaShots.find((s) => t >= s.start && t < s.end) || cinemaShots[cinemaShots.length - 1];
      shotIndex = cinemaShots.indexOf(shot);
      const localT = easeInOut(Math.max(0, Math.min(1, (t - shot.start) / (shot.end - shot.start))));

      // Brief crisp chromatic RESYNC glitch pulse on each shot cut (t25.jpg)
      const sinceCut = t - shot.start;
      if (sinceCut < 0.24 && !reducedMotion) {
        resyncAmount = 1.0 - sinceCut / 0.24;
      }

      modeLabel = resyncAmount > 0.25 ? 'RESYNC' : shot.mode;
      activeSectorIdx = shot.sector;
      rxCaption = shot.rx;

      tmpPos.lerpVectors(shot.p0, shot.p1, localT);
      tmpLook.lerpVectors(shot.l0, shot.l1, localT);
      fovDeg = shot.fov0 + (shot.fov1 - shot.fov0) * localT;
      rollDeg = shot.roll0 + (shot.roll1 - shot.roll0) * localT;

      // Pull back radar sweep framing on portrait mobile screens so ring & square fit cleanly
      if (shot.mode === 'SWEEP' && camera.aspect < 1) {
        tmpPos.y *= 1.48;
        tmpPos.z *= 1.35;
        fovDeg += 14;
      }

      camera.position.copy(tmpPos);
      curLook.copy(tmpLook);
      if (shot.mode === 'SWEEP') {
        radarMesh.position.set(0, 0.34, 0);
      } else {
        radarMesh.position.set(SECTORS[activeSectorIdx].targetPos.x, 0.34, SECTORS[activeSectorIdx].targetPos.z);
      }
    } else if (!bootDone && !reducedMotion) {
      // Opening aerial dive from altitude down into Stage 0 skyline
      const bt = Math.min(1, (performance.now() - bootStart) / 2800);
      const e = 1 - Math.pow(1 - bt, 3);
      tmpPos.lerpVectors(new THREE.Vector3(34, 86, 78), scrollPos[0], e);
      tmpLook.lerpVectors(new THREE.Vector3(0, 0, -10), scrollLook[0], e);
      fovDeg = 42 + 4 * e;
      rollDeg = (1 - e) * -3.5;
      modeLabel = bt < 0.72 ? 'RESYNC' : 'TRACE';
      resyncAmount = bt < 0.28 ? (0.28 - bt) * 1.4 : 0;
      camera.position.copy(tmpPos);
      curLook.copy(tmpLook);
    } else {
      smoothStage += (stageTarget - smoothStage) * (reducedMotion ? 1 : 0.08);
      const s = Math.max(0, Math.min(4, smoothStage));
      const idx = Math.min(3, Math.floor(s));
      const f = easeInOut(s - idx);

      tmpPos.lerpVectors(scrollPos[idx], scrollPos[idx + 1], f);
      tmpLook.lerpVectors(scrollLook[idx], scrollLook[idx + 1], f);
      fovDeg = scrollFov[idx] + (scrollFov[idx + 1] - scrollFov[idx]) * f;
      rollDeg = scrollRoll[idx] + (scrollRoll[idx + 1] - scrollRoll[idx]) * f;

      // Subtle sector focus pan while inspecting StackPatchbay around Stage 2
      if (Math.abs(s - 2.0) < 0.55 && activeBay >= 0) {
        const sec = SECTORS[activeBay];
        tmpVec.set(sec.hoverCam.x, sec.hoverCam.y, sec.hoverCam.z);
        const w = 1 - Math.abs(s - 2.0) / 0.55;
        tmpPos.lerp(tmpVec, w * 0.42);
        tmpLook.lerp(sec.targetPos.clone().setY(4), w * 0.45);
      }

      if (isMobile) {
        tmpPos.z += 12;
        tmpPos.y += 4;
      }

      tmpPos.x += mouseX * 2.2;
      tmpPos.y -= mouseY * 1.2;

      if (reducedMotion) {
        camera.position.copy(tmpPos);
        curLook.copy(tmpLook);
      } else {
        camera.position.lerp(tmpPos, 0.1);
        curLook.lerp(tmpLook, 0.1);
      }

      modeLabel = s < 0.65 ? 'TRACE' : s < 1.55 ? 'CANYON' : s < 2.55 ? 'SWEEP' : s < 3.45 ? 'SUB-SURFACE' : 'LOCK';
      radarMesh.position.set(
        Math.abs(s - 2.0) < 0.45 && activeBay === -1 ? 0 : SECTORS[activeSectorIdx].targetPos.x,
        0.34,
        Math.abs(s - 2.0) < 0.45 && activeBay === -1 ? 0 : SECTORS[activeSectorIdx].targetPos.z
      );
    }

    // Apply optics + bank roll
    camera.fov = fovDeg;
    camera.updateProjectionMatrix();
    camera.lookAt(curLook);
    camera.rotateZ((rollDeg * Math.PI) / 180);

    // Seamless cross-fade surface ground when descending below street level
    const isSubsurface = camera.position.y < 1.2;
    const targetGroundOp = isSubsurface ? 0.08 : 0.96;
    groundMat.opacity += (targetGroundOp - groundMat.opacity) * 0.15;
    cityGroup.visible = camera.position.y > -4.5;
    subsurfaceGroup.visible = camera.position.y < 4.5;

    edgeMat.uniforms.uResync.value = resyncAmount;

    // Position 3D target wireframe cage on active sector
    const activeSec = SECTORS[activeSectorIdx];
    targetCage.position.set(activeSec.targetPos.x, activeSec.targetPos.y, activeSec.targetPos.z);
    targetCage.rotation.y = elapsedSec * 0.25;

    renderer.render(scene, camera);

    // Compute live telemetry + 3D-to-2D projected screen coordinates anchored to real landmarks
    const targetWorld = isSubsurface
      ? new THREE.Vector3(0, -11.0, camera.position.z - 22)
      : modeLabel === 'LOCK'
        ? new THREE.Vector3(hqX - 0.4, 39.4, hqZ + 4.02)
        : modeLabel === 'TRACE' || modeLabel === 'RESYNC'
          ? new THREE.Vector3(0, 2.0, 0)
          : activeSec.targetPos.clone().setY(activeSec.targetPos.y + 6);
    projVec.copy(targetWorld).project(camera);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const sx = (projVec.x * 0.5 + 0.5) * w;
    const sy = (-projVec.y * 0.5 + 0.5) * h;
    const safeRight = w > 768 ? 340 : 40;
    const safeTop = w > 768 ? 168 : 110;
    const safeBot = w > 768 ? 148 : 190;
    const visible =
      modeLabel !== 'CANYON' &&
      projVec.z >= -1 &&
      projVec.z <= 1 &&
      sx > 60 &&
      sx < w - safeRight &&
      sy > safeTop &&
      sy < h - safeBot;

    const dirX = curLook.x - camera.position.x;
    const dirZ = curLook.z - camera.position.z;
    const dirY = curLook.y - camera.position.y;
    const headingDeg = ((Math.atan2(dirX, -dirZ) * 180) / Math.PI + 360) % 360;
    const pitchDeg = (Math.atan2(dirY, Math.hypot(dirX, dirZ)) * 180) / Math.PI;

    // Map world Y meters to dramatic realistic scale (0..+400m or -014m underground)
    const altMeters = isSubsurface ? (camera.position.y - 0.5) * 1.15 : Math.max(2.4, camera.position.y * 5.2);

    const sectorStates: ('SCAN' | 'CLEAR' | 'MATCH' | 'PEND')[] = SECTORS.map((_, idx) => {
      if (modeLabel === 'SWEEP' || modeLabel === 'LOCK' || activeBay === -1) {
        return idx === activeSectorIdx || activeBay === -1 ? 'MATCH' : 'CLEAR';
      }
      if (idx === activeSectorIdx) return 'SCAN';
      return idx < activeSectorIdx ? 'CLEAR' : 'PEND';
    });

    onTelemetry({
      mode: modeLabel,
      traceId: 'CAI-0360',
      targetCode: activeSec.code,
      targetLabel: activeSec.label,
      targetCoords: activeSec.coords,
      altMeters,
      isSubsurface,
      headingDeg,
      fovDeg,
      rollDeg,
      pitchDeg,
      frameCount,
      activeSector: activeBay === -1 ? -1 : activeSectorIdx,
      sectorStates,
      screenTarget: { x: sx, y: sy, visible },
      rxCaption,
      shotIndex,
      resyncActive: resyncAmount > 0.2,
      flightActive,
      flightProgress,
    });
  }

  applyTheme();
  resize();

  const t0 = performance.now();
  function loop(now: number) {
    if (destroyed) return;
    const dt = Math.max(0, Math.min(0.05, (now - lastNow) * 0.001));
    lastNow = now;
    if (!document.hidden) {
      if (flightActive && flightSeekOverride === null && !reducedMotion) {
        flightTime += dt;
      }
      renderStep((now - t0) * 0.001, dt);
    }
    rafId = requestAnimationFrame(loop);
  }

  if (reducedMotion) {
    renderStep(0, 0);
  } else {
    rafId = requestAnimationFrame(loop);
  }

  const onVis = () => {
    if (!document.hidden) lastNow = performance.now();
  };
  document.addEventListener('visibilitychange', onVis);

  (window as any).__craftaiCityReady = true;
  window.dispatchEvent(new CustomEvent('craftai:city-ready'));

  return {
    setStageTarget: (stage: number) => {
      stageTarget = Math.max(0, Math.min(4, stage));
      if (reducedMotion) renderStep(0, 0);
    },
    setActiveBay: (bayIndex: number) => {
      activeBay = bayIndex;
      pulseStartTime = (performance.now() - t0) * 0.001;
      radarMat.uniforms.uPulseStart.value = pulseStartTime;
      if (reducedMotion) renderStep(0, 0);
    },
    setFlightDemo: (active: boolean, initialTimeSec?: number) => {
      flightActive = active;
      flightSeekOverride = typeof initialTimeSec === 'number' ? initialTimeSec : null;
      if (active) {
        flightTime = typeof initialTimeSec === 'number' ? initialTimeSec : 0;
        pulseStartTime = (performance.now() - t0) * 0.001;
        radarMat.uniforms.uPulseStart.value = pulseStartTime;
      }
      renderStep((performance.now() - t0) * 0.001, 0.016);
    },
    finishBootDive: () => {
      bootDone = true;
      pulseStartTime = (performance.now() - t0) * 0.001;
      radarMat.uniforms.uPulseStart.value = pulseStartTime;
    },
    seekFlightTime: (sec: number) => {
      flightSeekOverride = sec;
      flightTime = sec;
      renderStep(sec, 0.016);
    },
    destroy: () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('visibilitychange', onVis);
      themeObs.disconnect();
      renderer.dispose();
    },
  };
}
