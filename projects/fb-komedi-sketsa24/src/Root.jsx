import React from 'react';
import { Composition } from 'remotion';
import { KomediTahunBaru, TAHUNBARU_TOTAL } from './KomediTahunBaru.tsx';
export const RemotionRoot = () => (
  <>
    <Composition id="KomediTahunBaru" component={KomediTahunBaru} width={720} height={1280} fps={30} durationInFrames={TAHUNBARU_TOTAL} />
  </>
);
