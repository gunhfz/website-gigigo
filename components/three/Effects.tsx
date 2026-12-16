'use client';

import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useThree } from '@react-three/fiber';

/**
 * Minimal, filmic grading: mipmap bloom on the halo/glow accents, ACES tone
 * mapping, and nothing else — lens vignette and grain live in CSS so the GPU
 * stays free for the sculpture and the hall.
 */
export default function Effects() {
  const size = useThree((s) => s.size);
  const light = size.width < 900;

  return (
    <EffectComposer multisampling={light ? 0 : 2} enableNormalPass={false}>
      <Bloom
        mipmapBlur
        intensity={light ? 0.55 : 0.62}
        luminanceThreshold={0.92}
        luminanceSmoothing={0.28}
        radius={0.68}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
