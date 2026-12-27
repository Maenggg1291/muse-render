import React from "react";
import { Composition } from "remotion";
import { KomediHelm, HELM_TOTAL, FPS } from "./KomediHelm";

export const Root: React.FC = () => {
  return (
    <Composition
      id="KomediHelm"
      component={KomediHelm}
      durationInFrames={HELM_TOTAL}
      fps={FPS}
      width={720}
      height={1280}
    />
  );
};
