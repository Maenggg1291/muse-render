import { Composition, registerRoot } from "remotion";
import React from "react";
import { HollowLantern } from "./HollowLantern";
import { TOTAL_FRAMES } from "./data";

const Root: React.FC = () =>
  React.createElement(Composition, {
    id: "HollowLanternEp7",
    component: HollowLantern,
    durationInFrames: TOTAL_FRAMES,
    fps: 30,
    width: 1920,
    height: 1080,
  });

registerRoot(Root);
