'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { scrollState } from '@/lib/scrollState';
import { sampleTimeline } from '@/lib/timeline';

const WARM_LIGHT = new THREE.Color('#ffdfb8');
const COOL_LIGHT = new THREE.Color('#9fd7ff');
const KEY_LIGHT = new THREE.Color('#ffead2');
const KEY_LIGHT_WARM = new THREE.Color('#ffe4bf');
const COOL_WHITE = new THREE.Color('#d7ebff');
const STAGE_COOL = new THREE.Color('#cfe2ff');

/* ------------------------------------------------------------------ */
/*  Studio lighting rig                                                */
/* ------------------------------------------------------------------ */

function Lights() {
  const key = useRef<THREE.DirectionalLight>(null!);
  const rimCool = useRef<THREE.DirectionalLight>(null!);
  const rimWarm = useRef<THREE.DirectionalLight>(null!);
  const fill = useRef<THREE.DirectionalLight>(null!);
  const stageLeft = useRef<THREE.PointLight>(null!);
  const stageRight = useRef<THREE.PointLight>(null!);

  useFrame((state) => {
    const s = sampleTimeline(scrollState.progress);
    const t = state.clock.elapsedTime;
    const pulse = 1 + Math.sin(t * 0.6) * 0.025;

    if (key.current) {
      key.current.intensity = (0.95 + 0.75 * (1 - s.metal * 0.5) + 0.5 * s.arch) * pulse;
      key.current.color.copy(KEY_LIGHT).lerp(KEY_LIGHT_WARM, s.arch * 0.7);
    }
    if (rimCool.current) {
      rimCool.current.intensity = 0.75 + 1.55 * s.metal + 0.35 * s.halo - 0.1 * s.arch;
      rimCool.current.color.copy(COOL_LIGHT).lerp(COOL_WHITE, s.arch * 0.5);
    }
    if (rimWarm.current) {
      rimWarm.current.intensity = 0.65 + 1.15 * s.arch + 0.55 * s.halo;
    }
    if (fill.current) {
      // Lifts the dark chrome slabs so the exploded architecture stays legible.
      fill.current.intensity = 0.16 + 0.14 * (1 - s.metal) + 0.85 * s.explode + 0.2 * s.metal;
    }
    if (stageLeft.current) {
      stageLeft.current.intensity = 9 + s.arch * 30 + s.halo * 8;
      stageLeft.current.color.copy(COOL_LIGHT).lerp(STAGE_COOL, 0.3);
    }
    if (stageRight.current) {
      stageRight.current.intensity = 8 + s.arch * 32 + s.halo * 8;
      stageRight.current.color.copy(WARM_LIGHT);
    }
  });

  return (
    <>
      <hemisphereLight args={['#8fa8c8', '#05070a', 0.1]} />
      <directionalLight ref={key} position={[5.2, 8.5, 7.5]} color="#ffead2" intensity={1.7} />
      <directionalLight ref={rimCool} position={[-6.5, 4.5, -4.5]} color="#9ccfff" intensity={1.4} />
      <directionalLight ref={rimWarm} position={[6.5, 1.8, -5.5]} color="#ffc48a" intensity={1.3} />
      <directionalLight ref={fill} position={[-1.8, -1.2, 9.5]} color="#dbe6f5" intensity={0.2} />
      <pointLight ref={stageLeft} position={[-7.6, 2.8, -5.2]} distance={28} decay={2} color="#a6d6ff" />
      <pointLight ref={stageRight} position={[7.6, 2.4, -5.8]} distance={28} decay={2} color="#ffdcb2" />
      <pointLight position={[2.5, 6.8, 5.5]} intensity={16} distance={24} decay={2} color="#fff1df" />
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Procedural studio environment (IBL) — no external HDRs             */
/* ------------------------------------------------------------------ */

function StudioIBL() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.95}>
      <color attach="background" args={['#020304']} />
      {/* Cathedral-length overhead softbox */}
      <Lightformer form="rect" intensity={3.6} color="#fff1e0" position={[0, 7.5, 1]} scale={[7.5, 1.8, 1]} />
      {/* Cool editorial strip, camera left */}
      <Lightformer form="rect" intensity={2.5} color="#8ec8ff" position={[-6.5, 1.6, 2.5]} scale={[0.85, 8.5, 1]} />
      {/* Warm champagne strip, camera right */}
      <Lightformer form="rect" intensity={2.9} color="#ffd0a0" position={[6.5, 1.2, 2]} scale={[0.95, 9, 1]} />
      {/* Circular halo bounce behind the sculpture */}
      <Lightformer form="ring" intensity={2.0} color="#ffdcb4" position={[0, 1.6, -7.5]} scale={7.2} />
      {/* Small crisp kickers for wet-look specular points */}
      <Lightformer form="circle" intensity={2.6} color="#fffaf3" position={[2.4, 3.6, 8]} scale={0.85} />
      <Lightformer form="circle" intensity={1.6} color="#bcd8ff" position={[-3.3, 2.4, 7]} scale={0.6} />
      {/* Broad low-intensity cyclorama, camera side — gives liquid-metal reflections a soft grey gradient instead of pure black */}
      <Lightformer form="rect" intensity={0.42} color="#b6c4d8" position={[0, 0.6, 11]} scale={[18, 12, 1]} />
      {/* Floor bounce */}
      <Lightformer form="rect" intensity={0.55} color="#5f738d" position={[0, -5.5, 2]} scale={[12, 5, 1]} />
    </Environment>
  );
}

/* ------------------------------------------------------------------ */
/*  Volumetric light shafts                                            */
/* ------------------------------------------------------------------ */

const BEAM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying vec3 vLocal;
  void main() {
    vUv = uv;
    vLocal = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const BEAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying vec3 vLocal;

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    float facing = abs(dot(normalize(vNormalW), V));
    float soft = pow(clamp(facing, 0.0, 1.0), 1.5) * 0.8 + 0.2;
    float ang = atan(vLocal.z, vLocal.x);
    float rays = 0.62
      + 0.20 * sin(ang * 9.0 + uTime * 0.09)
      + 0.11 * sin(ang * 17.0 - uTime * 0.06 + 1.2)
      + 0.08 * sin(ang * 4.0 + uTime * 0.04 + 2.4);
    float vertical = smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.58, 1.0, vUv.y) * 0.62);
    vertical *= 0.86 + 0.14 * sin(vUv.y * 26.0 - uTime * 0.42);
    float alpha = soft * rays * vertical * uOpacity;
    gl_FragColor = vec4(uColor * (0.72 + rays * 0.5), alpha);
  }
`;

function GodRays() {
  const outerMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX,
        fragmentShader: BEAM_FRAGMENT,
        uniforms: {
          uColor: { value: new THREE.Color('#ffe0b8') },
          uTime: { value: 0 },
          uOpacity: { value: 0.25 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      }),
    []
  );
  const innerMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX,
        fragmentShader: BEAM_FRAGMENT,
        uniforms: {
          uColor: { value: new THREE.Color('#fff0dd') },
          uTime: { value: 0 },
          uOpacity: { value: 0.2 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      outerMat.dispose();
      innerMat.dispose();
    };
  }, [outerMat, innerMat]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const s = sampleTimeline(scrollState.progress);
    const cool = s.metal * 0.45;
    outerMat.uniforms.uTime.value = t;
    innerMat.uniforms.uTime.value = t * 1.12 + 3.0;
    outerMat.uniforms.uOpacity.value = (0.045 + s.rays * 0.14) * (1 - cool * 0.55);
    innerMat.uniforms.uOpacity.value = (0.03 + s.rays * 0.085) * (1 - cool * 0.45);
    outerMat.uniforms.uColor.value.copy(WARM_LIGHT).lerp(COOL_LIGHT, cool * 0.45);
    innerMat.uniforms.uColor.value.copy(WARM_LIGHT).lerp(new THREE.Color('#ffffff'), 0.45).lerp(COOL_LIGHT, cool * 0.4);
  });

  return (
    <group position={[0, 3.4, -5.6]}>
      <mesh material={outerMat} renderOrder={2}>
        <cylinderGeometry args={[1.15, 3.9, 15.6, 64, 20, true]} />
      </mesh>
      <mesh material={innerMat} position={[0, 0.15, 0.1]} scale={[0.55, 0.95, 0.55]} renderOrder={3}>
        <cylinderGeometry args={[1.15, 3.9, 15.6, 48, 12, true]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/*  Floating dust / bokeh particles                                    */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PARTICLE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec3 p = position;
    float span = 14.6;
    p.y = mod(p.y + 4.8 + uTime * (0.07 + 0.09 * aPhase), span) - 4.8;
    p.x += sin(uTime * 0.13 + aPhase * 9.0) * 0.45;
    p.z += cos(uTime * 0.11 + aPhase * 6.0) * 0.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float dist = max(1.0, -mv.z);
    gl_PointSize = min(64.0, uSize * uPixelRatio * aSize * (9.0 / dist) + aSize * 1.5 * uPixelRatio);
    vTwinkle = 0.55 + 0.45 * sin(uTime * 0.7 + aPhase * 18.0);
    vColor = aColor;
    gl_Position = projectionMatrix * mv;
  }
`;

const PARTICLE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float halo = smoothstep(0.5, 0.05, d);
    halo = pow(halo, 2.4);
    float core = smoothstep(0.16, 0.0, d);
    float alpha = (halo * 0.7 + core * 0.45) * uOpacity * (0.45 + vTwinkle * 0.75);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(vColor * (0.9 + vTwinkle * 1.7), alpha);
  }
`;

function Particles() {
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const count = size.width < 820 ? 300 : 620;

  const geometry = useMemo(() => {
    const rand = mulberry32(20261215);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const siz = new Float32Array(count);
    const pha = new Float32Array(count);
    const warm = new THREE.Color('#ffe3bf');
    const ice = new THREE.Color('#a5d7ff');
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const beamDust = rand() < 0.68;
      const radius = beamDust ? Math.pow(rand(), 0.72) * 5.2 : 3.5 + rand() * 6.5;
      const angle = rand() * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = -1.2 + Math.sin(angle) * radius * 0.95 + (rand() - 0.5) * 2.5;
      const y = -4.8 + rand() * 14.6;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const big = rand() > 0.93;
      siz[i] = big ? 1.5 + rand() * 1.1 : 0.22 + Math.pow(rand(), 1.6) * 0.85;
      pha[i] = rand();
      c.copy(warm).lerp(ice, rand() * 0.55);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(siz, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(pha, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 16);
    return g;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PARTICLE_VERTEX,
        fragmentShader: PARTICLE_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uSize: { value: 8.5 },
          uOpacity: { value: 0.6 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state) => {
    const s = sampleTimeline(scrollState.progress);
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
    material.uniforms.uSize.value = size.width < 820 ? 10.5 : 8.5;
    material.uniforms.uOpacity.value = 0.42 + s.rays * 0.32 + s.halo * 0.08;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

/* ------------------------------------------------------------------ */
/*  Export                                                             */
/* ------------------------------------------------------------------ */

export default function StudioEnvironment() {
  return (
    <>
      <fogExp2 attach="fog" args={['#04060a', 0.012]} />
      <StudioIBL />
      <Lights />
      <GodRays />
      <Particles />
    </>
  );
}
