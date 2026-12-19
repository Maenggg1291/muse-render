import React from 'react';
import {Composition} from 'remotion';
import {ZelvaBennington} from './ZelvaBennington';

export const RemotionRoot = () => (
  <Composition
    id="ZelvaBennington"
    component={ZelvaBennington}
    durationInFrames={2670}
    fps={30}
    width={720}
    height={1280}
  />
);
