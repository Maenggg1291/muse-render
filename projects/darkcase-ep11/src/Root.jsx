import React from 'react';
import {Composition} from 'remotion';
import {DATA} from './data';
import {Ep11} from './Ep11';

export const RemotionRoot = () => {
  return (
    <Composition
      id="Ep11"
      component={Ep11}
      durationInFrames={DATA.totalFrames}
      fps={30}
      width={1280}
      height={720}
    />
  );
};
