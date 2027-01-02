import React from 'react';
import {Composition} from 'remotion';
import {ZelvaCicada} from './ZelvaCicada';

export const RemotionRoot = () => (
  <>
    <Composition
      id="ZelvaCicada"
      component={ZelvaCicada}
      durationInFrames={2625}
      fps={30}
      width={720}
      height={1280}
    />
  </>
);
