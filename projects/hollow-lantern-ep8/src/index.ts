import React from "react";
import { registerRoot, Composition } from "remotion";
import { HollowLantern } from "./HollowLantern";
import { TOTAL_FRAMES } from "./data";

const RemotionRoot: React.FC = () =>
  React.createElement(Composition, {
    id: "HollowLanternEp8",
    component: HollowLantern,
    durationInFrames: TOTAL_FRAMES,
    fps: 30,
    width: 1920,
    height: 1080,
  });

registerRoot(RemotionRoot);
