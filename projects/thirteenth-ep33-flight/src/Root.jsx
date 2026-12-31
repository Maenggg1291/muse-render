import React from 'react';
import {Composition} from 'remotion';
import {ZelvaFlight} from './ZelvaFlight';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaFlight"
    component={ZelvaFlight}
    durationInFrames={2535}
    fps={30}
    width={720}
    height={1280}
  />
);
