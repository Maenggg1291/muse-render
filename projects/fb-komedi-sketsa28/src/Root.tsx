import React from "react";
import { Composition } from "remotion";
import { KomediLesOnline, LES_TOTAL } from "./KomediLesOnline";
export const Root: React.FC = () => (
  <Composition id="KomediLesOnline" component={KomediLesOnline} durationInFrames={LES_TOTAL} fps={30} width={720} height={1280} />
);
