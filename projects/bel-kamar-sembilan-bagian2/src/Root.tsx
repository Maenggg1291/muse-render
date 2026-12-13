import React from "react";
import { Composition } from "remotion";
import { BelKamar, FPS, TOTAL_FRAMES } from "./BelKamar";

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="BelKamarSembilan"
        component={BelKamar}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
