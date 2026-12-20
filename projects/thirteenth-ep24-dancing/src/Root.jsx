import React from 'react';
import {Composition} from 'remotion';
import {ZelvaDancing} from './ZelvaDancing';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaDancing"
    component={ZelvaDancing}
    durationInFrames={2655}
    fps={30}
    width={720}
    height={1280}
  />
);
