'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollState } from '@/lib/scrollState';
import { clamp, damp, lerp, sampleTimeline, smoothstep } from '@/lib/timeline';
import { frameForAspect, makeFramedView } from '@/lib/framing';

const _view = makeFramedView();
const GOLD = new THREE.Color('#ffd096');
const ICE = new THREE.Color('#93dcff');

/* ------------------------------------------------------------------ */
/*  Orbital chrome gimbals floating around the monument                */
/* ------------------------------------------------------------------ */

function OrbitRings() {
  const { size } = useThree();
  const group = useRef<THREE.Group>(null!);
  const tiltA = useRef<THREE.Group>(null!);
  const spinA = useRef<THREE.Group>(null!);
  const tiltB = useRef<THREE.Group>(null!);
  const spinB = useRef<THREE.Group>(null!);
  const tiltC = useRef<THREE.Group>(null!);
  const spinC = useRef<THREE.Group>(null!);
  const smoothVis = useRef(0);

  const mats = useMemo(() => {
    const chrome = new THREE.MeshPhysicalMaterial({
      color: '#d8dfe8',
      metalness: 1,
      roughness: 0.09,
      envMapIntensity: 1.9,
      transparent: true,
      opacity: 1,
      clearcoat: 0.6,
    });
    const gold = new THREE.MeshBasicMaterial({
      color: GOLD.clone(),
      transparent: true,
      opacity: 1,
      toneMapped: false,
      fog: false,
    });
    const ice = new THREE.MeshBasicMaterial({
      color: ICE.clone(),
      transparent: true,
      opacity: 1,
      toneMapped: false,
      fog: false,
    });
    return { chrome, gold, ice };
  }, []);

  const geos = useMemo(
    () => ({
      ringA: new THREE.TorusGeometry(3.32, 0.017, 12, 220),
      ringB: new THREE.TorusGeometry(3.82, 0.011, 10, 220),
      ringC: new THREE.TorusGeometry(2.96, 0.007, 8, 200, Math.PI * 1.25),
      bead: new THREE.SphereGeometry(0.055, 16, 12),
      beadSmall: new THREE.SphereGeometry(0.038, 12, 10),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [mats, geos]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const s = sampleTimeline(scrollState.progress);
    const aspect = size.width / Math.max(1, size.height);
    frameForAspect(s, aspect, _view);
    const motion = scrollState.reducedMotion ? 0.2 : 1;

    const macro = smoothstep(0.23, 0.3, s.p) * (1 - smoothstep(0.42, 0.48, s.p));
    const target = clamp(s.orbit, 0, 1) * (1 - macro);
    smoothVis.current = damp(smoothVis.current, target, 5, dt);
    const vis = smoothVis.current;

    group.current.visible = vis > 0.012;
    group.current.position.set(_view.toothX, _view.toothY + 0.05, 0);
    const scale = lerp(0.58, 1, vis);
    group.current.scale.setScalar(scale);

    const cool = s.metal;
    mats.chrome.opacity = clamp(vis, 0, 1);
    mats.gold.opacity = clamp(vis, 0, 1);
    mats.ice.opacity = clamp(vis * (0.55 + cool * 0.45), 0, 1);
    mats.gold.color.copy(GOLD).lerp(ICE, cool).multiplyScalar(1.8 + 0.3 * Math.sin(t * 1.5));
    mats.ice.color.copy(ICE).multiplyScalar(1.6 + 0.3 * Math.sin(t * 1.2 + 1.0));

    if (tiltA.current) {
      tiltA.current.rotation.set(1.12 + Math.sin(t * 0.21) * 0.07, 0.18, 0.42 + Math.cos(t * 0.17) * 0.05);
    }
    if (spinA.current) spinA.current.rotation.z += dt * 0.34 * motion;
    if (tiltB.current) {
      tiltB.current.rotation.set(-1.22 + Math.cos(t * 0.19) * 0.06, -0.35, -0.32 + Math.sin(t * 0.16) * 0.06);
    }
    if (spinB.current) spinB.current.rotation.z -= dt * 0.27 * motion;
    if (tiltC.current) {
      tiltC.current.rotation.set(0.55 + Math.sin(t * 0.18 + 1) * 0.1, 0.7, 1.1 + Math.cos(t * 0.2) * 0.08);
    }
    if (spinC.current) spinC.current.rotation.z += dt * 0.18 * motion;
  });

  return (
    <group ref={group} visible={false}>
      <group ref={tiltA}>
        <group ref={spinA}>
          <mesh geometry={geos.ringA} material={mats.chrome} />
          <mesh geometry={geos.bead} material={mats.gold} position={[3.32, 0, 0]} />
          <mesh geometry={geos.beadSmall} material={mats.chrome} position={[0, 3.32, 0]} />
        </group>
      </group>
      <group ref={tiltB}>
        <group ref={spinB}>
          <mesh geometry={geos.ringB} material={mats.chrome} />
          <mesh geometry={geos.beadSmall} material={mats.ice} position={[-3.82, 0, 0]} />
        </group>
      </group>
      <group ref={tiltC}>
        <group ref={spinC}>
          <mesh geometry={geos.ringC} material={mats.chrome} />
        </group>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Holographic scan planes revealed in the exploded view              */
/* ------------------------------------------------------------------ */

function ScanRings() {
  const { size } = useThree();
  const root = useRef<THREE.Group>(null!);
  const ringA = useRef<THREE.Group>(null!);
  const ringB = useRef<THREE.Group>(null!);
  const ringC = useRef<THREE.Group>(null!);
  const smooth = useRef(0);
  const smoothE = useRef(0);

  const mats = useMemo(() => {
    const main = new THREE.MeshBasicMaterial({
      color: ICE.clone(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    });
    const faint = new THREE.MeshBasicMaterial({
      color: ICE.clone(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    });
    const amber = new THREE.MeshBasicMaterial({
      color: GOLD.clone(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    });
    return { main, faint, amber };
  }, []);

  const geos = useMemo(
    () => ({
      arcMain: new THREE.TorusGeometry(2.96, 0.02, 8, 128, Math.PI * 1.36),
      arcFaint: new THREE.TorusGeometry(3.12, 0.007, 6, 160),
      arcAmber: new THREE.TorusGeometry(2.82, 0.012, 6, 96, Math.PI * 0.42),
      inner: new THREE.TorusGeometry(2.5, 0.006, 6, 128, Math.PI * 0.8),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [mats, geos]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const s = sampleTimeline(scrollState.progress);
    const aspect = size.width / Math.max(1, size.height);
    frameForAspect(s, aspect, _view);
    const motion = scrollState.reducedMotion ? 0.25 : 1;

    smoothE.current = damp(smoothE.current, s.explode, 5.5, dt);
    const e = smoothE.current;
    const vis = smoothstep(0.2, 0.82, s.explode);
    smooth.current = damp(smooth.current, vis, 5.5, dt);
    const a = smooth.current;

    root.current.visible = a > 0.01;
    root.current.position.set(_view.toothX, _view.toothY, 0);
    root.current.rotation.set(0.18, 0.28 + 0.05 * Math.sin(t * 0.3), -0.06);

    // Rings hover inside the gaps between the exploded slabs
    if (ringA.current) ringA.current.position.y = lerp(0.0, 2.55, e) + 0.03 * Math.sin(t * 0.9) * motion;
    if (ringB.current) ringB.current.position.y = lerp(0.0, -0.24, e) + 0.03 * Math.sin(t * 0.8 + 1.7) * motion;
    if (ringC.current) ringC.current.position.y = lerp(0.0, 1.1, e) + 0.05 * Math.sin(t * 0.6 + 0.5) * motion;

    const pulse = 0.82 + 0.18 * Math.sin(t * 1.35);
    mats.main.color.copy(ICE).lerp(GOLD, 0.12).multiplyScalar(2.3 * pulse);
    mats.faint.color.copy(ICE).multiplyScalar(1.3);
    mats.amber.color.copy(GOLD).multiplyScalar(2.4 * (0.85 + 0.15 * Math.sin(t * 1.8 + 1)));
    mats.main.opacity = a * 0.9;
    mats.faint.opacity = a * 0.5;
    mats.amber.opacity = a * 0.95;

    if (ringA.current) {
      ringA.current.rotation.y += dt * 0.32 * motion;
      ringA.current.scale.setScalar(lerp(0.65, 1, a));
    }
    if (ringB.current) {
      ringB.current.rotation.y -= dt * 0.24 * motion;
      ringB.current.scale.setScalar(lerp(0.65, 1, a));
    }
    if (ringC.current) {
      ringC.current.rotation.y += dt * 0.16 * motion;
      ringC.current.scale.setScalar(lerp(0.72, 1, a));
    }
  });

  return (
    <group ref={root} visible={false}>
      <group ref={ringA}>
        <mesh geometry={geos.arcMain} material={mats.main} />
        <mesh geometry={geos.arcMain} material={mats.main} rotation-z={Math.PI * 1.02} />
        <mesh geometry={geos.arcFaint} material={mats.faint} rotation-z={0.7} />
        <mesh geometry={geos.arcAmber} material={mats.amber} rotation-z={2.2} />
      </group>
      <group ref={ringB} rotation-y={0.9}>
        <mesh geometry={geos.arcMain} material={mats.main} rotation-z={1.4} />
        <mesh geometry={geos.arcMain} material={mats.main} rotation-z={1.4 + Math.PI * 1.02} />
        <mesh geometry={geos.arcFaint} material={mats.faint} rotation-z={-0.4} />
        <mesh geometry={geos.arcAmber} material={mats.amber} rotation-z={0.3} />
      </group>
      <group ref={ringC} rotation-y={-0.6}>
        <mesh geometry={geos.inner} material={mats.main} />
        <mesh geometry={geos.inner} material={mats.faint} rotation-z={Math.PI + 0.4} />
        <mesh geometry={geos.arcFaint} material={mats.faint} rotation-z={2.4} />
      </group>
    </group>
  );
}

export default function Orbitals() {
  return (
    <>
      <OrbitRings />
      <ScanRings />
    </>
  );
}
