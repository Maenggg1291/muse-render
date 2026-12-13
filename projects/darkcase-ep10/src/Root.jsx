import React from 'react';
import {Composition} from 'remotion';
import {Ep10} from './Ep10';
import {DATA} from './data';

export const RemotionRoot = () => {
  return (
    <Composition
      id="Ep10"
      component={Ep10}
      durationInFrames={DATA.totalFrames}
      fps={DATA.fps || 30}
      width={DATA.width || 1280}
      height={DATA.height || 720}
    />
  );
};
