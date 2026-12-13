import React from 'react';
import {Composition} from 'remotion';
import {DocEngine} from './DocEngine';

export const Root: React.FC = () => {
  return (
    <Composition
      id="DocEngine"
      component={DocEngine}
      durationInFrames={300}
      fps={30}
      width={720}
      height={1280}
    />
  );
};
