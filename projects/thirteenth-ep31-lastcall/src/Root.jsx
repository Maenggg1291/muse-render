import React from 'react';
import {Composition} from 'remotion';
import {ZelvaLastCall} from './ZelvaLastCall';

export const RemotionRoot = () => (
  <>
    <Composition
      id="ZelvaLastCall"
      component={ZelvaLastCall}
      durationInFrames={2256}
      fps={30}
      width={720}
      height={1280}
    />
  </>
);
