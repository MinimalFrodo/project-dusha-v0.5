import type { NormalizedPoint } from "./game-state";

export type LayoutProfile =
  | "mobile_portrait"
  | "tablet_portrait"
  | "desktop_preview";

export interface ScenePerspectiveBand {
  readonly farY: number;
  readonly nearY: number;
  readonly farScale: number;
  readonly nearScale: number;
}

export interface CemeterySceneConfig {
  readonly id: "cemetery";
  readonly sceneFloorY: Readonly<Record<LayoutProfile, number>>;
  readonly sceneCharacterScale: Readonly<Record<LayoutProfile, number>>;
  readonly scenePerspectiveBand: Readonly<Record<LayoutProfile, ScenePerspectiveBand>>;
  readonly idleAnchors: readonly NormalizedPoint[];
  readonly interactionAnchors: Readonly<Record<string, NormalizedPoint>>;
  readonly foregroundMasks: readonly {
    id: string;
    clipPath: string;
  }[];
}

/**
 * The first authored location config. Y values are ratios of the scene canvas,
 * not viewport offsets. 1440 / 1672 is the graveyard path floor in portrait.
 */
export const CEMETERY_SCENE_CONFIG: CemeterySceneConfig = {
  id: "cemetery",
  sceneFloorY: {
    mobile_portrait: 1440 / 1672,
    tablet_portrait: 1434 / 1672,
    desktop_preview: 762 / 941,
  },
  sceneCharacterScale: {
    mobile_portrait: 1,
    tablet_portrait: 1,
    desktop_preview: 1,
  },
  scenePerspectiveBand: {
    mobile_portrait: {
      farY: 1260 / 1672,
      nearY: 1480 / 1672,
      farScale: 0.9,
      nearScale: 1,
    },
    tablet_portrait: {
      farY: 1250 / 1672,
      nearY: 1480 / 1672,
      farScale: 0.9,
      nearScale: 1,
    },
    desktop_preview: {
      farY: 690 / 941,
      nearY: 810 / 941,
      farScale: 0.92,
      nearScale: 1,
    },
  },
  idleAnchors: [
    { x: 0.42, y: 1440 / 1672 },
    { x: 0.56, y: 1440 / 1672 },
  ],
  interactionAnchors: {
    talk: { x: 0.58, y: 1440 / 1672 },
    wash: { x: 0.69, y: 1440 / 1672 },
    clean: { x: 0.36, y: 1440 / 1672 },
    thoughts: { x: 0.62, y: 1440 / 1672 },
  },
  foregroundMasks: [
    {
      id: "cemetery.foreground.left",
      clipPath: "polygon(0 68%, 28% 76%, 25% 100%, 0 100%)",
    },
    {
      id: "cemetery.foreground.right",
      clipPath: "polygon(75% 76%, 100% 69%, 100% 100%, 77% 100%)",
    },
  ],
};

export function layoutProfileForViewport(width: number, height: number): LayoutProfile {
  if (width > height) return "desktop_preview";
  if (width >= 600) return "tablet_portrait";
  return "mobile_portrait";
}

export function cemeteryFloorRatio(width: number, height: number): number {
  return CEMETERY_SCENE_CONFIG.sceneFloorY[
    layoutProfileForViewport(width, height)
  ];
}
