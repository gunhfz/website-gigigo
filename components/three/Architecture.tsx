'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { scrollState } from '@/lib/scrollState';
import { lerp, sampleTimeline } from '@/lib/timeline';

export const FLOOR_Y = -4.55;
export const DAIS_TOP = -3.8;
export const HALO_POS: [number, number, number] = [0, 0.35, -8.9];

const GOLD = new THREE.Color('#ffcf8f');
const ICE = new THREE.Color('#8fd6ff');
const PLATINUM = new THREE.Color('#ecf5ff');

const _color = new THREE.Color();
const _dummy = new THREE.Object3D();

function createFlutedShaft(rTop: number, rBottom: number, height: number) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, height, 144, 1, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    const theta = Math.atan2(z, x);
    // 18 deep flutes — classical stonework cut for a futuristic hall
    const scallop = 1 + 0.075 * Math.cos(theta * 18) + 0.02 * Math.cos(theta * 6);
    pos.setX(i, x * scallop);
    pos.setZ(i, z * scallop);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildInstanced(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  count: number,
  place: (dummy: THREE.Object3D, index: number) => void
) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  for (let i = 0; i < count; i++) {
    _dummy.position.set(0, 0, 0);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    place(_dummy, i);
    _dummy.updateMatrix();
    mesh.setMatrixAt(i, _dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  return mesh;
}

/* ------------------------------------------------------------------ */
/*  The precision halo behind the sculpture                            */
/* ------------------------------------------------------------------ */

function Halo() {
  const ticksRef = useRef<THREE.InstancedMesh>(null!);
  const outerRef = useRef<THREE.Mesh>(null!);
  const innerRef = useRef<THREE.Mesh>(null!);
  const glowLight = useRef<THREE.PointLight>(null!);

  const materials = useMemo(() => {
    const main = new THREE.MeshBasicMaterial({ color: GOLD.clone(), toneMapped: false, fog: false });
    const outer = new THREE.MeshBasicMaterial({
      color: PLATINUM.clone(),
      transparent: true,
      opacity: 0.6,
      toneMapped: false,
      fog: false,
    });
    const ticks = new THREE.MeshBasicMaterial({
      color: GOLD.clone(),
      transparent: true,
      opacity: 0.7,
      toneMapped: false,
      fog: false,
    });
    // Unlit obsidian dial plate — stays deep black behind the halo so the
    // sculpture, scan rings and light shafts keep their contrast.
    const disc = new THREE.MeshBasicMaterial({ color: '#080b10', fog: false });
    return { main, outer, ticks, disc };
  }, []);

  const geometries = useMemo(() => {
    return {
      main: new THREE.TorusGeometry(6.25, 0.072, 18, 256),
      outer: new THREE.TorusGeometry(6.98, 0.022, 12, 256),
      inner: new THREE.TorusGeometry(5.94, 0.017, 10, 256),
      tick: new THREE.BoxGeometry(1, 1, 1),
      disc: new THREE.CircleGeometry(5.92, 128),
    };
  }, []);

  const tickCount = 84;
  useLayoutEffect(() => {
    const mesh = ticksRef.current;
    if (!mesh) return;
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const major = i % 7 === 0;
      const medium = i % 7 === 3;
      const len = major ? 0.34 : medium ? 0.21 : 0.11;
      const radius = 6.56 + len * 0.5;
      _dummy.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0.02);
      _dummy.rotation.set(0, 0, a - Math.PI / 2);
      _dummy.scale.set(major ? 0.036 : 0.022, len, 0.02);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [materials, geometries]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const s = sampleTimeline(scrollState.progress);
    const motion = scrollState.reducedMotion ? 0.2 : 1;
    const cool = s.metal;
    const glow = s.halo;

    _color.copy(GOLD).lerp(ICE, cool * 0.9);
    const pulse = 0.92 + 0.08 * Math.sin(t * 0.7);
    materials.main.color.copy(_color).multiplyScalar((0.7 + glow * 1.45) * pulse);
    materials.outer.color.copy(PLATINUM).lerp(ICE, cool).multiplyScalar(0.48 + glow * 0.85);
    materials.ticks.color.copy(_color).multiplyScalar(0.45 + glow * 1.0);
    materials.ticks.opacity = 0.34 + glow * 0.5;
    materials.outer.opacity = 0.3 + glow * 0.4;

    if (ticksRef.current) ticksRef.current.rotation.z += dt * 0.035 * motion;
    if (outerRef.current) outerRef.current.rotation.z -= dt * 0.02 * motion;
    if (innerRef.current) innerRef.current.rotation.z += dt * 0.05 * motion;

    if (glowLight.current) {
      glowLight.current.color.copy(_color);
      glowLight.current.intensity = (10 + glow * 42) * (0.9 + 0.1 * Math.sin(t * 0.8));
    }
  });

  return (
    <group position={HALO_POS} rotation={[0.045, -0.035, 0]}>
      <mesh geometry={geometries.disc} material={materials.disc} position={[0, 0, -0.14]} />
      <mesh ref={outerRef} geometry={geometries.outer} material={materials.outer} position={[0, 0, 0.02]} />
      <mesh geometry={geometries.main} material={materials.main} />
      <mesh ref={innerRef} geometry={geometries.inner} material={materials.outer} position={[0, 0, 0.03]} />
      <instancedMesh
        ref={ticksRef}
        args={[geometries.tick, materials.ticks, tickCount]}
        frustumCulled={false}
      />
      <pointLight ref={glowLight} position={[0, 0.2, 1.4]} distance={26} decay={2} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Dais & floor inlays                                                */
/* ------------------------------------------------------------------ */

function Dais() {
  const inlayMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: GOLD.clone(), transparent: true, opacity: 0.6, toneMapped: false, fog: false }),
    []
  );
  const stone = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#0b0e13',
        metalness: 0.86,
        roughness: 0.21,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.95,
      }),
    []
  );
  const brass = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c9aa7c',
        metalness: 1,
        roughness: 0.24,
        envMapIntensity: 1.25,
      }),
    []
  );

  useEffect(() => {
    return () => {
      inlayMat.dispose();
      stone.dispose();
      brass.dispose();
    };
  }, [inlayMat, stone, brass]);

  useFrame(() => {
    const s = sampleTimeline(scrollState.progress);
    _color.copy(GOLD).lerp(ICE, s.metal * 0.9);
    inlayMat.color.copy(_color).multiplyScalar(0.42 + s.halo * 1.0 + s.arch * 0.2);
    inlayMat.opacity = 0.4 + s.halo * 0.32;
  });

  const step1Y = FLOOR_Y + 0.06;
  const step2Y = FLOOR_Y + 0.185;
  const step3Y = FLOOR_Y + 0.4;
  const capY = FLOOR_Y + 0.665;

  return (
    <group>
      {/* Three-tier circular plinth */}
      <mesh position={[0, step1Y, 0]} material={stone}>
        <cylinderGeometry args={[5.6, 5.72, 0.12, 128]} />
      </mesh>
      <mesh position={[0, step2Y, 0]} material={stone}>
        <cylinderGeometry args={[4.55, 4.65, 0.13, 128]} />
      </mesh>
      <mesh position={[0, step3Y, 0]} material={stone}>
        <cylinderGeometry args={[3.25, 3.36, 0.3, 128]} />
      </mesh>
      <mesh position={[0, capY, 0]} material={stone}>
        <cylinderGeometry args={[2.74, 2.8, 0.23, 128]} />
      </mesh>

      {/* Fine champagne inlay rings + radial ticks */}
      <mesh position={[0, step3Y + 0.155, 0]} rotation={[Math.PI / 2, 0, 0]} material={inlayMat}>
        <torusGeometry args={[3.22, 0.016, 8, 192]} />
      </mesh>
      <mesh position={[0, capY + 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} material={inlayMat}>
        <torusGeometry args={[2.7, 0.019, 8, 192]} />
      </mesh>
      <mesh position={[0, capY + 0.122, 0]} rotation={[Math.PI / 2, 0, 0]} material={brass}>
        <torusGeometry args={[2.36, 0.035, 10, 160]} />
      </mesh>
      <mesh position={[0, capY + 0.13, 0]} rotation={[Math.PI / 2, 0, 0]} material={inlayMat}>
        <torusGeometry args={[1.55, 0.012, 8, 144]} />
      </mesh>

      {/* Floor inlays radiating into the hall */}
      {[7.4, 10.2, 13.4].map((r, i) => (
        <mesh
          key={r}
          position={[0, FLOOR_Y + 0.012, -3]}
          rotation={[Math.PI / 2, 0, 0]}
          material={inlayMat}
        >
          <torusGeometry args={[r, i === 0 ? 0.017 : 0.011, 6, 256]} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  The colonnade — a cathedral of precision                           */
/* ------------------------------------------------------------------ */

const COLUMN_X = 7.95;
const COLUMN_Z = [-2.2, -7.4, -12.6, -17.8, -23.0];
const SHAFT_HEIGHT = 17.3;

function Colonnade() {
  const entries = useMemo(() => {
    const list: { x: number; z: number; side: number }[] = [];
    for (const z of COLUMN_Z) {
      for (const side of [-1, 1]) list.push({ x: side * COLUMN_X, z, side });
    }
    return list;
  }, []);

  const { geos, mats, meshes, slitMat } = useMemo(() => {
    const shaft = createFlutedShaft(0.55, 0.66, SHAFT_HEIGHT);
    const plinth1 = new THREE.CylinderGeometry(0.99, 1.03, 0.16, 64);
    const plinth2 = new THREE.CylinderGeometry(0.85, 0.91, 0.22, 64);
    const collar = new THREE.CylinderGeometry(0.72, 0.74, 0.14, 64);
    const collarHi = new THREE.CylinderGeometry(0.6, 0.62, 0.12, 64);
    const capital1 = new THREE.CylinderGeometry(0.84, 0.76, 0.26, 64);
    const capital2 = new THREE.CylinderGeometry(1.06, 1.06, 0.16, 64);
    const slit = new THREE.BoxGeometry(0.028, 7.6, 0.028);

    const columnMat = new THREE.MeshPhysicalMaterial({
      color: '#0a0e13',
      metalness: 0.68,
      roughness: 0.36,
      clearcoat: 0.25,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.5,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#a98c64',
      metalness: 1,
      roughness: 0.34,
      envMapIntensity: 0.85,
    });
    const slits = new THREE.MeshBasicMaterial({
      color: GOLD.clone(),
      transparent: true,
      opacity: 0.6,
      toneMapped: false,
      fog: false,
    });

    const bottom = FLOOR_Y + 0.38;
    const top = bottom + SHAFT_HEIGHT;

    const shaftMesh = buildInstanced(shaft, columnMat, entries.length, (d, i) => {
      d.position.set(entries[i].x, bottom + SHAFT_HEIGHT / 2, entries[i].z);
    });
    const plinth1Mesh = buildInstanced(plinth1, columnMat, entries.length, (d, i) => {
      d.position.set(entries[i].x, FLOOR_Y + 0.08, entries[i].z);
    });
    const plinth2Mesh = buildInstanced(plinth2, trimMat, entries.length, (d, i) => {
      d.position.set(entries[i].x, FLOOR_Y + 0.16 + 0.11, entries[i].z);
    });
    const collarLow = buildInstanced(collar, trimMat, entries.length, (d, i) => {
      d.position.set(entries[i].x, bottom + 0.28, entries[i].z);
    });
    const collarHigh = buildInstanced(collarHi, trimMat, entries.length, (d, i) => {
      d.position.set(entries[i].x, top - 0.56, entries[i].z);
    });
    const cap1 = buildInstanced(capital1, columnMat, entries.length, (d, i) => {
      d.position.set(entries[i].x, top + 0.13, entries[i].z);
    });
    const cap2 = buildInstanced(capital2, trimMat, entries.length, (d, i) => {
      d.position.set(entries[i].x, top + 0.34, entries[i].z);
    });
    const slitsMesh = buildInstanced(slit, slits, entries.length, (d, i) => {
      const e = entries[i];
      d.position.set(e.x - e.side * 0.69, bottom + 7.2, e.z + 0.2);
    });

    const geos = { shaft, plinth1, plinth2, collar, collarHi, capital1, capital2, slit };
    const mats = { columnMat, trimMat };
    const meshes = [plinth1Mesh, plinth2Mesh, shaftMesh, collarLow, collarHigh, cap1, cap2, slitsMesh];
    return { geos, mats, meshes, slitMat: slits };
  }, [entries]);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => m.dispose());
      slitMat.dispose();
    };
  }, [geos, mats, slitMat]);

  useFrame((state) => {
    const s = sampleTimeline(scrollState.progress);
    const t = state.clock.elapsedTime;
    _color.copy(GOLD).lerp(ICE, s.metal * 0.9);
    slitMat.color.copy(_color).multiplyScalar((0.24 + s.arch * 0.9) * (0.9 + 0.1 * Math.sin(t * 0.9)));
    slitMat.opacity = 0.2 + s.arch * 0.45;
    mats.columnMat.envMapIntensity = lerp(0.28, 0.82, s.arch);
  });

  return (
    <group>
      {meshes.map((mesh, i) => (
        <primitive key={i} object={mesh} />
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Reflective obsidian floor                                          */
/* ------------------------------------------------------------------ */

function Floor() {
  const size = useThree((s) => s.size);
  const lowPower = size.width < 900;
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, FLOOR_Y, -5]} receiveShadow={false}>
      <planeGeometry args={[150, 150]} />
      <MeshReflectorMaterial
        resolution={lowPower ? 256 : 512}
        blur={[lowPower ? 160 : 260, 70]}
        mixBlur={0.95}
        mixStrength={lowPower ? 16 : 24}
        mirror={0.55}
        depthScale={1.15}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.35}
        roughness={0.72}
        metalness={0.5}
        color="#070a0e"
      />
    </mesh>
  );
}

export default function Architecture() {
  return (
    <>
      <color attach="background" args={['#04060a']} />
      <Halo />
      <Dais />
      <Colonnade />
      <Floor />
    </>
  );
}
