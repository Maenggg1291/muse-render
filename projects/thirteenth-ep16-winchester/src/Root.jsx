import React from 'react';
import {Composition} from 'remotion';
import {ZelvaWinchester} from './ZelvaWinchester';

export const RemotionRoot = () => (
  <>
    <Composition
      id="ZelvaWinchester"
      component={ZelvaWinchester}
      durationInFrames={2436}
      fps={30}
      width={720}
      height={1280}
    />
  </>
);
