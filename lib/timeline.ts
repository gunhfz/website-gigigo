/**
 * The film strip.
 *
 * Every camera move, sculpture transformation and light cue is a single
 * continuous curve sampled from these keyframes. Keeping them in one place
 * lets the 3D stage, materials and lighting stay in perfect sync.
 */
export type Vec3 = [number, number, number];

export interface Keyframe {
  p: number;
  pos: Vec3;
  look: Vec3;
  fov: number;
  toothX: number;
  toothY: number;
  yaw: number;
  roll: number;
  /** 0 = monolithic tooth · 1 = fully exploded axonometric */
  explode: number;
  /** 0 = warm porcelain · 1 = liquid chrome / iridescent alloy */
  metal: number;
  /** halo ring luminosity */
  halo: number;
  /** volumetric light shafts */
  rays: number;
  /** architectural lighting level */
  arch: number;
  /** orbital chrome rings */
  orbit: number;
}

export const KEYFRAMES: Keyframe[] = [
  // ───────────────────────────── 01 · THE ENTRANCE ─────────────────────────────
  {
    p: 0.0,
    pos: [1.65, -0.85, 16.6],
    look: [0.55, 0.25, 0.0],
    fov: 33,
    toothX: 1.45,
    toothY: 0.42,
    yaw: -0.5,
    roll: 0.07,
    explode: 0,
    metal: 0,
    halo: 0.6,
    rays: 0.82,
    arch: 0.45,
    orbit: 0.85,
  },
  {
    p: 0.155,
    pos: [0.35, -0.5, 14.8],
    look: [0.52, 0.18, 0.0],
    fov: 33,
    toothX: 1.45,
    toothY: 0.46,
    yaw: -0.06,
    roll: 0.025,
    explode: 0,
    metal: 0,
    halo: 0.7,
    rays: 0.9,
    arch: 0.48,
    orbit: 0.9,
  },
  // ───────────────────────────── 02 · THE EXPLORATION ─────────────────────────
  // Plunge into the enamel — macro lens
  {
    p: 0.272,
    pos: [5.2, 2.5, 10.6],
    look: [1.55, 1.75, 0.12],
    fov: 29,
    toothX: 1.45,
    toothY: 0.46,
    yaw: 0.12,
    roll: 0.02,
    explode: 0,
    metal: 0.92,
    halo: 0.24,
    rays: 0.35,
    arch: 0.16,
    orbit: 0.7,
  },
  {
    p: 0.375,
    pos: [2.1, 2.9, 10.4],
    look: [1.4, 1.85, 0.12],
    fov: 29.5,
    toothX: 1.45,
    toothY: 0.46,
    yaw: 0.34,
    roll: 0.0,
    explode: 0,
    metal: 1,
    halo: 0.2,
    rays: 0.3,
    arch: 0.14,
    orbit: 0.55,
  },
  // Pull back — architecture begins to unfold
  {
    p: 0.465,
    pos: [4.2, 0.5, 18.8],
    look: [0.2, -0.1, 0.0],
    fov: 32,
    toothX: 1.15,
    toothY: 0.22,
    yaw: 0.28,
    roll: 0.01,
    explode: 0.14,
    metal: 1,
    halo: 0.22,
    rays: 0.25,
    arch: 0.16,
    orbit: 0.1,
  },
  {
    p: 0.56,
    pos: [3.3, -0.05, 22.1],
    look: [0.12, -0.12, 0.0],
    fov: 32,
    toothX: 1.12,
    toothY: 0.05,
    yaw: 0.46,
    roll: 0.015,
    explode: 1,
    metal: 1,
    halo: 0.2,
    rays: 0.22,
    arch: 0.16,
    orbit: 0.0,
  },
  {
    p: 0.645,
    pos: [0.85, 0.35, 21.6],
    look: [0.08, -0.08, 0.0],
    fov: 32,
    toothX: 1.12,
    toothY: 0.05,
    yaw: 0.7,
    roll: 0.025,
    explode: 1,
    metal: 1,
    halo: 0.24,
    rays: 0.26,
    arch: 0.2,
    orbit: 0.0,
  },
  // Reassembly — the camera swings back through the hall
  {
    p: 0.73,
    pos: [-1.9, 0.85, 21.0],
    look: [0.35, 0.0, 0.0],
    fov: 32,
    toothX: 0.82,
    toothY: 0.15,
    yaw: 0.4,
    roll: 0.01,
    explode: 0,
    metal: 0.35,
    halo: 0.55,
    rays: 0.62,
    arch: 0.55,
    orbit: 0.15,
  },
  // ───────────────────────────── 03 · THE REVEAL ──────────────────────────────
  {
    p: 0.815,
    pos: [-0.7, 0.62, 25.6],
    look: [0.02, -0.15, -0.9],
    fov: 32,
    toothX: 0.06,
    toothY: 0.02,
    yaw: 0.15,
    roll: 0.0,
    explode: 0,
    metal: 0,
    halo: 1.0,
    rays: 1.0,
    arch: 1.0,
    orbit: 0.0,
  },
  {
    p: 1.0,
    pos: [0.05, 0.5, 24.9],
    look: [0.0, -0.2, -0.9],
    fov: 32,
    toothX: 0.0,
    toothY: 0.0,
    yaw: -0.04,
    roll: 0.0,
    explode: 0,
    metal: 0,
    halo: 1.0,
    rays: 1.0,
    arch: 1.0,
    orbit: 0.0,
  },
];

export interface TimelineSample {
  p: number;
  pos: Vec3;
  look: Vec3;
  fov: number;
  toothX: number;
  toothY: number;
  yaw: number;
  roll: number;
  explode: number;
  metal: number;
  halo: number;
  rays: number;
  arch: number;
  orbit: number;
}

const SPLINE_FIELDS = ['pos', 'look', 'fov', 'toothX', 'toothY', 'yaw', 'roll', 'explode', 'metal', 'halo', 'rays', 'arch', 'orbit'] as const;
const UNIT_FIELDS = new Set(['explode', 'metal', 'halo', 'rays', 'arch', 'orbit']);

interface ScalarKey {
  p: number;
  v: number[];
}

interface Curve {
  keys: ScalarKey[];
}

const curves: Record<string, Curve> = {};
for (const field of SPLINE_FIELDS) {
  curves[field] = {
    keys: KEYFRAMES.map((k) => ({
      p: k.p,
      v: Array.isArray(k[field]) ? (k[field] as number[]) : [k[field] as number],
    })),
  };
}

/** Cubic Hermite with finite-difference tangents (smooth C1 through uneven key spacing). */
function sampleCurve(curve: Curve, p: number, out: number[]) {
  const keys = curve.keys;
  const n = keys.length;
  const dims = keys[0].v.length;
  if (p <= keys[0].p) {
    for (let d = 0; d < dims; d++) out[d] = keys[0].v[d];
    return;
  }
  if (p >= keys[n - 1].p) {
    for (let d = 0; d < dims; d++) out[d] = keys[n - 1].v[d];
    return;
  }
  let i = 0;
  while (i < n - 2 && p > keys[i + 1].p) i++;
  const k0 = keys[Math.max(0, i - 1)];
  const k1 = keys[i];
  const k2 = keys[i + 1];
  const k3 = keys[Math.min(n - 1, i + 2)];
  const h = k2.p - k1.p;
  const t = (p - k1.p) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  for (let d = 0; d < dims; d++) {
    const m1 = i === 0 ? (k2.v[d] - k1.v[d]) / h : (k2.v[d] - k0.v[d]) / (k2.p - k0.p);
    const m2 = i === n - 2 ? (k2.v[d] - k1.v[d]) / h : (k3.v[d] - k1.v[d]) / (k3.p - k1.p);
    out[d] = h00 * k1.v[d] + h10 * h * m1 + h01 * k2.v[d] + h11 * h * m2;
  }
}

const _buf: Record<string, number[]> = {};
const _sample: TimelineSample = {
  p: 0,
  pos: [0, 0, 0],
  look: [0, 0, 0],
  fov: 33,
  toothX: 0,
  toothY: 0,
  yaw: 0,
  roll: 0,
  explode: 0,
  metal: 0,
  halo: 0,
  rays: 0,
  arch: 0,
  orbit: 0,
};

export function sampleTimeline(p: number): TimelineSample {
  const clamped = Math.max(0, Math.min(1, p));
  _sample.p = clamped;
  for (const field of SPLINE_FIELDS) {
    const curve = curves[field];
    const dims = curve.keys[0].v.length;
    let buf = _buf[field];
    if (!buf) buf = _buf[field] = new Array(dims).fill(0);
    sampleCurve(curve, clamped, buf);
    if (dims === 1) {
      let v = buf[0];
      if (UNIT_FIELDS.has(field)) v = Math.max(0, Math.min(1, v));
      (_sample as unknown as Record<string, number>)[field] = v;
    } else {
      const arr = _sample[field as 'pos' | 'look'] as Vec3;
      arr[0] = buf[0];
      arr[1] = buf[1];
      arr[2] = buf[2];
    }
  }
  return _sample;
}

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));
