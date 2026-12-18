import React from 'react';
import {Composition} from 'remotion';
import {ZelvaCottingley} from './ZelvaCottingley';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaCottingley"
    component={ZelvaCottingley}
    durationInFrames={2520}
    fps={30}
    width={720}
    height={1280}
  />
);
