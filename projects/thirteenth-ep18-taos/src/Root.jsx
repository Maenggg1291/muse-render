import React from 'react';
import {Composition} from 'remotion';
import {ZelvaTaos} from './ZelvaTaos';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaTaos"
    component={ZelvaTaos}
    durationInFrames={2679}
    fps={30}
    width={720}
    height={1280}
  />
);
