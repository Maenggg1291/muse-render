import React from 'react';
import { Composition } from 'remotion';
import { Demo } from './Demo.jsx';

export const RemotionRoot = () => {
  return (
    <Composition
      id="StickmanCinematicDemo"
      component={Demo}
      durationInFrames={300}
      fps={30}
      width={720}
      height={1280}
    />
  );
};
