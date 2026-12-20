import React from 'react';
import {Composition} from 'remotion';
import {ZelvaPorch} from './ZelvaPorch';

export const RemotionRoot = () => (
  <>
    <Composition
      id="ZelvaPorch"
      component={ZelvaPorch}
      durationInFrames={2406}
      fps={30}
      width={720}
      height={1280}
    />
  </>
);
