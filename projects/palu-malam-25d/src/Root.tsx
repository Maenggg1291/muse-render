import React from "react";
import { Composition } from "remotion";
import { PaluMalam, FPS, TOTAL_FRAMES } from "./PaluMalam";

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="PaluMalam25D"
        component={PaluMalam}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1080}
        height={1350}
      />
    </>
  );
};
