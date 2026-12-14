import React from 'react';
import {Composition} from 'remotion';
import {ZelvaIsdal} from './ZelvaIsdal';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaIsdal"
    component={ZelvaIsdal}
    durationInFrames={2545}
    fps={30}
    width={720}
    height={1280}
  />
);
