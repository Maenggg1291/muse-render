import React from "react";
import { Composition } from "remotion";
import { KomediSendok, FPS, SENDOK_TOTAL } from "./KomediSendok";

export const Root: React.FC = () => (
  <>
    <Composition
      id="KomediSendok"
      component={KomediSendok}
      durationInFrames={SENDOK_TOTAL}
      fps={FPS}
      width={720}
      height={1280}
    />
  </>
);
