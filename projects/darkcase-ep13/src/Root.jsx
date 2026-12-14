import React from 'react';
import {Composition} from 'remotion';
import {Ep13} from './Ep13';
import {DATA} from './data';

export const RemotionRoot = () => {
  return (
    <Composition
      id="Ep13"
      component={Ep13}
      durationInFrames={DATA.totalFrames}
      fps={DATA.fps || 30}
      width={DATA.width || 1280}
      height={DATA.height || 720}
    />
  );
};
