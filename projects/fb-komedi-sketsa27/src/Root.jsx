import React from 'react';
import { Composition } from 'remotion';
import { KomediBensin, BENSIN_TOTAL } from './KomediBensin.tsx';
export const RemotionRoot = () => (
  <Composition id="KomediBensin" component={KomediBensin} durationInFrames={BENSIN_TOTAL} fps={30} width={720} height={1280} />
);
