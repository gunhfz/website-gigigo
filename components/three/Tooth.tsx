'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { loadToothAssets, type ToothAssets } from '@/lib/toothGeometry';
import { scrollState } from '@/lib/scrollState';
import { damp, lerp, sampleTimeline, smoothstep } from '@/lib/timeline';
import { frameForAspect, makeFramedView } from '@/lib/framing';

const _view = makeFramedView();

const PORCELAIN = new THREE.Color('#e9e0d4');
const CHROME = new THREE.Color('#ccd6e4');
const RIM_WARM = new THREE.Color('#ffd6aa');
const RIM_COOL = new THREE.Color('#9fd5ff');

type PatchedUniforms = {
  uCutStrength: { value: number };
  uRimStrength: { value: number };
  uRimColor: { value: THREE.Color };
};

function createPorcelainMaterial(uniforms: { current: PatchedUniforms | null }) {
  const material = new THREE.MeshPhysicalMaterial({
    color: PORCELAIN.clone(),
    roughness: 0.17,
    metalness: 0.01,
    clearcoat: 1,
    clearcoatRoughness: 0.045,
    ior: 1.62,
    reflectivity: 0.68,
    specularIntensity: 1,
    specularColor: new THREE.Color('#fff6ea'),
    iridescence: 0.18,
    iridescenceIOR: 1.34,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 440,
    sheen: 0.32,
    sheenColor: new THREE.Color('#ffe4c4'),
    sheenRoughness: 0.4,
    envMapIntensity: 1.0,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCutColor = { value: new THREE.Color('#b9834c') };
    shader.uniforms.uCutStrength = { value: 0 };
    shader.uniforms.uRimColor = { value: RIM_WARM.clone() };
    shader.uniforms.uRimStrength = { value: 0.12 };
    uniforms.current = shader.uniforms as unknown as PatchedUniforms;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aCut;
varying float vCut;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vCut = aCut;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vCut;
uniform vec3 uCutColor;
uniform float uCutStrength;
uniform vec3 uRimColor;
uniform float uRimStrength;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float gigaCutMask = clamp(vCut * uCutStrength, 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, uCutColor, gigaCutMask);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.3, gigaCutMask);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.86, gigaCutMask);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float gigaNdotV = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
float gigaRim = pow(1.0 - gigaNdotV, 2.9);
totalEmissiveRadiance += uRimColor * gigaRim * uRimStrength;
totalEmissiveRadiance += uCutColor * gigaCutMask * 0.05;`
      );
  };
  material.customProgramCacheKey = () => 'gigigo-porcelain-v4';
  return material;
}

function ToothModel({ assets }: { assets: ToothAssets }) {
  const { size } = useThree();
  const group = useRef<THREE.Group>(null!);
  const fullRef = useRef<THREE.Mesh>(null!);
  const topRef = useRef<THREE.Mesh>(null!);
  const midRef = useRef<THREE.Mesh>(null!);
  const rootsRef = useRef<THREE.Mesh>(null!);
  const coreRef = useRef<THREE.Mesh>(null!);
  const uniforms = useRef<PatchedUniforms | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const state = useRef({ explode: 0, metal: 0 });

  const material = useMemo(() => createPorcelainMaterial(uniforms), []);
  const coreMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.55, 0.82, 0.36),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      material.dispose();
      coreMaterial.dispose();
    };
  }, [material, coreMaterial]);

  useFrame((root, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = root.clock.elapsedTime;
    const aspect = size.width / Math.max(1, size.height);
    const sample = sampleTimeline(scrollState.progress);
    frameForAspect(sample, aspect, _view);

    const motion = scrollState.reducedMotion ? 0.18 : 1;
    const px = (pointer.current.x = damp(pointer.current.x, scrollState.pointerX, 3.2, dt));
    const py = (pointer.current.y = damp(pointer.current.y, scrollState.pointerY, 3.2, dt));

    // Silky secondary motion on the big transformations
    const e = (state.current.explode = damp(state.current.explode, sample.explode, 5.2, dt));
    const m = (state.current.metal = damp(state.current.metal, sample.metal, 4.4, dt));
    const exploded = smoothstep(0, 1, e);

    const macro =
      smoothstep(0.23, 0.3, sample.p) * (1 - smoothstep(0.41, 0.48, sample.p));

    // Monumental hover + pointer-responsive tilt
    const hover = Math.sin(time * 0.52) * 0.055 * motion * (1 - exploded * 0.6);
    group.current.position.set(_view.toothX, _view.toothY + hover, 0);
    group.current.rotation.y =
      sample.yaw +
      Math.sin(time * 0.24) * 0.06 * motion +
      px * (0.14 + macro * 0.08) * motion;
    group.current.rotation.x = py * 0.055 * motion + Math.sin(time * 0.31) * 0.012 * motion;
    group.current.rotation.z = sample.roll + px * 0.025 * motion;

    // Material story: porcelain → liquid alloy → porcelain
    material.color.copy(PORCELAIN).lerp(CHROME, m);
    material.metalness = lerp(0.01, 0.96, m);
    material.roughness = lerp(0.17, 0.07, m);
    material.iridescence = lerp(0.18, 1, m);
    material.iridescenceIOR = lerp(1.34, 1.9, m);
    material.iridescenceThicknessMinimum = 180;
    material.iridescenceThicknessMaximum = lerp(440, 600, m);
    material.envMapIntensity = lerp(1.0, 1.9, m) + sample.arch * 0.05;
    material.sheen = lerp(0.32, 0.02, m);
    material.clearcoat = lerp(1, 0.86, m);
    material.clearcoatRoughness = lerp(0.045, 0.028, m);

    if (uniforms.current) {
      uniforms.current.uCutStrength.value = smoothstep(0.04, 0.55, e);
      uniforms.current.uRimStrength.value = lerp(0.08, 0.32, m) + sample.arch * 0.035;
      uniforms.current.uRimColor.value.copy(RIM_WARM).lerp(RIM_COOL, m);
    }

    // Seamless swap: monolithic tooth <-> precision-milled slabs
    const isExploded = e > 0.002;
    if (fullRef.current) fullRef.current.visible = !isExploded;
    if (topRef.current) {
      topRef.current.visible = isExploded;
      topRef.current.position.set(
        0.17 * e,
        1.12 * e + Math.sin(time * 0.68) * 0.055 * e * motion,
        0.03 * e
      );
      topRef.current.rotation.set(0, 0.055 * e, 0.06 * e);
    }
    if (midRef.current) {
      midRef.current.visible = isExploded;
      midRef.current.position.set(-0.06 * e, 0.03 * e + Math.sin(time * 0.71 + 1.4) * 0.025 * e * motion, 0);
      midRef.current.rotation.set(0, -0.01 * e, -0.014 * e);
    }
    if (rootsRef.current) {
      rootsRef.current.visible = isExploded;
      rootsRef.current.position.set(
        0.035 * e,
        -1.3 * e + Math.sin(time * 0.63 + 2.2) * 0.05 * e * motion,
        0
      );
      rootsRef.current.rotation.set(0, -0.035 * e, -0.058 * e);
    }

    // Glowing pulp filament, revealed between the slabs
    const coreAlpha = smoothstep(0.05, 0.52, e);
    coreMaterial.opacity = coreAlpha * (0.55 + 0.07 * Math.sin(time * 2.2));
    if (coreRef.current) coreRef.current.visible = coreAlpha > 0.01;
  });

  return (
    <group ref={group}>
      <mesh ref={fullRef} geometry={assets.full} material={material} frustumCulled={false} />
      <mesh ref={topRef} geometry={assets.pieceTop} material={material} visible={false} frustumCulled={false} />
      <mesh ref={midRef} geometry={assets.pieceMid} material={material} visible={false} frustumCulled={false} />
      <mesh ref={rootsRef} geometry={assets.pieceRoots} material={material} visible={false} frustumCulled={false} />
      <mesh ref={coreRef} geometry={assets.core} material={coreMaterial} visible={false} frustumCulled={false} />
    </group>
  );
}

export default function Tooth() {
  const [assets, setAssets] = useState<ToothAssets | null>(null);

  useEffect(() => {
    let alive = true;
    loadToothAssets()
      .then((loaded) => {
        if (alive) setAssets(loaded);
      })
      .catch((err) => console.error('[GIGIGO]', err));
    return () => {
      alive = false;
    };
  }, []);

  if (!assets) return null;
  return <ToothModel assets={assets} />;
}
