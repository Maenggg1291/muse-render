import React from 'react';
import {Composition} from 'remotion';
import {ZelvaBeaumont} from './ZelvaBeaumont';

export const RemotionRoot = () => (
  <>
    <Composition
      id="ZelvaBeaumont"
      component={ZelvaBeaumont}
      durationInFrames={2550}
      fps={30}
      width={720}
      height={1280}
    />
  </>
);
