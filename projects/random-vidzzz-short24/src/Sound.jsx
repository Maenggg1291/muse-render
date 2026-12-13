import React from 'react';
import { Audio } from 'remotion';
import vo from '../voiceover.wav';

// Short #05: narasi saja (keputusan riset tren — tidak ada lagu tren yang
// cocok & tersedia resmi di library audio YouTube). Satu stem VO, tanpa
// musik/SFX, jadi tidak ada ducking.
export const Sound = () => {
  return <Audio src={vo} volume={1} />;
};
