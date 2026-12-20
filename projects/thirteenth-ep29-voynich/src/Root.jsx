import React from 'react';
import {Composition} from 'remotion';
import {ZelvaVoynich} from './ZelvaVoynich';

export const RemotionRoot = () => (
  <>
    <Composition
      id="ZelvaVoynich"
      component={ZelvaVoynich}
      durationInFrames={2445}
      fps={30}
      width={720}
      height={1280}
    />
  </>
);
