/**
 * Character Rendering Contract v2.
 *
 * Every authored layer for one representation is exported on the exact same
 * canvas. Runtime code is allowed to move or scale only the character root;
 * individual layers never receive their own offsets or transforms.
 */

export type CharacterAnchorId =
  | "root"
  | "floor"
  | "pelvis"
  | "chest"
  | "neck"
  | "head"
  | "face_center"
  | "eye_line"
  | "shoulder_l"
  | "shoulder_r"
  | "elbow_l"
  | "elbow_r"
  | "hand_l"
  | "hand_r"
  | "knee_l"
  | "knee_r"
  | "foot_l"
  | "foot_r"
  | "hair_anchor"
  | "horn_anchor_l"
  | "horn_anchor_r"
  | "wing_anchor_l"
  | "wing_anchor_r"
  | "tail_anchor"
  | "halo_anchor"
  | "held_item_anchor";

export interface PixelPoint {
  readonly x: number;
  readonly y: number;
}

export interface PixelCanvasContract {
  readonly id: "full_body" | "portrait" | "bath_back" | "cleaning_pose";
  readonly width: number;
  readonly height: number;
  readonly root: PixelPoint;
  readonly anchors: Readonly<Record<CharacterAnchorId, PixelPoint>>;
}

const FULL_BODY_ANCHORS: Readonly<Record<CharacterAnchorId, PixelPoint>> = {
  root: { x: 128, y: 410 },
  floor: { x: 128, y: 410 },
  pelvis: { x: 128, y: 224 },
  chest: { x: 128, y: 142 },
  neck: { x: 128, y: 96 },
  head: { x: 128, y: 62 },
  face_center: { x: 128, y: 65 },
  eye_line: { x: 128, y: 58 },
  shoulder_l: { x: 94, y: 112 },
  shoulder_r: { x: 162, y: 112 },
  elbow_l: { x: 80, y: 178 },
  elbow_r: { x: 176, y: 178 },
  hand_l: { x: 84, y: 238 },
  hand_r: { x: 172, y: 238 },
  knee_l: { x: 110, y: 316 },
  knee_r: { x: 146, y: 316 },
  foot_l: { x: 110, y: 407 },
  foot_r: { x: 146, y: 407 },
  hair_anchor: { x: 128, y: 43 },
  horn_anchor_l: { x: 108, y: 39 },
  horn_anchor_r: { x: 148, y: 39 },
  wing_anchor_l: { x: 96, y: 132 },
  wing_anchor_r: { x: 160, y: 132 },
  tail_anchor: { x: 128, y: 230 },
  halo_anchor: { x: 128, y: 20 },
  held_item_anchor: { x: 174, y: 226 },
};

export const FULL_BODY_CHARACTER_CONTRACT: PixelCanvasContract = {
  id: "full_body",
  width: 256,
  height: 420,
  root: FULL_BODY_ANCHORS.root,
  anchors: FULL_BODY_ANCHORS,
};

/** Dialogue and minigame portrait is separately authored, never a crop/zoom. */
export const PORTRAIT_CHARACTER_CONTRACT = {
  id: "portrait" as const,
  width: 280,
  height: 350,
  root: { x: 140, y: 344 },
  anchors: {
    head: { x: 140, y: 90 },
    face_center: { x: 140, y: 118 },
    eye_line: { x: 140, y: 108 },
    hand_l: { x: 82, y: 214 },
    hand_r: { x: 203, y: 210 },
    halo_anchor: { x: 140, y: 28 },
  },
} as const;

export const ACTIVITY_CHARACTER_CONTRACTS = {
  bath_back: {
    id: "bath_back",
    width: 320,
    height: 420,
    root: { x: 160, y: 410 },
    interactionZones: {
      shoulder_l: { x: 118, y: 142 },
      shoulder_r: { x: 200, y: 142 },
      upper_back: { x: 160, y: 178 },
      mid_back: { x: 160, y: 226 },
      lower_back: { x: 160, y: 278 },
    },
  },
  cleaning_pose: {
    id: "cleaning_pose",
    width: 360,
    height: 300,
    root: { x: 184, y: 286 },
  },
} as const;

/** Snap a CSS/world coordinate to the nearest physical pixel. */
export function snapToPixel(value: number, pixelRatio = 1): number {
  const safeRatio = Number.isFinite(pixelRatio) && pixelRatio > 0
    ? pixelRatio
    : 1;
  return Math.round(value * safeRatio) / safeRatio;
}

/**
 * Pick a whole-number enlargement only. Returning 1 is preferable to making
 * authored pixels blurry with a fractional scale.
 */
export function integerPixelScale(options: {
  availableWidth: number;
  availableHeight: number;
  sourceWidth: number;
  sourceHeight: number;
  max?: number;
}): number {
  const { availableWidth, availableHeight, sourceWidth, sourceHeight } = options;
  const max = Math.max(1, Math.floor(options.max ?? 4));
  const fit = Math.floor(
    Math.min(availableWidth / sourceWidth, availableHeight / sourceHeight),
  );
  return Math.max(1, Math.min(max, Number.isFinite(fit) ? fit : 1));
}

