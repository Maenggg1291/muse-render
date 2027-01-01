import React from 'react';
import {Composition} from 'remotion';
import {ZelvaTunguska} from './ZelvaTunguska';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaTunguska"
    component={ZelvaTunguska}
    durationInFrames={2610}
    fps={30}
    width={720}
    height={1280}
  />
);
