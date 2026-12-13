import React from 'react';
import { Composition } from 'remotion';
import { KomediKursi, KURSI_TOTAL } from './KomediKursi.tsx';

export const RemotionRoot = () => (
  <>
    <Composition
      id="KomediKursi"
      component={KomediKursi}
      width={720}
      height={1280}
      fps={30}
      durationInFrames={KURSI_TOTAL}
    />
  </>
);
