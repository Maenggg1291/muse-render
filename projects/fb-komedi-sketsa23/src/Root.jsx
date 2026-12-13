import React from 'react';
import { Composition } from 'remotion';
import { KomediFotografer, FOTOGRAFER_TOTAL } from './KomediFotografer.tsx';
export const RemotionRoot = () => (
  <>
    <Composition id="KomediFotografer" component={KomediFotografer} width={720} height={1280} fps={30} durationInFrames={FOTOGRAFER_TOTAL} />
  </>
);
