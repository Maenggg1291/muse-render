import React from 'react';
import { Composition } from 'remotion';
import { KomediAlumni, ALUMNI_TOTAL } from './KomediAlumni.tsx';
import { KomediMeme22, MEME22_TOTAL } from './KomediMeme22.tsx';
export const RemotionRoot = () => (
  <>
    <Composition id="KomediAlumni" component={KomediAlumni} width={720} height={1280} fps={30} durationInFrames={ALUMNI_TOTAL} />
    <Composition id="KomediMeme22" component={KomediMeme22} width={720} height={1280} fps={30} durationInFrames={MEME22_TOTAL} />
  </>
);
