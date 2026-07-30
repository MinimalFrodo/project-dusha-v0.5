export type FaceShape = "oval" | "round" | "heart" | "angular";
export type EyeShape = "round" | "almond" | "narrow_up";
export type EyelidState =
  | "open_neutral"
  | "half_relaxed"
  | "half_deep"
  | "squint_focus"
  | "squint_angry"
  | "wide"
  | "wide_fear"
  | "smile_closed"
  | "closed_relaxed"
  | "closed_tight"
  | "wink_left"
  | "wink_right";
export type GazeDirection =
  | "center"
  | "up"
  | "down"
  | "left"
  | "right"
  | "up_left"
  | "up_right"
  | "down_left"
  | "down_right";
export type ExpressionId =
  | "neutral"
  | "tender"
  | "playful"
  | "worried"
  | "annoyed"
  | "joy"
  | "sleepy"
  | "shy_arousal";
export type SoulGenomeId = "hearth_ram" | "starlight" | "thorn" | "tide";
export type VisualMode = "home" | "talk";
export type TalkWardrobe = "forest" | "home" | "punk";
export type ProductionExpression = "neutral" | "warm" | "concerned";
export type VisualFx =
  | "tear"
  | "tears"
  | "sweat"
  | "tremble"
  | "heart"
  | "sparkle"
  | "crisis"
  | "touch_glow";

export interface ClothingSlots {
  underlayer: string | null;
  hosiery: string | null;
  bottom: string | null;
  top: string | null;
  onePiece: string | null;
  shoes: string | null;
  outerwear: string | null;
  gloves: string | null;
  neck: string | null;
  headwear: string | null;
  handItem: string | null;
  bag: string | null;
}

export interface SoulAppearance {
  genomeId: SoulGenomeId;
  bodyType: "slim" | "fit" | "curvy" | "soft" | "plush";
  skinTone: "fair" | "warm" | "brown" | "crimson";
  faceShape: FaceShape;
  eyeShape: EyeShape;
  irisStyle: "solid" | "ring" | "starburst";
  irisColor: "green" | "amber" | "brown" | "blue" | "violet";
  noseType: "soft" | "button" | "straight";
  mouthType: "soft" | "full" | "wide";
  browType: "soft" | "straight" | "arched";
  earType: "human" | "ram" | "elf" | "webbed";
  hairBack: "short" | "bob" | "shoulder" | "long";
  hairFront: "soft_bangs" | "side_bangs" | "open";
  hairSide: "none" | "soft" | "long";
  hairGathered: "none" | "tail" | "bun" | "braid";
  hairTexture: "straight" | "wavy" | "curly";
  hairColorPrimary: "silver" | "black" | "auburn" | "rose";
  hairColorSecondary: string | null;
  horns:
    | "none"
    | "small"
    | "curved"
    | "ram"
    | "goat"
    | "antler"
    | "demonic"
    | "crystal"
    | "bone";
  halo: "none" | "light" | "broken" | "liquid_gold" | "pixel" | "thorn";
  wings: "none" | "angel" | "demon" | "fairy" | "small";
  tail: "none" | "demon" | "fluffy" | "segmented" | "fantasy";
  permanentMarks: string[];
  clothingSlots: ClothingSlots;
  accessories: string[];
  preferredExpressions: ExpressionId[];
  preferredGestures: string[];
}

export interface ExpressionState {
  expressionId: ExpressionId;
  browState:
    | "neutral"
    | "soft"
    | "raised"
    | "worried"
    | "focused"
    | "angry"
    | "asymmetric";
  eyelidStateLeft: EyelidState;
  eyelidStateRight: EyelidState;
  gazeDirection: GazeDirection;
  irisScale: "small" | "standard" | "large";
  pupilScale: "narrow" | "standard" | "wide";
  highlight: "normal" | "double" | "heart" | "star" | "none";
  lashes: "none" | "short" | "defined";
  mouthState:
    | "neutral"
    | "soft_smile"
    | "smile"
    | "laugh"
    | "sad"
    | "pout"
    | "surprised"
    | "tense"
    | "smirk"
    | "parted";
  blushLevel: 0 | 1 | 2 | 3;
  tearsLevel: 0 | 1 | 2 | 3;
  sweatLevel: 0 | 1 | 2 | 3;
  extraFX: VisualFx[];
}

export interface RigPoint {
  x: number;
  y: number;
}

export interface CharacterAssetManifest {
  home: {
    canvas: readonly [number, number];
    origin: RigPoint;
    anchors: {
      headTop: RigPoint;
      mouth: RigPoint;
      feet: RigPoint;
    };
    idleByWardrobe: Record<TalkWardrobe, string>;
  };
  talk: {
    canonicalCanvas: readonly [number, number];
    anchors: {
      faceCenter: RigPoint;
      mouth: RigPoint;
      bustBottom: RigPoint;
    };
    expressionByWardrobe: Record<
      TalkWardrobe,
      Record<ProductionExpression, string>
    >;
    framingByWardrobe: Record<
      TalkWardrobe,
      {
        conversationScale: number;
        compactScale: number;
        lowLandscapeScale: number;
        x: number;
        y: number;
        cheekY: number;
      }
    >;
  };
}

const FOREST_TALK_ASSETS: Record<ProductionExpression, string> = {
  neutral: "/art/talk/ram-neutral.png",
  warm: "/art/talk/ram-warm.png",
  concerned: "/art/talk/ram-concerned.png",
};

export const CHARACTER_ASSET_MANIFEST: Partial<
  Record<SoulGenomeId, CharacterAssetManifest>
> = {
  hearth_ram: {
    home: {
      canvas: [941, 1672],
      origin: { x: 0.483, y: 0.941 },
      anchors: {
        headTop: { x: 0.5, y: 0.075 },
        mouth: { x: 0.5, y: 0.176 },
        feet: { x: 0.5, y: 0.941 },
      },
      idleByWardrobe: {
        forest: "/art/ram-forest.png",
        home: "/art/ram-home.png",
        punk: "/art/ram-punk.png",
      },
    },
    talk: {
      canonicalCanvas: [1120, 1400],
      anchors: {
        faceCenter: { x: 0.5, y: 0.225 },
        mouth: { x: 0.5, y: 0.285 },
        bustBottom: { x: 0.5, y: 1 },
      },
      expressionByWardrobe: {
        forest: FOREST_TALK_ASSETS,
        home: {
          neutral: "/art/talk-ram-home.png",
          warm: "/art/talk-ram-home.png",
          concerned: "/art/talk-ram-home.png",
        },
        punk: {
          neutral: "/art/talk-ram-punk.png",
          warm: "/art/talk-ram-punk.png",
          concerned: "/art/talk-ram-punk.png",
        },
      },
      framingByWardrobe: {
        forest: {
          conversationScale: 1,
          compactScale: 1,
          lowLandscapeScale: 1,
          x: 50,
          y: 8,
          cheekY: 31,
        },
        home: {
          conversationScale: 1.04,
          compactScale: 1.02,
          lowLandscapeScale: 1.02,
          x: 50,
          y: 7,
          cheekY: 30,
        },
        punk: {
          conversationScale: 1.14,
          compactScale: 1.08,
          lowLandscapeScale: 1.08,
          x: 50,
          y: 7,
          cheekY: 29,
        },
      },
    },
  },
};

export const VISUAL_LAYER_STACK = [
  { z: 0, id: "service", label: "Якоря, маски и коллизии" },
  { z: 10, id: "body", label: "Тело" },
  { z: 20, id: "head", label: "Голова" },
  { z: 30, id: "face", label: "Постоянные черты лица" },
  { z: 40, id: "marks", label: "Постоянные отметины" },
  { z: 50, id: "hair_back", label: "Волосы сзади" },
  { z: 60, id: "fantasy_back", label: "Фэнтези-слои сзади" },
  { z: 70, id: "clothes_under", label: "Одежда нижняя" },
  { z: 80, id: "clothes_main", label: "Одежда основная" },
  { z: 90, id: "clothes_outer", label: "Одежда верхняя" },
  { z: 100, id: "hair_front", label: "Волосы спереди" },
  { z: 110, id: "fantasy_front", label: "Фэнтези-слои спереди" },
  { z: 120, id: "accessories", label: "Аксессуары" },
  { z: 130, id: "expression", label: "Мимика" },
  { z: 140, id: "temporary_fx", label: "Временные эффекты" },
] as const;

export const DEFAULT_EXPRESSION: ExpressionState = {
  expressionId: "neutral",
  browState: "soft",
  eyelidStateLeft: "open_neutral",
  eyelidStateRight: "open_neutral",
  gazeDirection: "center",
  irisScale: "standard",
  pupilScale: "standard",
  highlight: "normal",
  lashes: "defined",
  mouthState: "soft_smile",
  blushLevel: 1,
  tearsLevel: 0,
  sweatLevel: 0,
  extraFX: [],
};

const emptyClothing = (): ClothingSlots => ({
  underlayer: "service_base_v01",
  hosiery: null,
  bottom: null,
  top: null,
  onePiece: null,
  shoes: null,
  outerwear: null,
  gloves: null,
  neck: null,
  headwear: null,
  handItem: null,
  bag: null,
});

export const SOUL_GENOME_PRESETS: Record<SoulGenomeId, SoulAppearance> = {
  hearth_ram: {
    genomeId: "hearth_ram",
    bodyType: "curvy",
    skinTone: "warm",
    faceShape: "heart",
    eyeShape: "almond",
    irisStyle: "ring",
    irisColor: "green",
    noseType: "soft",
    mouthType: "full",
    browType: "soft",
    earType: "ram",
    hairBack: "long",
    hairFront: "soft_bangs",
    hairSide: "soft",
    hairGathered: "none",
    hairTexture: "wavy",
    hairColorPrimary: "auburn",
    hairColorSecondary: null,
    horns: "ram",
    halo: "none",
    wings: "none",
    tail: "fluffy",
    permanentMarks: ["freckles"],
    clothingSlots: {
      ...emptyClothing(),
      bottom: "forest_shorts_v01",
      top: "cream_camisole_v01",
      shoes: "hiking_boots_v01",
      outerwear: "forest_shawl_v01",
      neck: "leaf_pendant_v01",
    },
    accessories: ["leaf_pendant_v01"],
    preferredExpressions: ["tender", "playful", "shy_arousal"],
    preferredGestures: ["hand_to_collar", "soft_hip_shift"],
  },
  starlight: {
    genomeId: "starlight",
    bodyType: "slim",
    skinTone: "fair",
    faceShape: "oval",
    eyeShape: "round",
    irisStyle: "starburst",
    irisColor: "blue",
    noseType: "straight",
    mouthType: "soft",
    browType: "arched",
    earType: "human",
    hairBack: "long",
    hairFront: "open",
    hairSide: "long",
    hairGathered: "tail",
    hairTexture: "straight",
    hairColorPrimary: "silver",
    hairColorSecondary: "#c8b6ff",
    horns: "none",
    halo: "pixel",
    wings: "small",
    tail: "none",
    permanentMarks: [],
    clothingSlots: emptyClothing(),
    accessories: [],
    preferredExpressions: ["neutral", "joy", "worried"],
    preferredGestures: ["hands_behind_back", "look_up"],
  },
  thorn: {
    genomeId: "thorn",
    bodyType: "fit",
    skinTone: "crimson",
    faceShape: "angular",
    eyeShape: "narrow_up",
    irisStyle: "solid",
    irisColor: "amber",
    noseType: "straight",
    mouthType: "wide",
    browType: "straight",
    earType: "human",
    hairBack: "short",
    hairFront: "side_bangs",
    hairSide: "none",
    hairGathered: "none",
    hairTexture: "straight",
    hairColorPrimary: "black",
    hairColorSecondary: "#8d344f",
    horns: "demonic",
    halo: "none",
    wings: "demon",
    tail: "demon",
    permanentMarks: ["eyebrow_scar"],
    clothingSlots: emptyClothing(),
    accessories: ["ear_cuff_v01"],
    preferredExpressions: ["playful", "annoyed", "shy_arousal"],
    preferredGestures: ["arms_crossed", "chin_up"],
  },
  tide: {
    genomeId: "tide",
    bodyType: "soft",
    skinTone: "brown",
    faceShape: "round",
    eyeShape: "almond",
    irisStyle: "ring",
    irisColor: "violet",
    noseType: "button",
    mouthType: "full",
    browType: "soft",
    earType: "elf",
    hairBack: "shoulder",
    hairFront: "soft_bangs",
    hairSide: "soft",
    hairGathered: "braid",
    hairTexture: "curly",
    hairColorPrimary: "rose",
    hairColorSecondary: "#755b9d",
    horns: "none",
    halo: "none",
    wings: "fairy",
    tail: "fantasy",
    permanentMarks: ["vitiligo_soft"],
    clothingSlots: emptyClothing(),
    accessories: ["shell_earring_v01"],
    preferredExpressions: ["tender", "sleepy", "joy"],
    preferredGestures: ["hands_together", "gentle_sway"],
  },
};

export function isSoulGenomeId(value: unknown): value is SoulGenomeId {
  return (
    value === "hearth_ram" ||
    value === "starlight" ||
    value === "thorn" ||
    value === "tide"
  );
}

export function cloneAppearance(genomeId: SoulGenomeId): SoulAppearance {
  const source = SOUL_GENOME_PRESETS[genomeId];
  return {
    ...source,
    permanentMarks: [...source.permanentMarks],
    clothingSlots: { ...source.clothingSlots },
    accessories: [...source.accessories],
    preferredExpressions: [...source.preferredExpressions],
    preferredGestures: [...source.preferredGestures],
  };
}

export function expressionFor(expressionId: ExpressionId): ExpressionState {
  const variants: Record<ExpressionId, Partial<ExpressionState>> = {
    neutral: {},
    tender: {
      eyelidStateLeft: "half_relaxed",
      eyelidStateRight: "half_relaxed",
      mouthState: "soft_smile",
      pupilScale: "wide",
    },
    playful: {
      browState: "asymmetric",
      eyelidStateLeft: "squint_focus",
      gazeDirection: "right",
      mouthState: "smirk",
    },
    worried: {
      browState: "worried",
      eyelidStateLeft: "wide",
      eyelidStateRight: "wide",
      mouthState: "sad",
      pupilScale: "narrow",
      tearsLevel: 1,
    },
    annoyed: {
      browState: "angry",
      eyelidStateLeft: "squint_angry",
      eyelidStateRight: "squint_angry",
      mouthState: "tense",
      gazeDirection: "left",
    },
    joy: {
      browState: "raised",
      eyelidStateLeft: "smile_closed",
      eyelidStateRight: "smile_closed",
      mouthState: "laugh",
      highlight: "star",
      extraFX: ["sparkle"],
    },
    sleepy: {
      eyelidStateLeft: "half_deep",
      eyelidStateRight: "half_deep",
      mouthState: "neutral",
      gazeDirection: "down",
    },
    shy_arousal: {
      browState: "worried",
      eyelidStateLeft: "half_deep",
      eyelidStateRight: "half_relaxed",
      gazeDirection: "down_right",
      pupilScale: "wide",
      mouthState: "parted",
      blushLevel: 3,
      sweatLevel: 1,
      extraFX: ["heart"],
    },
  };

  return {
    ...DEFAULT_EXPRESSION,
    ...variants[expressionId],
    expressionId,
    extraFX: [...(variants[expressionId].extraFX ?? [])],
  };
}

export function productionExpressionFor(
  expressionId: ExpressionId,
): ProductionExpression {
  if (expressionId === "worried" || expressionId === "annoyed") {
    return "concerned";
  }
  if (
    expressionId === "tender" ||
    expressionId === "playful" ||
    expressionId === "joy" ||
    expressionId === "shy_arousal"
  ) {
    return "warm";
  }
  return "neutral";
}

export function homeModelDefinition(
  genomeId: SoulGenomeId,
  outfit: TalkWardrobe,
) {
  const manifest = CHARACTER_ASSET_MANIFEST[genomeId];
  if (!manifest) return null;
  return {
    src: manifest.home.idleByWardrobe[outfit],
    rig: manifest.home,
  };
}

export function talkPortraitDefinition(
  genomeId: SoulGenomeId,
  expressionId: ExpressionId,
  outfit: TalkWardrobe,
) {
  const manifest = CHARACTER_ASSET_MANIFEST[genomeId];
  if (!manifest) {
    return {
      src: `/art/talk/${genomeId}-neutral.png`,
      framing: {
        conversationScale: 1,
        compactScale: 1,
        lowLandscapeScale: 1,
        x: 50,
        y: 8,
        cheekY: 31,
      },
      anchors: null,
    };
  }
  const productionExpression = productionExpressionFor(expressionId);
  return {
    src: manifest.talk.expressionByWardrobe[outfit][productionExpression],
    framing: manifest.talk.framingByWardrobe[outfit],
    anchors: manifest.talk.anchors,
  };
}

export function talkPortraitAsset(
  genomeId: SoulGenomeId,
  expressionId: ExpressionId,
  outfit: TalkWardrobe,
): string {
  return talkPortraitDefinition(genomeId, expressionId, outfit).src;
}

export function clothingSlotsForWardrobe(
  outfit: TalkWardrobe,
): ClothingSlots {
  if (outfit === "home") {
    return {
      ...emptyClothing(),
      hosiery: "cream_thigh_highs_v01",
      bottom: "home_shorts_v01",
      top: "cream_knit_top_v01",
      shoes: "soft_boots_v01",
      outerwear: "oversized_cardigan_v01",
      neck: "leaf_pendant_v01",
    };
  }
  if (outfit === "punk") {
    return {
      ...emptyClothing(),
      bottom: "black_shorts_v01",
      top: "charcoal_crop_top_v01",
      shoes: "combat_boots_v01",
      outerwear: "leather_jacket_v01",
      neck: "black_choker_v01",
    };
  }
  return {
    ...emptyClothing(),
    bottom: "forest_shorts_v01",
    top: "cream_camisole_v01",
    shoes: "hiking_boots_v01",
    outerwear: "forest_shawl_v01",
    neck: "leaf_pendant_v01",
  };
}

export function visualAssetName(
  mode: VisualMode,
  category: string,
  type: string,
  state: string,
  variant = "v01",
  side = "pair",
): string {
  return `${mode}_${category}_${type}_${state}_${variant}_${side}.png`;
}
