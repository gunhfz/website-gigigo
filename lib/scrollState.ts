/**
 * Mutable, render-free bridge between the DOM scroll world (GSAP / Lenis)
 * and the WebGL world (sampled inside useFrame at 60 fps).
 */
export const scrollState = {
  /** Normalised page progress, 0 → 1 */
  progress: 0,
  /** Normalised pointer, -1 → 1 */
  pointerX: 0,
  pointerY: 0,
  /** 0 = entrance, 1 = exploration, 2 = reveal */
  chapter: 0,
  reducedMotion: false,
  ready: false,
  /** True when the visitor is on a coarse pointer / phone */
  coarse: false,
};

export const CHAPTER_STARTS = [0.035, 0.47, 0.875] as const;
export const CHAPTER_THRESHOLDS = [0.325, 0.75] as const;

export function chapterForProgress(p: number): number {
  if (p < CHAPTER_THRESHOLDS[0]) return 0;
  if (p < CHAPTER_THRESHOLDS[1]) return 1;
  return 2;
}
