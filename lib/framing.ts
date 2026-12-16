import type { TimelineSample } from './timeline';
import { clamp, lerp, smoothstep } from './timeline';

export interface FramedView {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  toothX: number;
  toothY: number;
  /** 0 = desktop framing, 1 = tight portrait framing */
  portrait: number;
}

export function portraitFactor(aspect: number) {
  return 1 - smoothstep(0.74, 1.12, aspect);
}

/**
 * Adapts the desktop cinematic choreography to narrow portrait screens:
 * subject and camera drift toward the centre, distance opens up and the
 * lens widens so the sculpture stays legible behind stacked typography.
 */
export function frameForAspect(s: TimelineSample, aspect: number, out: FramedView): FramedView {
  const m = portraitFactor(aspect);
  const xSubject = lerp(1, 0.16, m);
  const xCamera = lerp(1, 0.22, m);
  const xLook = lerp(1, 0.16, m);

  out.toothX = s.toothX * xSubject;
  out.toothY = s.toothY + m * 0.15;

  const lx = s.look[0] * xLook;
  const ly = s.look[1] - m * 0.35;
  const lz = s.look[2];
  const distMul = 1 + m * (0.46 + clamp(0.8 - aspect, 0, 0.4) * 0.55);

  out.look[0] = lx;
  out.look[1] = ly;
  out.look[2] = lz;
  out.pos[0] = lx + (s.pos[0] * xCamera - lx) * distMul;
  out.pos[1] = ly + (s.pos[1] - ly) * distMul;
  out.pos[2] = lz + (s.pos[2] - lz) * distMul;
  out.fov = s.fov + m * 3.5;
  out.portrait = m;
  return out;
}

export function makeFramedView(): FramedView {
  return { pos: [0, 0, 15], look: [0, 0, 0], fov: 33, toothX: 0, toothY: 0, portrait: 0 };
}
