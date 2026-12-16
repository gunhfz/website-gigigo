'use client';

import { Suspense, memo } from 'react';
import { Canvas } from '@react-three/fiber';
import CameraRig from './CameraRig';
import Tooth from './Tooth';
import Architecture from './Architecture';
import StudioEnvironment from './StudioEnvironment';
import Orbitals from './Orbitals';
import Effects from './Effects';

function WebGLFallback() {
  return (
    <div className="webgl-fallback" aria-hidden="true">
      <div className="webgl-fallback__ring" />
      <div className="webgl-fallback__glow" />
    </div>
  );
}

function SceneCanvas() {
  return (
    <div className="canvas-shell" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 33, near: 0.1, far: 240, position: [1.65, -0.85, 16.6] }}
        gl={{
          antialias: false,
          alpha: false,
          stencil: false,
          powerPreference: 'high-performance',
        }}
        fallback={<WebGLFallback />}
      >
        <Suspense fallback={null}>
          <CameraRig />
          <StudioEnvironment />
          <Architecture />
          <Tooth />
          <Orbitals />
          <Effects />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default memo(SceneCanvas);
