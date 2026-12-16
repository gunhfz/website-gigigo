/**
 * GIGIGO — procedural anatomical molar generator
 * ------------------------------------------------
 * Sculpts a maxillary molar as an implicit surface (SDF):
 *   • four occlusal cusps with a Carabelli trait
 *   • sculpted occlusal fissures, buccal developmental groove
 *   • three curved, tapering roots (two buccal, one palatal)
 * and polygonises it with naive surface nets.
 *
 * Outputs:
 *   public/models/tooth.bin   packed binary geometry
 *   public/models/tooth.json  manifest
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'models');

/* ------------------------------------------------------------------ */
/*  SDF primitives                                                     */
/* ------------------------------------------------------------------ */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;

function smin(a, b, k) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return mix(b, a, h) - k * h * (1 - h);
}

function smax(a, b, k) {
  return -smin(-a, -b, k);
}

function sdEllipsoid(x, y, z, cx, cy, cz, rx, ry, rz) {
  const px = (x - cx) / rx;
  const py = (y - cy) / ry;
  const pz = (z - cz) / rz;
  const k0 = Math.sqrt(px * px + py * py + pz * pz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.sqrt((px * px) / (rx * rx) + (py * py) / (ry * ry) + (pz * pz) / (rz * rz));
  return (k0 * (k0 - 1)) / k1;
}

function sdCapsule(x, y, z, ax, ay, az, bx, by, bz, r) {
  const pax = x - ax, pay = y - ay, paz = z - az;
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
  const dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
}

/* ------------------------------------------------------------------ */
/*  Root splines                                                       */
/* ------------------------------------------------------------------ */

function buildChain(p0, p1, p2, p3, r0, r1, samples = 30) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const u = 1 - t;
    const b0 = u * u * u;
    const b1 = 3 * u * u * t;
    const b2 = 3 * u * t * t;
    const b3 = t * t * t;
    const x = b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0];
    const y = b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1];
    const z = b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2];
    // Cervical third is the fullest, tapering gently to a rounded apex.
    const taper = Math.pow(1 - t, 0.7);
    const r = r1 + (r0 - r1) * taper + 0.055 * Math.sin(Math.PI * t) * (1 - t * 0.35);
    pts.push([x, y, z, r]);
  }
  return pts;
}

const ROOT_L = buildChain(
  [-1.02, -0.92, 0.34],
  [-1.98, -1.85, 0.62],
  [-2.02, -3.55, 0.12],
  [-1.24, -5.04, -0.38],
  0.86, 0.07
);
const ROOT_R = buildChain(
  [1.08, -0.9, 0.3],
  [1.94, -1.82, 0.52],
  [1.92, -3.28, -0.04],
  [1.14, -4.74, -0.46],
  0.86, 0.07
);
const ROOT_B = buildChain(
  [0.04, -1.02, -0.42],
  [0.3, -2.22, -1.28],
  [-0.02, -3.92, -1.62],
  [0.18, -5.2, -0.94],
  0.9, 0.08
);

function evalChain(chain, x, y, z, k) {
  let d = 1e9;
  for (let i = 0; i < chain.length; i++) {
    const s = chain[i];
    const dx = x - s[0], dy = y - s[1], dz = z - s[2];
    const di = Math.sqrt(dx * dx + dy * dy + dz * dz) - s[3];
    d = smin(d, di, k);
  }
  return d;
}

/* ------------------------------------------------------------------ */
/*  Crown                                                              */
/* ------------------------------------------------------------------ */

const CUT_TOP = 0.16;
const CUT_MID = -1.38;

function sdfCrownBase(x, y, z) {
  // Cervical waist + vestibular bulge
  const cervical = sdEllipsoid(x, y, z, 0, -0.62, 0, 1.86, 1.1, 1.5);
  const bulge = sdEllipsoid(x, y, z, 0, -0.06, 0, 2.12, 0.96, 1.77);
  // Root trunk bed
  const trunk = sdEllipsoid(x, y, z, 0, -1.46, -0.04, 1.4, 0.86, 1.14);
  let body = smin(cervical, bulge, 0.32);
  body = smin(body, trunk, 0.36);

  // Four occlusal cusps — deliberately asymmetric for organic character
  const c1 = sdEllipsoid(x, y, z, -1.0, 0.6, 0.76, 1.1, 1.08, 0.98); // mesio-buccal
  const c2 = sdEllipsoid(x, y, z, 1.04, 0.54, 0.72, 1.06, 1.0, 0.94); // disto-buccal
  const c3 = sdEllipsoid(x, y, z, -0.96, 0.68, -0.72, 1.08, 1.1, 0.96); // mesio-lingual
  const c4 = sdEllipsoid(x, y, z, 1.0, 0.58, -0.7, 1.02, 0.98, 0.92); // disto-lingual
  const carabelli = sdEllipsoid(x, y, z, -1.66, 0.2, -0.42, 0.5, 0.58, 0.54);

  let cusps = smin(c1, c2, 0.2);
  cusps = smin(cusps, c3, 0.2);
  cusps = smin(cusps, c4, 0.2);
  cusps = smin(cusps, carabelli, 0.28);

  let crown = smin(body, cusps, 0.3);

  // A soft occlusal table: prevents needle-sharp peaks
  const ceiling = y - 1.74 - 0.08 * Math.cos(x * 1.9) * Math.cos(z * 1.9);
  crown = smax(crown, ceiling, 0.22);

  return crown;
}

function sdfFull(x, y, z) {
  const crown = sdfCrownBase(x, y, z);

  const rl = evalChain(ROOT_L, x, y, z, 0.14);
  const rr = evalChain(ROOT_R, x, y, z, 0.14);
  const rb = evalChain(ROOT_B, x, y, z, 0.14);
  let roots = smin(rl, rr, 0.24);
  roots = smin(roots, rb, 0.24);

  let d = smin(crown, roots, 0.4);

  // --- Carved anatomy ------------------------------------------------
  // Central fossa + developmental grooves (carved only on occlusal table)
  const grooveZ = sdCapsule(x, y, z, -0.04, 1.45, -0.98, -0.04, 1.45, 0.98, 0.3);
  const grooveX = sdCapsule(x, y, z, -1.06, 1.4, 0.02, 1.06, 1.4, 0.02, 0.25);
  const dGroove1 = sdCapsule(x, y, z, -0.18, 1.36, 0.2, -1.0, 1.34, 0.92, 0.15);
  const dGroove2 = sdCapsule(x, y, z, 0.18, 1.36, -0.22, 0.96, 1.34, -0.88, 0.14);
  const dGroove3 = sdCapsule(x, y, z, 0.18, 1.36, 0.22, 1.02, 1.34, 0.92, 0.13);
  let occlusal = smin(grooveZ, grooveX, 0.1);
  occlusal = smin(occlusal, dGroove1, 0.08);
  occlusal = smin(occlusal, dGroove2, 0.08);
  occlusal = smin(occlusal, dGroove3, 0.08);
  const centralPit = Math.sqrt((x + 0.02) ** 2 + (y - 1.36) ** 2 + (z + 0.02) ** 2) - 0.24;
  occlusal = smin(occlusal, centralPit, 0.06);
  // subtract only above the neck so roots stay untouched
  const occMask = smax(occlusal, -0.15 - y, 0.12);
  d = smax(d, -occMask, 0.12);

  // Buccal developmental groove on the front (+Z) face
  const buccal = sdCapsule(x, y, z, -0.06, -1.2, 1.5, -0.06, 0.72, 1.92, 0.14);
  const buccalMask = smax(buccal, -0.55 - y, 0.25);
  d = smax(d, -buccalMask, 0.16);

  // Distal oblique groove (palatal side) for silhouette interest
  const palatal = sdCapsule(x, y, z, 0.84, 0.1, -1.75, 0.76, 1.0, -1.2, 0.11);
  d = smax(d, -palatal, 0.15);

  // Fine enamel ripples — very subtle, breaks up CG-perfect reflections
  if (y > -1.5) {
    const mask = clamp((y + 1.5) / 0.8, 0, 1);
    const ripple =
      0.014 * Math.sin(y * 15.0 + z * 1.8 + x * 0.7) +
      0.01 * Math.sin(x * 3.4 - y * 2.2 + 1.3) * Math.sin(z * 3.1 + y * 1.7);
    d += ripple * mask;
  }

  return d;
}

/* ------------------------------------------------------------------ */
/*  Surface nets                                                       */
/* ------------------------------------------------------------------ */

const CORNERS = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];
const EDGES = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const gradEps = 0.0075;
const _g = [0, 0, 0];
function gradient(sdf, x, y, z, out) {
  out[0] = sdf(x + gradEps, y, z) - sdf(x - gradEps, y, z);
  out[1] = sdf(x, y + gradEps, z) - sdf(x, y - gradEps, z);
  out[2] = sdf(x, y, z + gradEps) - sdf(x, y, z - gradEps);
  const l = Math.hypot(out[0], out[1], out[2]) || 1;
  out[0] /= l; out[1] /= l; out[2] /= l;
  return out;
}

function surfaceNets(sdf, bounds, h, label) {
  const [x0, y0, z0, x1, y1, z1] = bounds;
  const nx = Math.ceil((x1 - x0) / h);
  const ny = Math.ceil((y1 - y0) / h);
  const nz = Math.ceil((z1 - z0) / h);
  const sx = nx + 1, sy = ny + 1, sz = nz + 1;
  const values = new Float32Array(sx * sy * sz);
  const idx = (i, j, k) => i + sx * (j + sy * k);
  const px = (i) => x0 + i * h;
  const py = (j) => y0 + j * h;
  const pz = (k) => z0 + k * h;

  const t0 = Date.now();
  for (let k = 0; k < sz; k++) {
    const z = pz(k);
    for (let j = 0; j < sy; j++) {
      const y = py(j);
      for (let i = 0; i < sx; i++) {
        values[idx(i, j, k)] = sdf(px(i), y, z);
      }
    }
  }
  const t1 = Date.now();

  const cellVert = new Int32Array(nx * ny * nz).fill(-1);
  const cidx = (i, j, k) => i + nx * (j + ny * k);
  const pos = [];
  const cut = [];

  const cv = new Float32Array(8);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          const v = values[idx(i + CORNERS[c][0], j + CORNERS[c][1], k + CORNERS[c][2])];
          cv[c] = v;
          if (v < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let ax = 0, ay = 0, az = 0, count = 0;
        for (let e = 0; e < 12; e++) {
          const a = EDGES[e][0], b = EDGES[e][1];
          const va = cv[a], vb = cv[b];
          if ((va < 0) === (vb < 0)) continue;
          const t = va / (va - vb);
          const ca = CORNERS[a], cb = CORNERS[b];
          ax += px(i + ca[0] + (cb[0] - ca[0]) * t);
          ay += py(j + ca[1] + (cb[1] - ca[1]) * t);
          az += pz(k + ca[2] + (cb[2] - ca[2]) * t);
          count++;
        }
        if (!count) continue;
        ax /= count; ay /= count; az /= count;
        // One Newton-ish projection on the iso-surface
        const d0 = sdf(ax, ay, az);
        gradient(sdf, ax, ay, az, _g);
        ax -= d0 * _g[0] * 0.85;
        ay -= d0 * _g[1] * 0.85;
        az -= d0 * _g[2] * 0.85;
        cellVert[cidx(i, j, k)] = pos.length / 3;
        pos.push(ax, ay, az);
        cut.push(0);
      }
    }
  }
  const t2 = Date.now();
  const vcount = pos.length / 3;
  const indices = [];

  const pushQuad = (a, b, c, d, keep) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (keep) {
      indices.push(a, b, c, a, c, d);
    } else {
      indices.push(a, c, b, a, d, c);
    }
  };

  // x edges
  for (let i = 0; i < nx; i++) {
    for (let j = 1; j < ny; j++) {
      for (let k = 1; k < nz; k++) {
        const s0 = values[idx(i, j, k)];
        const s1 = values[idx(i + 1, j, k)];
        if ((s0 < 0) === (s1 < 0)) continue;
        const a = cellVert[cidx(i, j - 1, k - 1)];
        const b = cellVert[cidx(i, j, k - 1)];
        const c = cellVert[cidx(i, j, k)];
        const d = cellVert[cidx(i, j - 1, k)];
        pushQuad(a, b, c, d, s0 < 0);
      }
    }
  }
  // y edges
  for (let j = 0; j < ny; j++) {
    for (let i = 1; i < nx; i++) {
      for (let k = 1; k < nz; k++) {
        const s0 = values[idx(i, j, k)];
        const s1 = values[idx(i, j + 1, k)];
        if ((s0 < 0) === (s1 < 0)) continue;
        const a = cellVert[cidx(i - 1, j, k - 1)];
        const b = cellVert[cidx(i - 1, j, k)];
        const c = cellVert[cidx(i, j, k)];
        const d = cellVert[cidx(i, j, k - 1)];
        pushQuad(a, b, c, d, s0 < 0);
      }
    }
  }
  // z edges
  for (let k = 0; k < nz; k++) {
    for (let i = 1; i < nx; i++) {
      for (let j = 1; j < ny; j++) {
        const s0 = values[idx(i, j, k)];
        const s1 = values[idx(i, j, k + 1)];
        if ((s0 < 0) === (s1 < 0)) continue;
        const a = cellVert[cidx(i - 1, j - 1, k)];
        const b = cellVert[cidx(i, j - 1, k)];
        const c = cellVert[cidx(i, j, k)];
        const d = cellVert[cidx(i - 1, j, k)];
        pushQuad(a, b, c, d, s0 < 0);
      }
    }
  }

  const positions = new Float32Array(pos);
  const normals = new Float32Array(vcount * 3);
  const g = [0, 0, 0];
  for (let v = 0; v < vcount; v++) {
    gradient(sdf, positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2], g);
    normals[v * 3] = g[0];
    normals[v * 3 + 1] = g[1];
    normals[v * 3 + 2] = g[2];
  }

  console.log(
    `  ${label.padEnd(10)} grid ${sx}×${sy}×${sz}  verts ${vcount.toLocaleString()}  tris ${(indices.length / 3).toLocaleString()}  ` +
    `sample ${t1 - t0}ms  nets ${t2 - t1}ms`
  );

  return {
    positions,
    normals,
    cut: new Float32Array(cut),
    indices: new Uint32Array(indices),
  };
}

/* ------------------------------------------------------------------ */
/*  Pulp core (glowing internal filament revealed in the exploded view) */
/* ------------------------------------------------------------------ */

function buildTube(curve, radiusAt, segments = 48, radial = 8) {
  const frames = curve.computeFrenetFrames(segments, false);
  const pos = [];
  const nor = [];
  const idx = [];
  const P = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, P);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = radiusAt(t);
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const cx = Math.cos(a), cy = Math.sin(a);
      const nx = N.x * cx + B.x * cy;
      const ny = N.y * cx + B.y * cy;
      const nz = N.z * cx + B.z * cy;
      pos.push(P.x + nx * r, P.y + ny * r, P.z + nz * r);
      nor.push(nx, ny, nz);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j;
      const b = i * radial + ((j + 1) % radial);
      const c = (i + 1) * radial + j;
      const d = (i + 1) * radial + ((j + 1) % radial);
      idx.push(a, c, b, b, c, d);
    }
  }
  return { pos, nor, idx };
}

function buildCore(shiftY) {
  const pos = [];
  const nor = [];
  const idx = [];
  const push = (t) => {
    const off = pos.length / 3;
    for (let i = 0; i < t.pos.length; i += 3) {
      pos.push(t.pos[i], t.pos[i + 1] + shiftY, t.pos[i + 2]);
      nor.push(t.nor[i], t.nor[i + 1], t.nor[i + 2]);
    }
    for (let i = 0; i < t.idx.length; i++) idx.push(t.idx[i] + off);
  };

  const addCanal = (pts, r0, r1) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    push(buildTube(curve, (t) => mix(r0, r1, Math.pow(t, 0.8)) + 0.03 * Math.sin(Math.PI * t)));
  };

  // Root canals curling up into the pulp chamber
  addCanal([[-1.16, -4.98, -0.36], [-1.52, -3.8, 0.0], [-1.36, -2.5, 0.22], [-0.82, -1.55, 0.18], [-0.22, -0.95, 0.05]], 0.18, 0.035);
  addCanal([[1.08, -4.7, -0.44], [1.45, -3.4, -0.1], [1.3, -2.3, 0.16], [0.8, -1.5, 0.14], [0.22, -0.95, 0.04]], 0.17, 0.035);
  addCanal([[0.16, -5.12, -0.96], [0.02, -3.9, -1.34], [0.14, -2.6, -0.94], [0.06, -1.6, -0.3], [0.04, -0.95, 0.0]], 0.19, 0.04);

  // Pulp chamber horns
  addCanal([[-0.02, -0.95, 0.0], [-0.5, -0.38, 0.38], [-0.82, 0.28, 0.58]], 0.16, 0.065);
  addCanal([[-0.02, -0.95, 0.0], [0.52, -0.36, 0.36], [0.84, 0.3, 0.54]], 0.16, 0.06);
  addCanal([[-0.02, -0.95, 0.0], [-0.46, -0.33, -0.36], [-0.76, 0.32, -0.56]], 0.15, 0.06);
  addCanal([[-0.02, -0.95, 0.0], [0.46, -0.36, -0.34], [0.78, 0.26, -0.52]], 0.15, 0.06);

  // Chamber
  const sphere = new THREE.SphereGeometry(1, 24, 18);
  const sp = sphere.attributes.position;
  const sn = sphere.attributes.normal;
  const chamber = { pos: [], nor: [], idx: [] };
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i) * 0.52, y = sp.getY(i) * 0.62, z = sp.getZ(i) * 0.42;
    chamber.pos.push(x, y - 0.92, z);
    const nx = sn.getX(i) / 0.52, ny = sn.getY(i) / 0.62, nz = sn.getZ(i) / 0.42;
    const l = Math.hypot(nx, ny, nz) || 1;
    chamber.nor.push(nx / l, ny / l, nz / l);
  }
  for (let i = 0; i < sphere.index.count; i++) chamber.idx.push(sphere.index.getX(i));
  push(chamber);

  return {
    positions: new Float32Array(pos),
    normals: new Float32Array(nor),
    indices: new Uint32Array(idx),
    cut: new Float32Array(nor.length / 3),
  };
}

/* ------------------------------------------------------------------ */
/*  Main                                                               */
/* ------------------------------------------------------------------ */

function pad4(n) { return (n + 3) & ~3; }

function main() {
  console.log('GIGIGO — sculpting the GIGIGO molar…');
  const H = 0.066;
  const GLOBAL_BOUNDS = [-2.95, -5.5, -2.7, 2.95, 2.1, 2.7];
  const t0 = Date.now();

  const full = surfaceNets(sdfFull, GLOBAL_BOUNDS, H, 'full');

  // Visual centring
  let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < full.positions.length; i += 3) {
    minX = Math.min(minX, full.positions[i]); maxX = Math.max(maxX, full.positions[i]);
    minY = Math.min(minY, full.positions[i + 1]); maxY = Math.max(maxY, full.positions[i + 1]);
    minZ = Math.min(minZ, full.positions[i + 2]); maxZ = Math.max(maxZ, full.positions[i + 2]);
  }
  const shiftY = -(minY + maxY) / 2;
  console.log(`  raw bounds  x[${minX.toFixed(2)}, ${maxX.toFixed(2)}]  y[${minY.toFixed(2)}, ${maxY.toFixed(2)}]  z[${minZ.toFixed(2)}, ${maxZ.toFixed(2)}]  shiftY ${shiftY.toFixed(3)}`);

  const shiftVert = (g, markCutPlanes = null) => {
    for (let i = 1; i < g.positions.length; i += 3) g.positions[i] += shiftY;
    if (markCutPlanes) {
      for (let v = 0; v < g.cut.length; v++) {
        const y = g.positions[v * 3 + 1] - shiftY;
        const ny = Math.abs(g.normals[v * 3 + 1]);
        const near = markCutPlanes.some((cy) => Math.abs(y - cy) < H * 1.35);
        g.cut[v] = ny > 0.88 && near ? 1 : 0;
      }
    }
    return g;
  };

  // Exploded slabs
  const boundsTop = [-3.0, CUT_TOP - H * 1.5, -2.75, 3.0, 2.12, 2.75];
  const boundsMid = [-3.0, CUT_MID - H * 1.5, -2.75, 3.0, CUT_TOP + H * 1.5, 2.75];
  const boundsRoots = [-3.0, -5.52, -2.75, 3.0, CUT_MID + H * 1.5, 2.75];

  const pieceTop = surfaceNets((x, y, z) => Math.max(sdfFull(x, y, z), CUT_TOP - y), boundsTop, H, 'pieceTop');
  const pieceMid = surfaceNets((x, y, z) => Math.max(sdfFull(x, y, z), CUT_TOP - y, CUT_MID - y), boundsMid, H, 'pieceMid');
  const pieceRoots = surfaceNets((x, y, z) => Math.max(sdfFull(x, y, z), CUT_MID - y), boundsRoots, H, 'pieceRoots');
  const core = buildCore(shiftY);

  shiftVert(full);
  shiftVert(pieceTop, [CUT_TOP]);
  shiftVert(pieceMid, [CUT_TOP, CUT_MID]);
  shiftVert(pieceRoots, [CUT_MID]);

  // Pack binary: for each geometry → positions(f32), normals(f32), cut(f32), indices(u32)
  const parts = { full, pieceTop, pieceMid, pieceRoots, core };
  const manifest = {
    version: 1,
    shiftY,
    cutTop: CUT_TOP + shiftY,
    cutMid: CUT_MID + shiftY,
    bounds: {
      minX, maxX,
      minY: minY + shiftY, maxY: maxY + shiftY,
      minZ, maxZ,
    },
    parts: {},
  };

  const chunks = [];
  let offset = 0;
  for (const [name, g] of Object.entries(parts)) {
    const vcount = g.positions.length / 3;
    const icount = g.indices.length;
    const layout = [
      ['positions', g.positions],
      ['normals', g.normals],
      ['cut', g.cut],
      ['indices', g.indices],
    ];
    const part = { vertexCount: vcount, indexCount: icount, byteOffset: offset, layout: {} };
    for (const [field, arr] of layout) {
      const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
      const padded = pad4(buf.length);
      chunks.push(buf, padded > buf.length ? Buffer.alloc(padded - buf.length) : Buffer.alloc(0));
      part.layout[field] = offset;
      offset += padded;
    }
    manifest.parts[name] = part;
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const bin = Buffer.concat(chunks);
  fs.writeFileSync(path.join(OUT_DIR, 'tooth.bin'), bin);
  fs.writeFileSync(path.join(OUT_DIR, 'tooth.json'), JSON.stringify(manifest, null, 2));
  console.log(`  wrote tooth.bin (${(bin.length / 1024 / 1024).toFixed(2)} MB) + tooth.json in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main();
