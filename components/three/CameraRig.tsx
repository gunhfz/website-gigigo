'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollState } from '@/lib/scrollState';
import { sampleTimeline, damp, smoothstep } from '@/lib/timeline';
import { frameForAspect, makeFramedView } from '@/lib/framing';

const _view = makeFramedView();
const _target = new THREE.Vector3();

export default function CameraRig() {
  const { camera, size } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const initialized = useRef(false);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const aspect = size.width / Math.max(1, size.height);
    const sample = sampleTimeline(scrollState.progress);
    frameForAspect(sample, aspect, _view);

    const p = _view.pos;
    const l = _view.look;
    const time = state.clock.elapsedTime;
    const motion = scrollState.reducedMotion ? 0.15 : 1;

    const targetX = scrollState.pointerX;
    const targetY = scrollState.pointerY;
    const px = (pointer.current.x = damp(pointer.current.x, targetX, 2.6, dt));
    const py = (pointer.current.y = damp(pointer.current.y, targetY, 2.6, dt));

    // Macro perspectives respond more intimately to the pointer
    const macro = smoothstep(0.23, 0.31, sample.p) * (1 - smoothstep(0.42, 0.49, sample.p));
    const parallax = (1 + macro * 1.8) * motion;

    const breatheX = Math.sin(time * 0.23) * 0.055 * motion;
    const breatheY = Math.cos(time * 0.19) * 0.04 * motion;

    camera.position.set(
      p[0] + px * 0.38 * parallax + breatheX,
      p[1] - py * 0.24 * parallax + breatheY,
      p[2]
    );
    _target.set(
      l[0] + px * 0.12 * parallax,
      l[1] - py * 0.07 * parallax,
      l[2]
    );
    camera.lookAt(_target);

    if (camera instanceof THREE.PerspectiveCamera) {
      const nextFov = _view.fov + Math.sin(time * 0.17) * 0.08 * motion;
      if (!initialized.current || Math.abs(camera.fov - nextFov) > 0.005) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
        initialized.current = true;
      }
    }
  });

  return null;
}
