import React from 'react';
import {Composition} from 'remotion';
import {ZelvaOak} from './ZelvaOak';

export const RemotionRoot = () => (
  <Composition id="ZelvaOak" component={ZelvaOak} durationInFrames={2391} fps={30} width={720} height={1280} />
);
