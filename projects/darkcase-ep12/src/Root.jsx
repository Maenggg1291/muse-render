import React from 'react';
import {Composition} from 'remotion';
import {Ep12} from './Ep12';
import {DATA} from './data';

export const RemotionRoot = () => (
  <Composition
    id="Ep12"
    component={Ep12}
    durationInFrames={DATA.totalFrames}
    fps={30}
    width={1280}
    height={720}
  />
);
