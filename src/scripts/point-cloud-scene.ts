import * as THREE from 'three';

export interface PointTelemetry {
  mode: string;
  traceId: string;
  stageLabel: string;
  frameCount: number;
  activeStage: number; // 0 (BLDG), 1 (RACK), 2 (PORT), 3 (ORB)
  rxCaption: string;
  shotIndex: number; // 0..3
  scaleText: string;
  flightActive: boolean;
  flightProgress: number; // 0..1
}

export interface PointCloudHandle {
  setStageTarget: (stage: number) => void;
  setBootProgress: (p01: number) => void;
  setActiveBay: (bayIndex: number) => void;
  setFlightDemo: (active: boolean, initialTimeSec?: number) => void;
  finishBootDive: () => void;
  seekFlightTime: (sec: number) => void;
  destroy: () => void;
}

export interface PointCloudOptions {
  loopFlight?: boolean;
  onFlightComplete?: () => void;
}

interface Pt {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  s: number;
}

const CINEMA_DURATION = 5.2; // 4 x 1.3s wall-clock seconds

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

function hexRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

// Moody Notch / sur.render monochrome + molten ember laser palette (tinted neutrals only)
const COL_IVORY = hexRgb('#f1f4f9');
const COL_SILVER = hexRgb('#b8c2cf');
const COL_MIST = hexRgb('#94a3b8');
const COL_ASH = hexRgb('#687385');
const COL_CHARCOAL = hexRgb('#252b38');
const COL_HOT = hexRgb('#fed7aa');
const COL_EMBER = hexRgb('#fb923c');
const COL_CRIMSON = hexRgb('#ea580c');

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function gauss(rng: () => number): number {
  const u = Math.max(1e-6, rng());
  const v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function pushPt(
  arr: Pt[],
  x: number,
  y: number,
  z: number,
  col: [number, number, number],
  s = 1.0
) {
  arr.push({ x, y, z, r: col[0], g: col[1], b: col[2], s });
}

function pushLinePts(
  arr: Pt[],
  x0: number, y0: number, z0: number,
  x1: number, y1: number, z1: number,
  steps: number,
  col: [number, number, number],
  s = 1.0,
  jitter = 0,
  rng?: () => number
) {
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    const jx = jitter && rng ? (rng() - 0.5) * jitter : 0;
    const jy = jitter && rng ? (rng() - 0.5) * jitter : 0;
    const jz = jitter && rng ? (rng() - 0.5) * jitter : 0;
    pushPt(arr, x0 + (x1 - x0) * t + jx, y0 + (y1 - y0) * t + jy, z0 + (z1 - z0) * t + jz, col, s);
  }
}

function pushRectLoopPts(
  arr: Pt[],
  cx: number, cy: number, cz: number,
  w: number, h: number,
  sx: number, sy: number,
  col: [number, number, number],
  s = 1.0
) {
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const y0 = cy - h / 2, y1 = cy + h / 2;
  pushLinePts(arr, x0, y0, cz, x1, y0, cz, sx, col, s);
  pushLinePts(arr, x1, y0, cz, x1, y1, cz, sy, col, s);
  pushLinePts(arr, x1, y1, cz, x0, y1, cz, sx, col, s);
  pushLinePts(arr, x0, y1, cz, x0, y0, cz, sy, col, s);
}

function pushBoxEdgePts(
  arr: Pt[],
  cx: number, cy: number, cz: number,
  w: number, h: number, d: number,
  steps: number,
  col: [number, number, number],
  s = 1.0
) {
  const x0 = cx - w / 2, x1 = cx + w / 2;
  const y0 = cy - h / 2, y1 = cy + h / 2;
  const z0 = cz - d / 2, z1 = cz + d / 2;
  for (const y of [y0, y1]) {
    pushLinePts(arr, x0, y, z0, x1, y, z0, steps, col, s);
    pushLinePts(arr, x1, y, z0, x1, y, z1, steps, col, s);
    pushLinePts(arr, x1, y, z1, x0, y, z1, steps, col, s);
    pushLinePts(arr, x0, y, z1, x0, y, z0, steps, col, s);
  }
  for (const x of [x0, x1]) {
    for (const z of [z0, z1]) {
      pushLinePts(arr, x, y0, z, x, y1, z, steps, col, s);
    }
  }
}

function fillToCount(pts: Pt[], targetCount: number, rng: () => number, preserveOrder = false): Pt[] {
  let ordered = pts;
  if (!preserveOrder) {
    const hot: Pt[] = [];
    const rest: Pt[] = [];
    for (const p of pts) {
      if (p.r - p.b > 0.25) hot.push(p);
      else rest.push(p);
    }
    rest.sort((a, b) => a.y - b.y || a.z - b.z);
    ordered = rest.concat(hot);
  }

  if (ordered.length >= targetCount) {
    const out: Pt[] = [];
    const stride = ordered.length / targetCount;
    for (let i = 0; i < targetCount; i++) {
      out.push(ordered[Math.min(ordered.length - 1, Math.floor(i * stride))]);
    }
    return out;
  }

  const out = ordered.slice();
  const baseLen = Math.max(1, ordered.length);
  while (out.length < targetCount) {
    const src = ordered[Math.floor(rng() * baseLen)];
    out.push({
      x: src.x + (rng() - 0.5) * 0.14,
      y: src.y + (rng() - 0.5) * 0.14,
      z: src.z + (rng() - 0.5) * 0.14,
      r: src.r,
      g: src.g,
      b: src.b,
      s: src.s * (0.72 + rng() * 0.42),
    });
  }
  return out;
}

// ── STAGE 0: VOLUMETRIC COMMERCIAL BUILDING (sur.render DehgxUQg9Xe splat style) ──
function buildBuildingCloud(targetCount: number, rng: () => number): Pt[] {
  const pts: Pt[] = [];
  const tw = 7.4, th = 16.4, td = 6.8;
  const tx = -0.3, ty = 0.2, tz = 0;
  const x0 = tx - tw / 2, x1 = tx + tw / 2;
  const y0 = ty - th / 2, y1 = ty + th / 2;
  const z0 = tz - td / 2, z1 = tz + td / 2;

  pushBoxEdgePts(pts, tx, ty, tz, tw, th, td, 70, COL_IVORY, 1.35);

  // 16 dense floor-slab ledges with moody lighting gradient + glowing server floor (f=10)
  for (let f = 1; f < 16; f++) {
    const fy = y0 + (f / 16) * th;
    const isServer = f === 10;
    const hNorm = f / 16;
    const col = isServer ? COL_EMBER : mixRgb(COL_ASH, COL_IVORY, hNorm * 0.85);
    const sz = isServer ? 1.65 : 1.02;
    const st = isServer ? 72 : 44;
    pushLinePts(pts, x0, fy, z1, x1, fy, z1, st, col, sz, 0.04, rng);
    pushLinePts(pts, x1, fy, z1, x1, fy, z0, st, col, sz, 0.04, rng);
    pushLinePts(pts, x1, fy, z0, x0, fy, z0, st, mixRgb(COL_CHARCOAL, col, 0.55), sz * 0.85);
    pushLinePts(pts, x0, fy, z0, x0, fy, z1, st, mixRgb(COL_CHARCOAL, col, 0.65), sz * 0.85);
    if (isServer) {
      // Illuminated server room interior volume
      for (let i = 0; i < 1600; i++) {
        const sx = x0 + 0.3 + rng() * (tw - 0.6);
        const szp = z0 + 0.3 + rng() * (td - 0.6);
        const sy = fy + rng() * 0.9;
        const core = Math.hypot(sx - tx, szp - tz);
        pushPt(pts, sx, sy, szp, core < 2.2 ? COL_HOT : COL_EMBER, 1.05 + rng() * 0.35);
      }
    }
  }

  // Vertical curtain-wall mullions
  for (let i = 1; i < 10; i++) {
    const mx = x0 + (i / 10) * tw;
    const mz = z0 + (i / 10) * td;
    pushLinePts(pts, mx, y0, z1, mx, y1, z1, 56, COL_SILVER, 0.9, 0.03, rng);
    pushLinePts(pts, x1, y0, mz, x1, y1, mz, 56, COL_SILVER, 0.88, 0.03, rng);
    pushLinePts(pts, mx, y0, z0, mx, y1, z0, 40, COL_ASH, 0.72, 0.03, rng);
    pushLinePts(pts, x0, y0, mz, x0, y1, mz, 40, COL_ASH, 0.72, 0.03, rng);
  }

  // West cantilevered podium wing
  const pw = 4.0, ph = 6.2, pd = 6.4;
  pushBoxEdgePts(pts, -5.9, -4.9, 0.4, pw, ph, pd, 42, COL_SILVER, 1.15);
  for (let i = 0; i < 4200; i++) {
    const face = Math.floor(rng() * 3);
    const fy = -8.0 + rng() * ph;
    let x = -7.9, z = -2.8 + rng() * pd;
    if (face === 0) { x = -7.9 + rng() * pw; z = 3.6; }
    else if (face === 1) { x = -7.9 + rng() * pw; z = -2.8; }
    const c = mixRgb(COL_CHARCOAL, COL_SILVER, ((fy + 8.0) / ph) * 0.78);
    pushPt(pts, x, fy, z, c, 0.82 + rng() * 0.25);
  }

  // Rooftop penthouse + twin spires
  pushBoxEdgePts(pts, -0.3, 9.5, 0, 4.4, 2.2, 3.8, 30, COL_IVORY, 1.2);
  pushLinePts(pts, -1.4, 10.6, 0.5, -1.4, 12.8, 0.5, 28, COL_SILVER, 1.1);
  pushPt(pts, -1.4, 12.85, 0.5, COL_HOT, 1.9);
  pushLinePts(pts, 0.9, 10.6, -0.6, 0.9, 12.4, -0.6, 24, COL_SILVER, 1.05);
  pushPt(pts, 0.9, 12.45, -0.6, COL_EMBER, 1.7);

  // Volumetric facade splats (Chiaroscuro top-right lit, shadowy lower-left)
  for (let i = 0; i < 24000; i++) {
    const face = Math.floor(rng() * 4);
    const fy = y0 + rng() * th;
    let x = 0, z = 0, light = 0.5;
    if (face === 0) { x = x0 + rng() * tw; z = z1; light = 0.75; }
    else if (face === 1) { x = x1; z = z0 + rng() * td; light = 0.9; }
    else if (face === 2) { x = x0 + rng() * tw; z = z0; light = 0.25; }
    else { x = x0; z = z0 + rng() * td; light = 0.35; }
    // Subtle window recess bands
    const band = Math.sin(fy * 6.0) * 0.5 + 0.5;
    const hFade = (fy - y0) / th;
    const distCore = Math.abs(fy - 2.2);
    const emberMix = Math.max(0, 1 - distCore / 1.8) * 0.72;
    let c = mixRgb(COL_CHARCOAL, COL_IVORY, Math.min(1, light * (0.28 + hFade * 0.65) + band * 0.16));
    if (emberMix > 0.02) c = mixRgb(c, COL_EMBER, emberMix);
    pushPt(pts, x + (rng() - 0.5) * 0.08, fy, z + (rng() - 0.5) * 0.08, c, 0.78 + rng() * 0.35);
  }

  // Luminous vertical optical energy conduit pouring straight down the building core (DehgxUQg9Xe arc!)
  for (let i = 0; i < 5200; i++) {
    const t = rng();
    const y = -8.0 + t * 18.6;
    const spread = 0.18 + Math.pow(1 - t, 2) * 0.55;
    const rx = -0.3 + gauss(rng) * spread * 0.55;
    const rz = gauss(rng) * spread * 0.55;
    const c = Math.abs(rx + 0.3) < 0.18 ? COL_HOT : COL_EMBER;
    pushPt(pts, rx, y, rz, c, 1.0 + rng() * 0.55);
  }

  // Ground reflection pool / mist apron around tower base
  for (let i = 0; i < 4200; i++) {
    const r = Math.pow(rng(), 0.7) * 10.5;
    const a = rng() * Math.PI * 2;
    const x = -0.3 + Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const poolFade = Math.max(0, 1 - r / 10.5);
    const col = r < 2.6 ? mixRgb(COL_EMBER, COL_HOT, 1 - r / 2.6) : mixRgb(COL_CHARCOAL, COL_MIST, poolFade * 0.65);
    pushPt(pts, x, -8.08 + (rng() - 0.5) * 0.12, z, col, 0.72 + poolFade * 0.35);
  }

  return fillToCount(pts, targetCount, rng);
}

// ── STAGE 1: FULL UNCROPPED 42U DATA CENTER RACK ──
function buildRackCloud(targetCount: number, rng: () => number): Pt[] {
  const pts: Pt[] = [];
  const rw = 7.6, rh = 16.4, rd = 7.4;

  // Heavy outer 42U cabinet frame
  pushBoxEdgePts(pts, 0, 0, 0, rw, rh, rd, 72, COL_IVORY, 1.38);

  // Inner EIA-310 vertical mounting rails + 42 U-ticks
  for (const rx of [-3.1, 3.1]) {
    pushLinePts(pts, rx, -8.0, 3.6, rx, 8.0, 3.6, 84, COL_SILVER, 1.12);
    pushLinePts(pts, rx, -8.0, -3.3, rx, 8.0, -3.3, 44, COL_ASH, 0.85);
    for (let u = 0; u < 42; u++) {
      const uy = -7.7 + (u / 41) * 15.4;
      pushPt(pts, rx, uy, 3.68, u >= 28 && u <= 33 ? COL_EMBER : COL_SILVER, 1.0);
    }
  }

  // Volumetric perforated cabinet side panels & top/bottom plinths
  for (const sx of [-3.8, 3.8]) {
    for (let i = 0; i < 4200; i++) {
      const sy = -8.0 + rng() * 16.0;
      const sz = -3.6 + rng() * 7.2;
      const shade = 0.28 + ((sy + 8) / 16) * 0.35 + (sx > 0 ? 0.2 : 0);
      pushPt(pts, sx, sy, sz, mixRgb(COL_CHARCOAL, COL_SILVER, shade), 0.72 + rng() * 0.2);
    }
  }

  // Top 24-port optical patch panel (y: +6.8)
  pushBoxEdgePts(pts, 0, 6.8, 0.2, 6.1, 1.35, 6.8, 28, COL_SILVER, 1.0);
  pushRectLoopPts(pts, 0, 6.8, 3.68, 6.05, 1.25, 44, 10, COL_IVORY, 1.22);
  for (let i = 0; i < 24; i++) {
    const px = -2.65 + (i / 23) * 5.3;
    for (let k = 0; k < 12; k++) {
      pushPt(pts, px + (rng() - 0.5) * 0.14, 7.0 + (rng() - 0.5) * 0.16, 3.74, COL_MIST, 1.08);
      pushPt(pts, px + (rng() - 0.5) * 0.14, 6.6 + (rng() - 0.5) * 0.16, 3.74, i >= 18 ? COL_EMBER : COL_IVORY, 1.15);
    }
  }

  // HERO 48-PORT UNIFI PRO MAX 10G SWITCH (y: +4.55)
  pushBoxEdgePts(pts, 0, 4.55, 0.2, 6.1, 1.75, 6.9, 36, COL_SILVER, 1.12);
  pushRectLoopPts(pts, 0, 4.55, 3.72, 6.1, 1.7, 56, 14, COL_IVORY, 1.35);
  // Subtle brushed aluminum faceplate fill
  for (let i = 0; i < 2800; i++) {
    const fx = -3.0 + rng() * 6.0;
    const fy = 3.72 + rng() * 1.66;
    pushPt(pts, fx, fy, 3.69, mixRgb(COL_CHARCOAL, COL_SILVER, 0.45), 0.72);
  }
  // Left 48-port RJ45 cluster
  for (let c = 0; c < 18; c++) {
    const px = -2.75 + (c / 17) * 3.8;
    for (const ry of [4.92, 4.55, 4.18]) {
      for (let k = 0; k < 14; k++) {
        pushPt(pts, px + (rng() - 0.5) * 0.16, ry + (rng() - 0.5) * 0.16, 3.76, COL_IVORY, 1.18);
      }
    }
  }
  // Right 4 glowing molten EMBER SFP+ 10G cages (focal hero of Stage 1 -> Stage 2!)
  for (let s = 0; s < 4; s++) {
    const sx = 1.6 + s * 0.39;
    pushRectLoopPts(pts, sx, 4.55, 3.8, 0.29, 0.88, 6, 16, COL_EMBER, 1.5);
    for (let k = 0; k < 140; k++) {
      pushPt(pts, sx + gauss(rng) * 0.12, 4.55 + gauss(rng) * 0.26, 3.84 + rng() * 0.12, k < 50 ? COL_HOT : COL_EMBER, 1.25);
    }
  }

  // Dense catenary 3D fiber patch cords dropping from patch panel -> switch
  for (let c = 0; c < 18; c++) {
    const xA = -2.5 + (c / 17) * 5.0;
    const isSfp = c >= 14;
    const xB = isSfp ? 1.6 + (c - 14) * 0.39 : -2.5 + (c / 13) * 3.6;
    const steps = 60;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const y = 6.6 + (4.55 - 6.6) * t - Math.sin(t * Math.PI) * (isSfp ? 0.8 : 1.25);
      const z = 3.75 + Math.sin(t * Math.PI) * (isSfp ? 0.92 : 0.58);
      const x = xA + (xB - xA) * t;
      pushPt(pts, x, y, z, isSfp ? mixRgb(COL_EMBER, COL_HOT, Math.sin(t * Math.PI)) : COL_SILVER, isSfp ? 1.28 : 0.98);
    }
  }

  // 3x 2U AI Compute / NVMe Server Blades (y: +1.7, -0.45, -2.6)
  [1.7, -0.45, -2.6].forEach((by, bi) => {
    pushBoxEdgePts(pts, 0, by, 0.15, 6.1, 1.75, 6.8, 28, COL_ASH, 0.92);
    pushRectLoopPts(pts, 0, by, 3.68, 6.08, 1.68, 44, 12, COL_SILVER, 1.18);
    for (let d = 0; d < 8; d++) {
      const dx = -2.6 + (d / 7) * 5.2;
      pushLinePts(pts, dx, by - 0.65, 3.72, dx, by + 0.65, 3.72, 12, COL_ASH, 0.9);
      for (let k = 0; k < 22; k++) {
        pushPt(pts, dx + (rng() - 0.5) * 0.2, by + 0.52 + (rng() - 0.5) * 0.08, 3.76, (d + bi) % 3 === 0 ? COL_EMBER : COL_IVORY, 1.18);
      }
    }
    for (let i = 0; i < 2400; i++) {
      pushPt(pts, -2.95 + rng() * 5.9, by + (rng() - 0.5) * 1.5, 3.69, mixRgb(COL_CHARCOAL, COL_ASH, rng() * 0.8), 0.72);
    }
  });

  // 1U Security Gateway / PDU (y: -4.6) & 2U Base UPS Battery (y: -6.8)
  pushRectLoopPts(pts, 0, -4.6, 3.68, 6.08, 1.0, 40, 8, COL_SILVER, 1.1);
  pushBoxEdgePts(pts, 0, -6.8, 0.15, 6.1, 2.25, 6.8, 26, COL_ASH, 0.95);
  pushRectLoopPts(pts, 0, -6.8, 3.68, 6.08, 2.1, 44, 14, COL_SILVER, 1.15);
  for (let i = 0; i < 3200; i++) {
    pushPt(pts, -2.8 + rng() * 5.6, -7.7 + rng() * 1.8, 3.7, mixRgb(COL_CHARCOAL, COL_MIST, rng() * 0.55), 0.75);
  }

  // Left & right vertical optical trunk runners
  for (const fx of [-3.45, 3.45]) {
    for (let i = 0; i < 2200; i++) {
      const fy = -8.0 + rng() * 16.0;
      const col = fx > 0 ? mixRgb(COL_CRIMSON, COL_HOT, rng() * 0.65) : mixRgb(COL_ASH, COL_IVORY, rng() * 0.8);
      pushPt(pts, fx + gauss(rng) * 0.11, fy, 3.35 + gauss(rng) * 0.11, col, 1.02 + rng() * 0.28);
    }
  }

  // Overhead waterfall cable bridge
  for (let i = 0; i < 1600; i++) {
    const t = rng();
    const cx = -2.2 + rng() * 4.4;
    const cy = 8.25 + Math.sin(t * Math.PI) * 0.45;
    const cz = -2.2 + t * 5.8;
    pushPt(pts, cx, cy, cz, t > 0.45 ? COL_EMBER : COL_SILVER, 0.92);
  }

  return fillToCount(pts, targetCount, rng);
}

// ── STAGE 2: MACRO 10G SFP+ PORT (fine silky micro-grains, zero giant squares!) ──
function buildPortCloud(targetCount: number, rng: () => number): Pt[] {
  const pts: Pt[] = [];

  // Brushed switch faceplate surround (z = +3.4) with ghost adjacent ports for macro scale
  for (let i = 0; i < 7200; i++) {
    const fx = (rng() - 0.5) * 20.5;
    const fy = (rng() - 0.5) * 12.6;
    if (Math.abs(fx) < 4.55 && Math.abs(fy) < 3.35) continue;
    const streak = Math.sin(fx * 2.2) * 0.15 + 0.5;
    pushPt(pts, fx, fy, 3.4, mixRgb(COL_CHARCOAL, COL_ASH, streak * 0.65), 0.75);
  }
  pushRectLoopPts(pts, -8.8, 0, 3.44, 3.4, 5.2, 18, 28, COL_ASH, 0.88);
  pushRectLoopPts(pts, 8.8, 0, 3.44, 3.4, 5.2, 18, 28, COL_ASH, 0.88);

  // Double-walled shielded SFP+ metal housing
  pushBoxEdgePts(pts, 0, 0, -2.18, 9.2, 6.8, 11.65, 76, COL_IVORY, 1.38);
  pushRectLoopPts(pts, 0, 0, 3.66, 9.6, 7.2, 84, 56, COL_IVORY, 1.42);
  pushRectLoopPts(pts, 0, 0, 3.46, 8.8, 6.4, 72, 48, COL_SILVER, 1.18);

  // Stepped top latch keyway
  pushBoxEdgePts(pts, 0, 3.95, 0.6, 3.6, 1.1, 6.1, 32, COL_IVORY, 1.2);

  // Status micro-LEDs: LINK (ivory left) & ACT (molten ember right)
  for (let i = 0; i < 420; i++) {
    const r1 = Math.sqrt(rng()) * 0.36;
    const a1 = rng() * Math.PI * 2;
    pushPt(pts, -3.9 + Math.cos(a1) * r1, 4.2 + Math.sin(a1) * r1 * 0.65, 3.74, mixRgb(COL_SILVER, COL_IVORY, 1 - r1 / 0.36), 1.25);
    pushPt(pts, 3.9 + Math.cos(a1) * r1, 4.2 + Math.sin(a1) * r1 * 0.65, 3.74, mixRgb(COL_EMBER, COL_HOT, 1 - r1 / 0.36), 1.38);
  }

  // Deep interior metal cage walls + volumetric micro-grain texture
  for (let i = 0; i < 16500; i++) {
    const face = Math.floor(rng() * 4);
    const z = -7.8 + rng() * 11.2;
    const zFade = (z + 8.0) / 11.4;
    let x = 0, y = 0;
    if (face === 0) { x = (rng() - 0.5) * 8.8; y = -3.2; }
    else if (face === 1) { x = (rng() - 0.5) * 8.8; y = 3.2; }
    else if (face === 2) { x = -4.4; y = (rng() - 0.5) * 6.4; }
    else { x = 4.4; y = (rng() - 0.5) * 6.4; }
    const col = mixRgb(COL_CHARCOAL, COL_SILVER, 0.22 + zFade * 0.58);
    pushPt(pts, x, y, z, col, 0.72 + zFade * 0.28);
  }

  // Crisp EMI depth ribs
  for (let z = 3.0; z >= -7.4; z -= 0.95) {
    pushRectLoopPts(pts, 0, 0, z, 8.76, 6.36, 36, 24, z > -1.0 ? COL_SILVER : COL_ASH, 0.92);
  }

  // 8 parallel angled GOLD/EMBER contact pin blades along upper cavity ceiling
  for (let p = 0; p < 8; p++) {
    const px = -2.45 + (p / 7) * 4.9;
    const steps = 110;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const z = 2.8 - t * 10.4;
      const y = 1.62 + Math.sin(Math.min(1, t * 1.45) * Math.PI * 0.5) * 1.05;
      pushPt(pts, px, y, z, s < 22 ? COL_HOT : mixRgb(COL_EMBER, COL_CRIMSON, t * 0.45), s < 22 ? 1.45 : 1.18);
      pushPt(pts, px + 0.08, y - 0.03, z, COL_EMBER, 0.95);
    }
  }

  // Dual LC Optical Ferrule Transceiver Bores + fine coherent internal photon filaments
  for (const bx of [-1.45, 1.45]) {
    for (let z = 1.4; z >= -8.4; z -= 0.28) {
      const ringSteps = z > -1.5 ? 52 : 30;
      for (let i = 0; i < ringSteps; i++) {
        const a = (i / ringSteps) * Math.PI * 2;
        const rad = z > 0.8 ? 1.12 : 0.98;
        pushPt(pts, bx + Math.cos(a) * rad, -0.45 + Math.sin(a) * rad, z, z > 0.2 ? COL_IVORY : COL_MIST, z > 0.8 ? 1.32 : 0.98);
      }
    }
    pushBoxEdgePts(pts, bx, -0.45, -3.4, 2.55, 2.55, 9.6, 30, COL_ASH, 0.92);

    // Tight fine silky photon core shooting down each LC bore (NO giant squares!)
    for (let i = 0; i < 2200; i++) {
      const z = -9.0 + rng() * 14.5;
      const rad = Math.abs(gauss(rng)) * 0.22;
      const a = rng() * Math.PI * 2;
      const isRight = bx > 0;
      const col = isRight
        ? mixRgb(COL_CRIMSON, COL_HOT, Math.max(0, 1 - rad / 0.28))
        : mixRgb(COL_SILVER, COL_IVORY, Math.max(0, 1 - rad / 0.28));
      pushPt(pts, bx + Math.cos(a) * rad, -0.45 + Math.sin(a) * rad, z, col, 0.95 + (1 - Math.min(1, rad / 0.3)) * 0.55);
    }
  }

  // Rear PCB differential trace fan-out
  for (let t = 0; t < 18; t++) {
    const xA = -3.4 + (t / 17) * 6.8;
    const xB = xA * 1.95;
    pushLinePts(pts, xA, -0.4, -8.2, xB, -1.6 + (t % 3) * 1.1, -10.8, 38, t % 2 === 0 ? COL_SILVER : COL_EMBER, 0.95);
  }

  return fillToCount(pts, targetCount, rng);
}

// ── STAGE 3: NOTCH VFX LASER-PIERCED PARTICLE ORB + BILLOWING VOLUMETRIC PLUME (Dd6M4e_sfJv) ──
function buildOrbCloud(targetCount: number, rng: () => number): Pt[] {
  const pts: Pt[] = [];
  const sphereX = -1.15;
  const sphereY = -0.45;
  const Rbase = 3.25;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  // 1) Sculpted Contoured Chiaroscuro Sphere (~48% of points)
  const sphereN = Math.round(targetCount * 0.48);
  for (let i = 0; i < sphereN; i++) {
    const yNorm = 1 - (i / (sphereN - 1)) * 2;
    const radXZ = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
    const theta = goldenAngle * i;
    const phi = Math.acos(Math.max(-1, Math.min(1, yNorm)));
    // Fine latitudinal relief striations echoing Dd6M4e_sfJv sculpted orb
    const striation = 0.06 * Math.sin(yNorm * 28.0) + 0.09 * Math.sin(theta * 5.0) * Math.cos(phi * 4.0);
    const R = Rbase + striation;
    const lx = Math.cos(theta) * radXZ * R;
    const ly = yNorm * R;
    const lz = Math.sin(theta) * radXZ * R;

    const x = sphereX + lx;
    const y = sphereY + ly;
    const z = lz;

    // Chiaroscuro shading: dark velvety belly bottom-left, crisp silver rim top-right
    const ndl = Math.max(0, (lx * 0.55 + ly * 0.65 + lz * 0.52) / R);
    let col = mixRgb(COL_CHARCOAL, COL_SILVER, Math.pow(ndl, 1.35) * 0.92);
    // Bright rim silhouette highlight
    const fresnel = Math.pow(1 - Math.abs(lz / R), 2.4);
    col = mixRgb(col, COL_IVORY, fresnel * 0.34);

    // Intense molten ember/ivory scatter at top & bottom poles where vertical laser pierces!
    const distLaserAxis = Math.hypot(x - sphereX, z);
    const poleHotTop = Math.exp(-distLaserAxis * distLaserAxis * 0.55) * Math.max(0, (y - (sphereY + 1.4)) / 1.9);
    const poleHotBot = Math.exp(-distLaserAxis * distLaserAxis * 0.85) * Math.max(0, ((sphereY - 1.5) - y) / 1.9);
    const hot = Math.min(1, poleHotTop * 1.45 + poleHotBot * 0.9);
    if (hot > 0.02) {
      col = mixRgb(col, COL_CRIMSON, Math.min(1, hot * 1.1));
      col = mixRgb(col, COL_EMBER, Math.min(1, hot * 0.85));
      col = mixRgb(col, COL_HOT, Math.pow(hot, 2.2) * 0.95);
    }

    pushPt(pts, x, y, z, col, 0.88 + fresnel * 0.28 + hot * 0.42);
  }

  // 2) Asymmetric Billowing Volumetric Curl-Noise Cloud Plume (~45% of points)
  // Multi-lobe clusters erupting from upper laser impact point rightward & lower-right like Dd6M4e_sfJv
  const lobes = [
    { cx: 0.2, cy: 1.55, cz: -0.1, rx: 1.65, ry: 1.25, rz: 1.35, w: 0.16 },
    { cx: 1.95, cy: 1.35, cz: 0.2, rx: 1.95, ry: 1.45, rz: 1.55, w: 0.2 },
    { cx: 3.65, cy: 1.05, cz: -0.2, rx: 1.85, ry: 1.35, rz: 1.4, w: 0.16 },
    { cx: 5.05, cy: 0.75, cz: 0.15, rx: 1.4, ry: 1.05, rz: 1.15, w: 0.1 },
    { cx: 1.1, cy: -0.25, cz: 0.55, rx: 1.75, ry: 1.55, rz: 1.45, w: 0.16 },
    { cx: 2.55, cy: -1.75, cz: -0.3, rx: 1.65, ry: 1.45, rz: 1.35, w: 0.12 },
    { cx: -0.5, cy: 2.45, cz: 0.25, rx: 1.25, ry: 0.9, rz: 1.15, w: 0.1 },
  ];
  const plumeN = Math.round(targetCount * 0.45);
  for (let i = 0; i < plumeN; i++) {
    // Pick lobe weighted by lobe.w
    let rv = rng();
    let lb = lobes[0];
    for (const cand of lobes) {
      if (rv <= cand.w) { lb = cand; break; }
      rv -= cand.w;
    }
    // Volumetric Gaussian cloud puff warped by 3D trigonometric curl-noise
    let x = lb.cx + gauss(rng) * lb.rx * 0.62;
    let y = lb.cy + gauss(rng) * lb.ry * 0.62;
    let z = lb.cz + gauss(rng) * lb.rz * 0.62;

    const curlX = Math.sin(y * 1.4 + z * 1.1) * 0.42 + Math.cos(z * 2.3) * 0.18;
    const curlY = Math.cos(x * 1.25 - z * 1.35) * 0.36 + Math.sin(x * 2.4) * 0.15;
    const curlZ = Math.sin(x * 1.3 + y * 1.2) * 0.38;
    x += curlX; y += curlY; z += curlZ;

    // Illumination from top-right + glowing ember scatter from vertical laser axis x = sphereX
    const dLaser = Math.abs(x - sphereX);
    const laserGlow = Math.exp(-dLaser * dLaser * 0.36);
    const topLight = Math.max(0, Math.min(1, (y + 2.5) / 5.5) * 0.72 + (z + 2.0) / 8.0);
    let col = mixRgb(COL_CHARCOAL, COL_IVORY, Math.min(1, topLight * 0.85));
    col = mixRgb(col, COL_SILVER, 0.28);
    if (laserGlow > 0.04) {
      col = mixRgb(col, COL_CRIMSON, Math.min(1, laserGlow * 0.95));
      col = mixRgb(col, COL_EMBER, Math.min(1, laserGlow * 0.75));
      col = mixRgb(col, COL_HOT, Math.pow(laserGlow, 2.5) * 0.85);
    }

    pushPt(pts, x, y, z, col, 0.82 + rng() * 0.68 + laserGlow * 0.28);
  }

  // 3) Vertical Laser Column Micro-Sparks (~7% of points)
  const sparkN = Math.max(0, targetCount - pts.length);
  for (let i = 0; i < sparkN; i++) {
    const y = -11.5 + rng() * 23.0;
    const r = Math.abs(gauss(rng)) * 0.34;
    const a = rng() * Math.PI * 2;
    const x = sphereX + Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const col = r < 0.14 ? COL_HOT : rng() > 0.35 ? COL_EMBER : COL_IVORY;
    pushPt(pts, x, y, z, col, 0.78 + rng() * 0.52);
  }

  return fillToCount(pts, targetCount, rng, false);
}

export function initPointCloudScene(
  canvas: HTMLCanvasElement,
  onTelemetry: (t: PointTelemetry) => void,
  opts?: PointCloudOptions
): PointCloudHandle | null {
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

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const darkBg = new THREE.Color('#06080d');
  const lightBg = new THREE.Color('#f3f5f9');
  scene.background = darkBg.clone();

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 180);
  camera.position.set(0.4, 0.2, 16.8);

  // ── 1. 60,000 MICRO-PARTICLES (32,000 mobile), 9 attributes total ──
  const rng = mulberry32(3602042);
  const count = isMobile ? 32000 : 60000;

  const bldg = buildBuildingCloud(count, rng);
  const rack = buildRackCloud(count, rng);
  const port = buildPortCloud(count, rng);
  const orb = buildOrbCloud(count, rng);

  const posB = new Float32Array(count * 3);
  const posR = new Float32Array(count * 3);
  const posP = new Float32Array(count * 3);
  const posO = new Float32Array(count * 3);
  const colB = new Float32Array(count * 3);
  const colR = new Float32Array(count * 3);
  const colP = new Float32Array(count * 3);
  const colO = new Float32Array(count * 3);
  const meta = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    const pb = bldg[i], pr = rack[i], pp = port[i], po = orb[i];
    const i3 = i * 3;
    posB[i3] = pb.x; posB[i3 + 1] = pb.y; posB[i3 + 2] = pb.z;
    posR[i3] = pr.x; posR[i3 + 1] = pr.y; posR[i3 + 2] = pr.z;
    posP[i3] = pp.x; posP[i3 + 1] = pp.y; posP[i3 + 2] = pp.z;
    posO[i3] = po.x; posO[i3 + 1] = po.y; posO[i3 + 2] = po.z;

    colB[i3] = pb.r; colB[i3 + 1] = pb.g; colB[i3 + 2] = pb.b;
    colR[i3] = pr.r; colR[i3 + 1] = pr.g; colR[i3 + 2] = pr.b;
    colP[i3] = pp.r; colP[i3 + 1] = pp.g; colP[i3 + 2] = pp.b;
    colO[i3] = po.r; colO[i3 + 1] = po.g; colO[i3 + 2] = po.b;

    meta[i * 2] = (pb.s + pr.s + pp.s + po.s) / 4;
    meta[i * 2 + 1] = rng();
  }

  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute('position', new THREE.BufferAttribute(posB, 3));
  cloudGeo.setAttribute('aPosR', new THREE.BufferAttribute(posR, 3));
  cloudGeo.setAttribute('aPosP', new THREE.BufferAttribute(posP, 3));
  cloudGeo.setAttribute('aPosO', new THREE.BufferAttribute(posO, 3));
  cloudGeo.setAttribute('aColB', new THREE.BufferAttribute(colB, 3));
  cloudGeo.setAttribute('aColR', new THREE.BufferAttribute(colR, 3));
  cloudGeo.setAttribute('aColP', new THREE.BufferAttribute(colP, 3));
  cloudGeo.setAttribute('aColO', new THREE.BufferAttribute(colO, 3));
  cloudGeo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 2));

  const cloudMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uStage: { value: 3.0 },
      uTime: { value: 0.0 },
      uBootScatter: { value: 0.0 },
      uPixelRatio: { value: dpr },
      uLightMode: { value: 0.0 },
    },
    vertexShader: `
      attribute vec3 aPosR;
      attribute vec3 aPosP;
      attribute vec3 aPosO;
      attribute vec3 aColB;
      attribute vec3 aColR;
      attribute vec3 aColP;
      attribute vec3 aColO;
      attribute vec2 aMeta;

      uniform float uStage;
      uniform float uTime;
      uniform float uBootScatter;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      float ease01(float x) {
        x = clamp(x, 0.0, 1.0);
        return x * x * (3.0 - 2.0 * x);
      }

      void main() {
        float aSize = aMeta.x;
        float aSeed = aMeta.y;

        float st = mod(uStage, 4.0);
        if (st < 0.0) st += 4.0;
        float segF = floor(st);
        float frac = fract(st);

        float delay = aSeed * 0.24;
        float t = ease01((frac - delay * 0.5) / (1.0 - delay * 0.5));

        vec3 pA = position; vec3 cA = aColB;
        vec3 pB = aPosR;    vec3 cB = aColR;
        if (segF >= 0.5 && segF < 1.5) {
          pA = aPosR; cA = aColR;
          pB = aPosP; cB = aColP;
        } else if (segF >= 1.5 && segF < 2.5) {
          pA = aPosP; cA = aColP;
          pB = aPosO; cB = aColO;
        } else if (segF >= 2.5) {
          pA = aPosO; cA = aColO;
          pB = position; cB = aColB;
        }

        vec3 p = mix(pA, pB, t);
        vec3 c = mix(cA, cB, t);

        // Coherent morph dynamics between stages
        float mid = sin(t * 3.14159265);
        if (mid > 0.002) {
          if (segF < 0.5) {
            float ang = mid * (1.2 + aSeed * 1.3);
            float cs = cos(ang); float sn = sin(ang);
            p.xz = mat2(cs, -sn, sn, cs) * p.xz;
            p.y += sin(aSeed * 12.56 + uTime * 2.0) * mid * 0.55;
          } else if (segF < 1.5) {
            float ang2 = mid * (0.55 - aSeed * 1.1);
            float cs2 = cos(ang2); float sn2 = sin(ang2);
            p.xy = mat2(cs2, -sn2, sn2, cs2) * p.xy;
            p.z += (aSeed - 0.5) * mid * 4.5;
          } else if (segF < 2.5) {
            vec3 outDir = normalize(aPosO - vec3(-1.15, -0.45, 0.0) + vec3(0.0001));
            p += outDir * mid * (1.8 + aSeed * 2.0);
          } else {
            float ang3 = mid * (0.8 - aSeed * 1.6);
            float cs3 = cos(ang3); float sn3 = sin(ang3);
            p.xz = mat2(cs3, -sn3, sn3, cs3) * p.xz;
          }
        }

        // Subtle axial flow inside Stage 2 Port photon bores
        float dPort = abs(st - 2.0);
        dPort = min(dPort, 4.0 - dPort);
        float portW = clamp(1.0 - dPort / 0.45, 0.0, 1.0);
        if (portW > 0.01 && abs(p.y + 0.45) < 0.55 && abs(abs(p.x) - 1.45) < 0.48) {
          p.z -= mod(uTime * 11.0 + aSeed * 18.0, 14.0) - 7.0;
          p.z = clamp(p.z, -8.8, 5.8);
        }

        // Organic fluid breathing & gentle sway for Stage 3 Laser-Pierced Orb + Plume
        float dOrb = abs(st - 3.0);
        dOrb = min(dOrb, 4.0 - dOrb);
        float orbW = clamp(1.0 - dOrb / 0.55, 0.0, 1.0);
        if (orbW > 0.01) {
          // Billow plume gently right & upward without destroying asymmetric laser composition
          float sway = sin(uTime * 0.42) * 0.08 * orbW;
          vec3 rel = p - vec3(-1.15, -0.45, 0.0);
          float cs = cos(sway); float sn = sin(sway);
          rel.xz = mat2(cs, -sn, sn, cs) * rel.xz;
          float isPlume = step(-0.2, p.x);
          rel.x += sin(p.y * 1.3 + uTime * 1.25 + aSeed * 3.0) * 0.14 * orbW * isPlume;
          rel.y += cos(p.x * 1.1 + uTime * 1.05 + aSeed * 4.0) * 0.12 * orbW * isPlume;
          // Subtle spark upward drift along vertical laser spine
          float onAxis = step(length(p.xz - vec2(-1.15, 0.0)), 0.65);
          rel.y += sin(uTime * 3.2 + aSeed * 25.0) * 0.35 * orbW * onAxis;
          p = rel + vec3(-1.15, -0.45, 0.0);
        }

        // Short boot scatter convergence
        if (uBootScatter > 0.002) {
          float sc = uBootScatter * uBootScatter;
          vec3 dir = normalize(vec3(sin(aSeed * 43.1), cos(aSeed * 29.7), sin(aSeed * 17.3)));
          p += dir * sc * (4.8 + aSeed * 6.4);
        }

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        float dist = max(1.6, -mvPos.z);
        // Ultra-fine silky Gaussian micro-grains (zero chunky squares!)
        float basePx = (aSize * (1.25 + orbW * 0.25)) * (21.0 / dist) * uPixelRatio;
        gl_PointSize = clamp(basePx, 1.15 * uPixelRatio, 3.85 * uPixelRatio);

        vColor = c;
        vAlpha = mix(0.68, 0.84, orbW) - uBootScatter * 0.22;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uLightMode;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        // Soft Gaussian splat kernel
        float splat = exp(-d * d * 9.0);
        float luma = dot(vColor, vec3(0.299, 0.587, 0.114));
        float isWarm = step(0.18, vColor.r - vColor.b);
        vec3 lightInk = mix(vec3(0.08, 0.11, 0.18), vec3(0.42, 0.48, 0.56), 1.0 - luma);
        lightInk = mix(lightInk, vec3(0.76, 0.25, 0.05), isWarm * 0.9);
        vec3 finalCol = mix(vColor, lightInk, uLightMode);
        gl_FragColor = vec4(finalCol, splat * clamp(vAlpha, 0.0, 1.0) * mix(0.82, 0.68, uLightMode));
      }
    `,
  });

  const cloudPoints = new THREE.Points(cloudGeo, cloudMat);
  scene.add(cloudPoints);

  // ── 2. SUBTLE mirudake.ai CAD HAIRLINE ENVELOPE GUIDES (Stages 0, 1, 2 only; zero on Orb) ──
  const wireBoxVerts = (out: number[], cx: number, cy: number, cz: number, w: number, h: number, d: number) => {
    const x0 = cx - w / 2, x1 = cx + w / 2;
    const y0 = cy - h / 2, y1 = cy + h / 2;
    const z0 = cz - d / 2, z1 = cz + d / 2;
    for (const y of [y0, y1]) {
      out.push(x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0);
    }
    out.push(x0, y0, z0, x0, y1, z0, x1, y0, z0, x1, y1, z0, x1, y0, z1, x1, y1, z1, x0, y0, z1, x0, y1, z1);
  };
  const bldgV: number[] = [];
  wireBoxVerts(bldgV, -0.3, 0.2, 0, 7.4, 16.4, 6.8);
  wireBoxVerts(bldgV, -5.9, -4.9, 0.4, 4.0, 6.2, 6.4);
  wireBoxVerts(bldgV, -0.3, 9.5, 0, 4.4, 2.2, 3.8);

  const rackV: number[] = [];
  wireBoxVerts(rackV, 0, 0, 0, 7.6, 16.4, 7.4);
  [6.8, 4.55, 1.7, -0.45, -2.6, -6.8].forEach((by, i) => {
    wireBoxVerts(rackV, 0, by, 0.18, 6.1, i === 5 ? 2.25 : i === 0 ? 1.35 : 1.75, 6.85);
  });

  const portV: number[] = [];
  wireBoxVerts(portV, 0, 0, -2.18, 9.2, 6.8, 11.65);
  wireBoxVerts(portV, 0, 3.95, 0.6, 3.6, 1.1, 6.1);
  for (let p = 0; p < 8; p++) {
    const px = -2.45 + (p / 7) * 4.9;
    portV.push(px, 1.65, 2.8, px, 2.65, -7.4);
  }

  const mkGuide = (verts: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const m = new THREE.LineBasicMaterial({ color: new THREE.Color('#94a3b8'), transparent: true, opacity: 0 });
    const ls = new THREE.LineSegments(g, m);
    scene.add(ls);
    return { mesh: ls, mat: m };
  };
  const bldgGuides = mkGuide(bldgV);
  const rackGuides = mkGuide(rackV);
  const portGuides = mkGuide(portV);

  // ── 3. CONTINUOUS VERTICAL OPTICAL LASER SPINE (Dd6M4e_sfJv + DehgxUQg9Xe core conduit) ──
  const laserGeo = new THREE.PlaneGeometry(6.0, 38);
  const laserMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
      uLightMode: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform float uTime;
      uniform float uLightMode;
      varying vec2 vUv;
      void main() {
        float x = (vUv.x - 0.5) * 2.0; // -1..1
        float edgeFade = 1.0 - smoothstep(0.45, 1.0, abs(x));
        float pulse = 0.92 + 0.08 * sin(uTime * 3.8 + vUv.y * 8.0);
        // Razor-crisp hot core + wide warm ember-crimson atmospheric scatter with zero plane edge
        float core = exp(-abs(x) * 84.0);
        float halo = exp(-abs(x) * 11.5) * 0.68;
        float glow = exp(-abs(x) * 3.8) * 0.28;
        vec3 colDark = mix(vec3(0.92, 0.34, 0.05), vec3(0.99, 0.84, 0.66), clamp(core * 1.4, 0.0, 1.0));
        vec3 colLight = mix(vec3(0.92, 0.34, 0.05), vec3(0.76, 0.25, 0.05), clamp(core * 1.2, 0.0, 1.0));
        vec3 col = mix(colDark, colLight, uLightMode);
        float a = (core * 0.98 + halo + glow) * edgeFade * pulse * uOpacity * mix(1.0, 0.72, uLightMode);
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
      }
    `,
  });
  const laserMesh = new THREE.Mesh(laserGeo, laserMat);
  laserMesh.position.set(-1.15, 0, 0);
  scene.add(laserMesh);

  // Subtle volumetric ambient ember glow right behind the laser-pierced sphere in Stage 3
  const atmosGeo = new THREE.PlaneGeometry(24, 26);
  const atmosMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0.0 },
      uLightMode: { value: 0.0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uOpacity;
      uniform float uLightMode;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - vec2(0.46, 0.5)) * 2.0;
        float d = length(p);
        float edge = 1.0 - smoothstep(0.45, 0.98, d);
        float g = exp(-d * d * 4.2) * 0.32 * edge * uOpacity * (1.0 - uLightMode * 0.85);
        gl_FragColor = vec4(0.92, 0.34, 0.05, g);
      }
    `,
  });
  const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
  atmosMesh.position.set(-0.5, 0, -4.2);
  scene.add(atmosMesh);

  // ── 3. 14 DRIFTING 1px WHITE TRACKING SQUARES ALONG LASER SPINE (Dd6M4e_sfJv) ──
  const sqData: { x: number; yBase: number; z: number; size: number; speed: number; phase: number }[] = [];
  for (let i = 0; i < 14; i++) {
    sqData.push({
      x: -1.15 + (rng() - 0.5) * 1.65,
      yBase: -8.5 + (i / 13) * 17.0,
      z: (rng() - 0.5) * 0.9 + 0.6,
      size: 0.16 + rng() * 0.28,
      speed: 0.35 + rng() * 0.45,
      phase: rng() * Math.PI * 2,
    });
  }
  const sqPos = new Float32Array(14 * 8 * 3); // 4 edges x 2 vertices per square
  const sqGeo = new THREE.BufferGeometry();
  sqGeo.setAttribute('position', new THREE.BufferAttribute(sqPos, 3));
  const sqMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#f1f4f9'),
    transparent: true,
    opacity: 0,
  });
  const sqMesh = new THREE.LineSegments(sqGeo, sqMat);
  scene.add(sqMesh);

  // ── 4. STATE, THEME & WALL-CLOCK 5.2s 4-STAGE DIRECTOR ──
  let isLight = !document.documentElement.classList.contains('dark');
  let stageTarget = 3.0; // resting Hero = Laser-Pierced Orb + Plume
  let smoothStage = 3.0;
  let bootProgressOverride: number | null = null;
  let activeBay = 0;
  let mouseX = 0;
  let mouseY = 0;
  let bootDone = reducedMotion;
  let flightActive = false;
  let flightStartWallMs = performance.now();
  let flightSeekOverride: number | null = null;
  let lastNow = performance.now();
  let frameCount = 0;
  let destroyed = false;
  let rafId = 0;

  function applyTheme() {
    isLight = !document.documentElement.classList.contains('dark');
    scene.background = (isLight ? lightBg : darkBg).clone();
    cloudMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    cloudMat.uniforms.uLightMode.value = isLight ? 1.0 : 0.0;
    laserMat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    laserMat.uniforms.uLightMode.value = isLight ? 1.0 : 0.0;
    atmosMat.uniforms.uLightMode.value = isLight ? 1.0 : 0.0;
    sqMat.color.set(isLight ? '#1e293b' : '#f1f4f9');
    const gc = isLight ? '#334155' : '#94a3b8';
    bldgGuides.mat.color.set(gc);
    rackGuides.mat.color.set(gc);
    portGuides.mat.color.set(gc);
  }

  const themeObs = new MutationObserver(() => {
    applyTheme();
    if (reducedMotion) renderStep(0);
  });
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  function resize() {
    const w = Math.max(1, canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    cloudMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
    if (reducedMotion) renderStep(0);
  }
  window.addEventListener('resize', resize);

  const onMouseMove = (e: MouseEvent) => {
    if (isTouch || reducedMotion || flightActive) return;
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  document.addEventListener('mousemove', onMouseMove, { passive: true });

  const stageSpecs = [
    {
      label: '01 // BUILDING',
      scale: '1:240',
      rx: '01 // Building: volumetric site scan with core fiber conduit.',
      pos0: new THREE.Vector3(16.5, 6.8, 27.0),
      pos1: new THREE.Vector3(12.8, 5.0, 21.5),
      look0: new THREE.Vector3(-0.4, 0.4, 0),
      look1: new THREE.Vector3(-0.2, 0.5, 0),
      fov0: 44, fov1: 44,
    },
    {
      label: '02 // DATA RACK',
      scale: '1:012',
      rx: '02 // 42U Data Center Rack: UniFi switch, patch bus, AI blades.',
      pos0: new THREE.Vector3(9.5, 1.6, 24.5),
      pos1: new THREE.Vector3(6.2, 2.6, 19.5),
      look0: new THREE.Vector3(0, 0.2, 0),
      look1: new THREE.Vector3(0.6, 1.6, 0.4),
      fov0: 44, fov1: 46,
    },
    {
      label: '03 // SFP+ PORT',
      scale: '10:01',
      rx: '03 // Port Lock: 10G optical transceiver channel active.',
      pos0: new THREE.Vector3(4.4, 2.0, 15.6),
      pos1: new THREE.Vector3(2.4, 1.0, 11.8),
      look0: new THREE.Vector3(0, -0.1, -2.0),
      look1: new THREE.Vector3(0, -0.1, -2.4),
      fov0: 46, fov1: 48,
    },
    {
      label: '04 // PARTICLE ORB',
      scale: 'CORE',
      rx: '04 // Core Orb: infrastructure wired to think.',
      pos0: new THREE.Vector3(0.4, 0.2, 16.8),
      pos1: new THREE.Vector3(0.2, 0.0, 15.2),
      look0: new THREE.Vector3(0.4, 0.1, 0),
      look1: new THREE.Vector3(0.3, 0.05, 0),
      fov0: 42, fov1: 42,
    },
  ];

  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  const curLook = new THREE.Vector3(0.4, 0.1, 0);

  const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const mod4 = (v: number) => ((v % 4) + 4) % 4;
  const dist4 = (a: number, b: number) => {
    const d = Math.abs(mod4(a) - b);
    return Math.min(d, 4 - d);
  };

  function updateTrackingSquares(elapsedSec: number, opacity: number, centerX: number) {
    sqMat.opacity = opacity;
    sqMesh.visible = opacity > 0.02;
    if (!sqMesh.visible) return;
    const arr = sqGeo.getAttribute('position').array as Float32Array;
    for (let i = 0; i < sqData.length; i++) {
      const s = sqData[i];
      const y = s.yBase + Math.sin(elapsedSec * s.speed + s.phase) * 0.9;
      const x = centerX + (s.x + 1.15) + Math.cos(elapsedSec * s.speed * 0.7 + s.phase) * 0.16;
      const h = s.size * 0.5;
      const base = i * 24;
      // 4 edges of hollow 1px rectangle
      arr[base] = x - h; arr[base + 1] = y - h; arr[base + 2] = s.z;
      arr[base + 3] = x + h; arr[base + 4] = y - h; arr[base + 5] = s.z;
      arr[base + 6] = x + h; arr[base + 7] = y - h; arr[base + 8] = s.z;
      arr[base + 9] = x + h; arr[base + 10] = y + h; arr[base + 11] = s.z;
      arr[base + 12] = x + h; arr[base + 13] = y + h; arr[base + 14] = s.z;
      arr[base + 15] = x - h; arr[base + 16] = y + h; arr[base + 17] = s.z;
      arr[base + 18] = x - h; arr[base + 19] = y + h; arr[base + 20] = s.z;
      arr[base + 21] = x - h; arr[base + 22] = y - h; arr[base + 23] = s.z;
    }
    sqGeo.getAttribute('position').needsUpdate = true;
  }

  function renderStep(elapsedSec: number) {
    frameCount++;

    let stageVal = 3.0;
    let bootScatter = 0;
    let shotIndex = 3;
    let fovDeg = 42;
    let flightProgress = 0;

    if (flightActive) {
      const tRaw = flightSeekOverride !== null
        ? flightSeekOverride
        : Math.max(0, (performance.now() - flightStartWallMs) * 0.001);
      const t = Math.max(0, Math.min(CINEMA_DURATION - 0.001, tRaw % CINEMA_DURATION));
      flightProgress = t / CINEMA_DURATION;
      const act = 1.3;

      if (t < act) {
        shotIndex = 0;
        const lt = t / act;
        stageVal = lt < 0.7 ? 0.0 : easeInOut((lt - 0.7) / 0.3) * 0.32;
        tmpPos.lerpVectors(stageSpecs[0].pos0, stageSpecs[0].pos1, easeInOut(lt));
        tmpLook.lerpVectors(stageSpecs[0].look0, stageSpecs[0].look1, easeInOut(lt));
        fovDeg = stageSpecs[0].fov0;
      } else if (t < act * 2) {
        shotIndex = 1;
        const lt = (t - act) / act;
        stageVal = lt < 0.3 ? 0.32 + easeInOut(lt / 0.3) * 0.68 : 1.0;
        tmpPos.lerpVectors(stageSpecs[1].pos0, stageSpecs[1].pos1, easeInOut(lt));
        tmpLook.lerpVectors(stageSpecs[1].look0, stageSpecs[1].look1, easeInOut(lt));
        fovDeg = stageSpecs[1].fov0 + (stageSpecs[1].fov1 - stageSpecs[1].fov0) * lt;
      } else if (t < act * 3) {
        shotIndex = 2;
        const lt = (t - act * 2) / act;
        stageVal = lt < 0.3 ? 1.0 + easeInOut(lt / 0.3) * 1.0 : 2.0;
        tmpPos.lerpVectors(stageSpecs[2].pos0, stageSpecs[2].pos1, easeInOut(lt));
        tmpLook.lerpVectors(stageSpecs[2].look0, stageSpecs[2].look1, easeInOut(lt));
        fovDeg = stageSpecs[2].fov0 + (stageSpecs[2].fov1 - stageSpecs[2].fov0) * lt;
      } else {
        shotIndex = 3;
        const lt = (t - act * 3) / act;
        stageVal = lt < 0.32 ? 2.0 + easeInOut(lt / 0.32) * 1.0 : 3.0;
        tmpPos.lerpVectors(stageSpecs[3].pos0, stageSpecs[3].pos1, easeInOut(lt));
        tmpLook.lerpVectors(stageSpecs[3].look0, stageSpecs[3].look1, easeInOut(lt));
        fovDeg = stageSpecs[3].fov0;
      }

      if (camera.aspect < 1) {
        tmpPos.z *= shotIndex === 3 ? 1.62 : 1.42;
        tmpPos.x *= 0.78;
      }
      camera.position.copy(tmpPos);
      curLook.copy(tmpLook);
    } else if (!bootDone && bootProgressOverride !== null && !reducedMotion) {
      const bp = Math.max(0, Math.min(1, bootProgressOverride));
      bootScatter = bp < 0.1 ? 1 - bp / 0.1 : 0;
      stageVal = bp * 3.0;
      shotIndex = Math.min(3, Math.floor(stageVal));
      const idx = Math.min(2, Math.floor(stageVal));
      const frac = easeInOut(stageVal - idx);
      tmpPos.lerpVectors(stageSpecs[idx].pos0, stageSpecs[idx + 1].pos0, frac);
      tmpLook.lerpVectors(stageSpecs[idx].look0, stageSpecs[idx + 1].look0, frac);
      fovDeg = stageSpecs[idx].fov0 + (stageSpecs[idx + 1].fov0 - stageSpecs[idx].fov0) * frac;
      if (camera.aspect < 1) {
        tmpPos.z *= 1.4;
        tmpPos.x *= 0.78;
      }
      camera.position.lerp(tmpPos, 0.28);
      curLook.lerp(tmpLook, 0.28);
    } else {
      smoothStage += (stageTarget - smoothStage) * (reducedMotion ? 1 : 0.09);
      stageVal = smoothStage;
      const stM = mod4(stageVal);
      shotIndex = stM < 0.5 || stM >= 3.5 ? 0 : stM < 1.5 ? 1 : stM < 2.5 ? 2 : 3;

      const idxA = Math.floor(stM) % 4;
      const idxB = (idxA + 1) % 4;
      const frac = easeInOut(stM - Math.floor(stM));
      tmpPos.lerpVectors(stageSpecs[idxA].pos0, stageSpecs[idxB].pos0, frac);
      tmpLook.lerpVectors(stageSpecs[idxA].look0, stageSpecs[idxB].look0, frac);
      fovDeg = stageSpecs[idxA].fov0 + (stageSpecs[idxB].fov0 - stageSpecs[idxA].fov0) * frac;

      const wWin = canvas.clientWidth || window.innerWidth;
      if (wWin > 900) {
        // Frame the sphere & right-billowing plume cleanly to the right of left-column Hero copy
        tmpLook.x -= 4.2;
        tmpPos.x += 0.6;
        tmpPos.z += 1.6;
      } else {
        tmpPos.z *= 1.4;
        tmpPos.x *= 0.68;
        tmpLook.y += 1.1;
      }

      tmpPos.x += mouseX * 1.1;
      tmpPos.y -= mouseY * 0.75;

      if (reducedMotion) {
        camera.position.copy(tmpPos);
        curLook.copy(tmpLook);
      } else {
        camera.position.lerp(tmpPos, 0.12);
        curLook.lerp(tmpLook, 0.12);
      }
      void activeBay;
    }

    camera.fov = fovDeg;
    camera.updateProjectionMatrix();
    camera.lookAt(curLook);

    cloudMat.uniforms.uStage.value = stageVal;
    cloudMat.uniforms.uTime.value = elapsedSec;
    cloudMat.uniforms.uBootScatter.value = bootScatter;

    // Continuous vertical optical laser thread across all 4 stages (strongest on Stage 3 Orb)
    const stMod = mod4(stageVal);
    const targetLaserX = shotIndex === 0 ? -0.3 : shotIndex === 1 ? 1.85 : shotIndex === 2 ? 1.45 : -1.15;
    const laserIntensity = shotIndex === 0 ? 0.44 : shotIndex === 1 ? 0.5 : shotIndex === 2 ? 0.62 : 1.0;
    laserMesh.position.x += (targetLaserX - laserMesh.position.x) * (reducedMotion ? 1 : 0.14);
    laserMat.uniforms.uOpacity.value = laserIntensity;
    laserMat.uniforms.uTime.value = elapsedSec;
    laserMesh.visible = true;

    const orbProx = Math.max(0, 1 - dist4(stageVal, 3) / 0.58);
    atmosMat.uniforms.uOpacity.value = orbProx;
    atmosMesh.visible = orbProx > 0.01;
    updateTrackingSquares(elapsedSec, laserIntensity * (isLight ? 0.62 : 0.85), laserMesh.position.x);

    // Subtle mirudake.ai CAD wireframe envelope guides on Stages 0, 1, 2 (fade to 0 on Stage 3 Orb)
    const gOp = (k: number) => Math.max(0, 1 - dist4(stMod, k) / 0.42) * (isLight ? 0.18 : 0.15);
    bldgGuides.mat.opacity = gOp(0);
    rackGuides.mat.opacity = gOp(1);
    portGuides.mat.opacity = gOp(2);
    bldgGuides.mesh.visible = bldgGuides.mat.opacity > 0.008;
    rackGuides.mesh.visible = rackGuides.mat.opacity > 0.008;
    portGuides.mesh.visible = portGuides.mat.opacity > 0.008;

    renderer.render(scene, camera);

    const spec = stageSpecs[shotIndex];
    onTelemetry({
      mode: spec.label,
      traceId: 'CAI-0360',
      stageLabel: spec.label,
      frameCount,
      activeStage: shotIndex,
      rxCaption: spec.rx,
      shotIndex,
      scaleText: spec.scale,
      flightActive,
      flightProgress,
    });
  }

  applyTheme();
  resize();

  const t0 = performance.now();
  function loop(now: number) {
    if (destroyed) return;
    lastNow = now;
    if (!document.hidden) {
      if (flightActive && flightSeekOverride === null && !reducedMotion) {
        const wallElapsed = Math.max(0, (now - flightStartWallMs) * 0.001);
        if (!opts?.loopFlight && wallElapsed >= CINEMA_DURATION) {
          flightActive = false;
          stageTarget = 3.0;
          smoothStage = 3.0;
          opts?.onFlightComplete?.();
        }
      }
      renderStep((now - t0) * 0.001);
    }
    rafId = requestAnimationFrame(loop);
  }

  if (reducedMotion) {
    renderStep(0);
  } else {
    rafId = requestAnimationFrame(loop);
  }

  const onVis = () => {
    if (!document.hidden) lastNow = performance.now();
  };
  document.addEventListener('visibilitychange', onVis);
  void lastNow;

  (window as any).__craftaiCloudReady = true;
  window.dispatchEvent(new CustomEvent('craftai:cloud-ready'));

  return {
    setStageTarget: (stage: number) => {
      stageTarget = Math.max(0, Math.min(7, stage));
      if (reducedMotion) renderStep(0);
    },
    setBootProgress: (p01: number) => {
      bootProgressOverride = Math.max(0, Math.min(1, p01));
    },
    setActiveBay: (bayIndex: number) => {
      activeBay = bayIndex;
      if (reducedMotion) renderStep(0);
    },
    setFlightDemo: (active: boolean, initialTimeSec?: number) => {
      flightActive = active;
      flightSeekOverride = typeof initialTimeSec === 'number' ? initialTimeSec : null;
      if (active) {
        flightStartWallMs = performance.now() - (typeof initialTimeSec === 'number' ? initialTimeSec : 0) * 1000;
        bootDone = true;
        bootProgressOverride = null;
      } else {
        stageTarget = 3.0;
        smoothStage = 3.0;
      }
      renderStep((performance.now() - t0) * 0.001);
    },
    finishBootDive: () => {
      bootDone = true;
      bootProgressOverride = null;
      stageTarget = 3.0;
      smoothStage = 3.0;
      cloudMat.uniforms.uBootScatter.value = 0;
    },
    seekFlightTime: (sec: number) => {
      flightSeekOverride = sec;
      renderStep(sec);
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
