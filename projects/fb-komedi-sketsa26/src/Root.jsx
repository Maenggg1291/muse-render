import React from 'react';
import { Composition } from 'remotion';
import { KomediTanaman, TANAMAN_TOTAL } from './KomediTanaman.tsx';

export const RemotionRoot = () => (
  <>
    <Composition
      id="KomediTanaman"
      component={KomediTanaman}
      width={720}
      height={1280}
      fps={30}
      durationInFrames={TANAMAN_TOTAL}
    />
  </>
);
