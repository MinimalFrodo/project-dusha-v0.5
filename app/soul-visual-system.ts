import { FULL_BODY_CHARACTER_CONTRACT } from "./character-rendering-contract";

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
  | "shy_arousal"
  | "sad"
  | "angry"
  | "surprised"
  | "afraid"
  | "disgusted"
  | "skeptical"
  | "relieved"
  | "confident";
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

export interface SoulGenomeDescriptor {
  id: SoulGenomeId;
  order: number;
  mark: string;
  label: string;
  title: string;
  description: string;
  bodyLabel: string;
  faceLabel: string;
  eyesLabel: string;
  hairLabel: string;
  fantasyLabel: string;
  palette: readonly [string, string];
}

export type HairPresetId =
  | "copper_waves"
  | "silver_ponytail"
  | "black_bob"
  | "rose_braid"
  | "chestnut_bun";

export type ModularPoseId =
  | "idle"
  | "attentive"
  | "hungry"
  | "exhausted"
  | "bored"
  | "calm";

export interface AppearanceOption<T extends string> {
  id: T;
  label: string;
  detail: string;
  swatch?: string;
  mark?: string;
}

export interface ModularCharacterLayer {
  id: string;
  src: string;
  z: number;
  tint?: number;
  alpha?: number;
}

export const MODULAR_CHARACTER_RIG = {
  canvas: [
    FULL_BODY_CHARACTER_CONTRACT.width,
    FULL_BODY_CHARACTER_CONTRACT.height,
  ] as const,
  origin: {
    x:
      FULL_BODY_CHARACTER_CONTRACT.root.x /
      FULL_BODY_CHARACTER_CONTRACT.width,
    y:
      FULL_BODY_CHARACTER_CONTRACT.root.y /
      FULL_BODY_CHARACTER_CONTRACT.height,
  },
  anchors: {
    headTop: {
      x:
        FULL_BODY_CHARACTER_CONTRACT.anchors.head.x /
        FULL_BODY_CHARACTER_CONTRACT.width,
      y:
        FULL_BODY_CHARACTER_CONTRACT.anchors.head.y /
        FULL_BODY_CHARACTER_CONTRACT.height,
    },
    mouth: {
      x:
        FULL_BODY_CHARACTER_CONTRACT.anchors.face_center.x /
        FULL_BODY_CHARACTER_CONTRACT.width,
      y:
        (FULL_BODY_CHARACTER_CONTRACT.anchors.face_center.y + 18) /
        FULL_BODY_CHARACTER_CONTRACT.height,
    },
    feet: {
      x:
        FULL_BODY_CHARACTER_CONTRACT.anchors.floor.x /
        FULL_BODY_CHARACTER_CONTRACT.width,
      y:
        FULL_BODY_CHARACTER_CONTRACT.anchors.floor.y /
        FULL_BODY_CHARACTER_CONTRACT.height,
    },
  },
};

export const BODY_TYPE_OPTIONS: AppearanceOption<SoulAppearance["bodyType"]>[] = [
  { id: "slim", label: "Стройное", detail: "лёгкий силуэт", mark: "I" },
  { id: "fit", label: "Спортивное", detail: "собранные линии", mark: "II" },
  { id: "curvy", label: "Пышное", detail: "мягкие формы", mark: "III" },
  { id: "soft", label: "Песочные часы", detail: "тонкая талия", mark: "IV" },
  { id: "plush", label: "Плотное", detail: "округлый силуэт", mark: "V" },
];

export const SKIN_TONE_OPTIONS: AppearanceOption<SoulAppearance["skinTone"]>[] = [
  { id: "fair", label: "Светлая", detail: "фарфоровый тон", swatch: "#f3c5a8" },
  { id: "warm", label: "Тёплая", detail: "золотистый тон", swatch: "#d58b62" },
  { id: "brown", label: "Смуглая", detail: "глубокий тёплый тон", swatch: "#9a5d45" },
  { id: "crimson", label: "Багряная", detail: "демонический тон", swatch: "#bd5547" },
];

export const FACE_SHAPE_OPTIONS: AppearanceOption<FaceShape>[] = [
  { id: "oval", label: "Овальное", detail: "вытянутые мягкие линии", mark: "◇" },
  { id: "round", label: "Круглое", detail: "мягкие щёки", mark: "○" },
  { id: "heart", label: "Сердцевидное", detail: "выраженные скулы", mark: "♡" },
  { id: "angular", label: "Угловатое", detail: "чёткая челюсть", mark: "⬡" },
];

export const EYE_SHAPE_OPTIONS: AppearanceOption<EyeShape>[] = [
  { id: "round", label: "Округлые", detail: "открытый взгляд", mark: "●" },
  { id: "almond", label: "Миндалевидные", detail: "мягкий разрез", mark: "◆" },
  { id: "narrow_up", label: "Узкие вверх", detail: "хищный наклон", mark: "⌁" },
];

export const IRIS_COLOR_OPTIONS: AppearanceOption<SoulAppearance["irisColor"]>[] = [
  { id: "green", label: "Зелёные", detail: "лесной свет", swatch: "#6f9c57" },
  { id: "amber", label: "Янтарные", detail: "тёплая искра", swatch: "#d49138" },
  { id: "brown", label: "Карие", detail: "земной тон", swatch: "#70452f" },
  { id: "blue", label: "Голубые", detail: "холодный свет", swatch: "#73b7df" },
  { id: "violet", label: "Фиолетовые", detail: "сумеречный свет", swatch: "#9a6ad0" },
];

export const HAIR_PRESET_OPTIONS: AppearanceOption<HairPresetId>[] = [
  { id: "copper_waves", label: "Длинные волны", detail: "мягкие свободные локоны", mark: "≈" },
  { id: "silver_ponytail", label: "Высокий хвост", detail: "длинные собранные пряди", mark: "↟" },
  { id: "black_bob", label: "Короткий боб", detail: "асимметричная чёлка", mark: "◒" },
  { id: "rose_braid", label: "Кудри с косой", detail: "объём и боковая коса", mark: "∞" },
  { id: "chestnut_bun", label: "Высокий пучок", detail: "рабочая собранность", mark: "♨" },
];

export const HAIR_COLOR_OPTIONS: AppearanceOption<SoulAppearance["hairColorPrimary"]>[] = [
  { id: "silver", label: "Серебро", detail: "холодный свет", swatch: "#d8d5e5" },
  { id: "black", label: "Чёрный", detail: "угольный тон", swatch: "#27232b" },
  { id: "auburn", label: "Медь", detail: "рыжевато-каштановый", swatch: "#a75132" },
  { id: "rose", label: "Роза", detail: "розово-сливовый", swatch: "#b95078" },
];

export const EAR_OPTIONS: AppearanceOption<SoulAppearance["earType"]>[] = [
  { id: "human", label: "Обычные", detail: "без отдельного модуля", mark: "·" },
  { id: "ram", label: "Бараньи", detail: "мягкие вытянутые уши", mark: "♈" },
  { id: "elf", label: "Эльфийские", detail: "длинные острые уши", mark: "⌁" },
  { id: "webbed", label: "Перепончатые", detail: "водная вариация", mark: "≈" },
];

export const HORN_OPTIONS: AppearanceOption<SoulAppearance["horns"]>[] = [
  { id: "none", label: "Без рогов", detail: "чистый силуэт", mark: "·" },
  { id: "ram", label: "Витые", detail: "крупные бараньи рога", mark: "♈" },
  { id: "demonic", label: "Демонические", detail: "вытянутые тёмные рога", mark: "ϟ" },
];

export const HALO_OPTIONS: AppearanceOption<SoulAppearance["halo"]>[] = [
  { id: "none", label: "Без нимба", detail: "ничего над головой", mark: "·" },
  { id: "light", label: "Золотой", detail: "мягкое кольцо света", mark: "✧" },
  { id: "pixel", label: "Пиксельный", detail: "мерцающий контур", mark: "✦" },
];

export const WING_OPTIONS: AppearanceOption<SoulAppearance["wings"]>[] = [
  { id: "none", label: "Без крыльев", detail: "свободная спина", mark: "·" },
  { id: "angel", label: "Ангельские", detail: "светлые перья", mark: "♢" },
  { id: "demon", label: "Демонические", detail: "кожистые перепонки", mark: "ϟ" },
  { id: "fairy", label: "Фейские", detail: "прозрачное мерцание", mark: "✧" },
  { id: "small", label: "Малые", detail: "компактные крылья", mark: "˄" },
];

export const TAIL_OPTIONS: AppearanceOption<SoulAppearance["tail"]>[] = [
  { id: "none", label: "Без хвоста", detail: "чистый силуэт", mark: "·" },
  { id: "fluffy", label: "Пушистый", detail: "тёплый звериный хвост", mark: "〰" },
  { id: "demon", label: "Демонический", detail: "тонкий хвост со стрелой", mark: "↝" },
  { id: "fantasy", label: "Водяной", detail: "живая волна", mark: "≈" },
];

export const SOUL_GENOME_ORDER: SoulGenomeId[] = [
  "hearth_ram",
  "starlight",
  "thorn",
  "tide",
];

export const SOUL_GENOME_DESCRIPTORS: Record<
  SoulGenomeId,
  SoulGenomeDescriptor
> = {
  hearth_ram: {
    id: "hearth_ram",
    order: 1,
    mark: "♈",
    label: "Барашек",
    title: "Тёплая хранительница",
    description:
      "Мягкая земная Душа с медными локонами, зелёным взглядом и упрямым достоинством.",
    bodyLabel: "фигурное",
    faceLabel: "сердцевидное",
    eyesLabel: "миндалевидные",
    hairLabel: "медные волны",
    fantasyLabel: "витые рога и уши",
    palette: ["#b86d43", "#ddbd77"],
  },
  starlight: {
    id: "starlight",
    order: 2,
    mark: "✧",
    label: "Звёздная",
    title: "Тихая проводница",
    description:
      "Светлая и внимательная Душа с серебряными волосами, небесным взглядом и тонким нимбом.",
    bodyLabel: "стройное",
    faceLabel: "овальное",
    eyesLabel: "округлые",
    hairLabel: "серебряные прямые",
    fantasyLabel: "нимб и малые крылья",
    palette: ["#b9adff", "#dff8ff"],
  },
  thorn: {
    id: "thorn",
    order: 3,
    mark: "ϟ",
    label: "Шип",
    title: "Непокорная искра",
    description:
      "Собранная и колкая Душа с хищным янтарным взглядом, короткими волосами и демоническими чертами.",
    bodyLabel: "атлетичное",
    faceLabel: "угловатое",
    eyesLabel: "узкие, вверх",
    hairLabel: "короткие чёрные",
    fantasyLabel: "рога, крылья и хвост",
    palette: ["#8f334d", "#e09a6f"],
  },
  tide: {
    id: "tide",
    order: 4,
    mark: "≈",
    label: "Прилив",
    title: "Мягкая сновидица",
    description:
      "Спокойная глубокая Душа с розово-сливовыми кудрями, тёплой кожей и фейским мерцанием.",
    bodyLabel: "мягкое",
    faceLabel: "круглое",
    eyesLabel: "миндалевидные",
    hairLabel: "кудри с боковой косой",
    fantasyLabel: "эльфийские уши и крылья",
    palette: ["#8e5bb3", "#6fd2c2"],
  },
};

const FOREST_TALK_ASSETS: Record<ProductionExpression, string> = {
  neutral: "/art/talk/ram-neutral.png",
  warm: "/art/talk/ram-warm.png",
  concerned: "/art/talk/ram-concerned.png",
};

function createSinglePackManifest(
  genomeId: Exclude<SoulGenomeId, "hearth_ram">,
  framing: {
    x: number;
    y: number;
    cheekY: number;
  },
): CharacterAssetManifest {
  const talkAsset = `/art/characters/${genomeId}/talk.webp`;
  const expressions: Record<ProductionExpression, string> = {
    neutral: talkAsset,
    warm: talkAsset,
    concerned: talkAsset,
  };
  const wardrobeFraming = {
    conversationScale: 1,
    compactScale: 1,
    lowLandscapeScale: 1,
    ...framing,
  };

  return {
    talk: {
      canonicalCanvas: [1120, 1400],
      anchors: {
        faceCenter: { x: 0.5, y: 0.23 },
        mouth: { x: 0.5, y: 0.3 },
        bustBottom: { x: 0.5, y: 1 },
      },
      expressionByWardrobe: {
        forest: expressions,
        home: expressions,
        punk: expressions,
      },
      framingByWardrobe: {
        forest: wardrobeFraming,
        home: wardrobeFraming,
        punk: wardrobeFraming,
      },
    },
  };
}

export const CHARACTER_ASSET_MANIFEST: Partial<
  Record<SoulGenomeId, CharacterAssetManifest>
> = {
  hearth_ram: {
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
  starlight: createSinglePackManifest("starlight", {
    x: 50,
    y: 5,
    cheekY: 29,
  }),
  thorn: createSinglePackManifest("thorn", {
    x: 50,
    y: 5,
    cheekY: 29,
  }),
  tide: createSinglePackManifest("tide", {
    x: 50,
    y: 5,
    cheekY: 30,
  }),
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
    sad: {
      browState: "worried",
      eyelidStateLeft: "half_deep",
      eyelidStateRight: "half_deep",
      gazeDirection: "down",
      mouthState: "sad",
      tearsLevel: 1,
    },
    angry: {
      browState: "angry",
      eyelidStateLeft: "squint_angry",
      eyelidStateRight: "squint_angry",
      gazeDirection: "center",
      mouthState: "tense",
    },
    surprised: {
      browState: "raised",
      eyelidStateLeft: "wide",
      eyelidStateRight: "wide",
      pupilScale: "narrow",
      mouthState: "surprised",
    },
    afraid: {
      browState: "worried",
      eyelidStateLeft: "wide_fear",
      eyelidStateRight: "wide_fear",
      pupilScale: "narrow",
      mouthState: "parted",
      sweatLevel: 1,
      extraFX: ["tremble"],
    },
    disgusted: {
      browState: "asymmetric",
      eyelidStateLeft: "squint_focus",
      eyelidStateRight: "half_deep",
      gazeDirection: "left",
      mouthState: "pout",
    },
    skeptical: {
      browState: "asymmetric",
      eyelidStateLeft: "half_relaxed",
      eyelidStateRight: "squint_focus",
      gazeDirection: "right",
      mouthState: "smirk",
    },
    relieved: {
      browState: "soft",
      eyelidStateLeft: "closed_relaxed",
      eyelidStateRight: "closed_relaxed",
      mouthState: "soft_smile",
      extraFX: ["sparkle"],
    },
    confident: {
      browState: "focused",
      eyelidStateLeft: "half_relaxed",
      eyelidStateRight: "half_relaxed",
      gazeDirection: "center",
      mouthState: "smirk",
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

const HAIR_PRESET_TRAITS: Record<
  HairPresetId,
  Pick<
    SoulAppearance,
    | "hairBack"
    | "hairFront"
    | "hairSide"
    | "hairGathered"
    | "hairTexture"
  >
> = {
  copper_waves: {
    hairBack: "long",
    hairFront: "soft_bangs",
    hairSide: "long",
    hairGathered: "none",
    hairTexture: "wavy",
  },
  silver_ponytail: {
    hairBack: "long",
    hairFront: "open",
    hairSide: "soft",
    hairGathered: "tail",
    hairTexture: "straight",
  },
  black_bob: {
    hairBack: "bob",
    hairFront: "side_bangs",
    hairSide: "soft",
    hairGathered: "none",
    hairTexture: "straight",
  },
  rose_braid: {
    hairBack: "shoulder",
    hairFront: "soft_bangs",
    hairSide: "long",
    hairGathered: "braid",
    hairTexture: "curly",
  },
  chestnut_bun: {
    hairBack: "shoulder",
    hairFront: "soft_bangs",
    hairSide: "soft",
    hairGathered: "bun",
    hairTexture: "wavy",
  },
};

export function hairPresetForAppearance(
  appearance: SoulAppearance,
): HairPresetId {
  if (appearance.hairGathered === "tail") return "silver_ponytail";
  if (appearance.hairGathered === "braid") return "rose_braid";
  if (appearance.hairGathered === "bun") return "chestnut_bun";
  if (appearance.hairBack === "bob" || appearance.hairBack === "short") {
    return "black_bob";
  }
  return "copper_waves";
}

export function applyHairPreset<T extends SoulAppearance>(
  appearance: T,
  presetId: HairPresetId,
): T {
  return {
    ...appearance,
    ...HAIR_PRESET_TRAITS[presetId],
  };
}

const SKIN_TINTS: Record<SoulAppearance["skinTone"], number> = {
  fair: 0xffd9c2,
  warm: 0xffb982,
  brown: 0xc77f62,
  crimson: 0xdb6658,
};

const HAIR_TINTS: Record<SoulAppearance["hairColorPrimary"], number> = {
  silver: 0xe4e0f0,
  black: 0x363039,
  auburn: 0xb55b39,
  rose: 0xd45f8a,
};

const CSS_TINT_FILTERS: Record<number, string> = {
  [SKIN_TINTS.fair]: "sepia(.18) saturate(1.08) brightness(1.08)",
  [SKIN_TINTS.warm]: "sepia(.28) saturate(1.18) brightness(.98)",
  [SKIN_TINTS.brown]: "sepia(.42) saturate(1.3) brightness(.72)",
  [SKIN_TINTS.crimson]: "sepia(.35) saturate(1.65) hue-rotate(320deg) brightness(.88)",
  [HAIR_TINTS.silver]: "grayscale(1) brightness(1.38) contrast(.82)",
  [HAIR_TINTS.black]: "grayscale(1) brightness(.36) contrast(1.25)",
  [HAIR_TINTS.auburn]: "sepia(1) saturate(2.8) hue-rotate(330deg) brightness(.72)",
  [HAIR_TINTS.rose]: "sepia(1) saturate(2.7) hue-rotate(285deg) brightness(.88)",
};

export function cssFilterForLayer(layer: ModularCharacterLayer): string | undefined {
  return layer.tint === undefined ? undefined : CSS_TINT_FILTERS[layer.tint];
}

function fantasyLayers(appearance: SoulAppearance): ModularCharacterLayer[] {
  const backRoot = "/art/characters/v2/fullbody/fantasy_back";
  const midRoot = "/art/characters/v2/fullbody/fantasy_mid";
  const frontRoot = "/art/characters/v2/fullbody/fantasy_front";
  const layers: ModularCharacterLayer[] = [];

  if (appearance.tail === "fluffy") {
    layers.push({ id: "tail-fluffy", src: `${backRoot}/tail-fluffy.png`, z: 4 });
  } else if (appearance.tail === "demon") {
    layers.push({ id: "tail-demon", src: `${backRoot}/tail-demon.png`, z: 4 });
  } else if (appearance.tail === "fantasy" || appearance.tail === "segmented") {
    layers.push({ id: "tail-water", src: `${backRoot}/tail-water.png`, z: 4 });
  }

  if (appearance.wings === "angel" || appearance.wings === "small") {
    layers.push({ id: "wings-angel", src: `${backRoot}/wings-angel.png`, z: 6 });
  } else if (appearance.wings === "demon") {
    layers.push({ id: "wings-demon", src: `${backRoot}/wings-demon.png`, z: 6 });
  } else if (appearance.wings === "fairy") {
    layers.push({ id: "wings-fairy", src: `${backRoot}/wings-fairy.png`, z: 6 });
  }

  if (appearance.earType === "ram") {
    layers.push({ id: "ears-ram", src: `${midRoot}/ears-ram.png`, z: 16 });
  } else if (appearance.earType === "elf" || appearance.earType === "webbed") {
    layers.push({ id: "ears-elf", src: `${midRoot}/ears-elf.png`, z: 16 });
  }

  if (appearance.horns === "ram") {
    layers.push({ id: "horns-ram", src: `${midRoot}/horns-ram.png`, z: 18 });
  } else if (appearance.horns !== "none") {
    layers.push({ id: "horns-demon", src: `${midRoot}/horns-demon.png`, z: 25 });
  }

  if (appearance.halo !== "none") {
    layers.push({ id: "halo", src: `${frontRoot}/halo.png`, z: 42 });
  }

  return layers;
}

export function modularCharacterLayers(
  appearance: SoulAppearance,
  _outfit: TalkWardrobe,
  _pose: ModularPoseId = "idle",
  _expressionId: ExpressionId = "neutral",
): ModularCharacterLayer[] {
  void _pose;
  void _expressionId;
  const root = "/art/characters/v2/fullbody";
  const hairPreset = hairPresetForAppearance(appearance);
  const fantasy = fantasyLayers(appearance);
  // The rejected Alpha 0.7 pack baked eyes, clothes and sometimes a complete
  // second person into nominal "layers". V2 deliberately exposes only layers
  // whose authored anchors are validated. Unsupported selections stay in save
  // data for migration, but are never stacked into a visual Frankenstein.
  const bodyType = appearance.bodyType === "plush" ? "soft" : appearance.bodyType;
  const layers: ModularCharacterLayer[] = [
    ...fantasy.filter((layer) => layer.z < 20),
    {
      id: `core-${bodyType}`,
      src: `${root}/core/${bodyType}.png`,
      z: 20,
    },
    ...fantasy.filter((layer) => layer.z >= 20 && layer.z < 30),
    {
      id: `hair-${hairPreset}`,
      src: `${root}/hair/${hairPreset}.png`,
      z: 30,
    },
    ...fantasy.filter((layer) => layer.z >= 30),
  ];

  return layers.sort((a, b) => a.z - b.z);
}

export function appearanceSignature(appearance: SoulAppearance): string {
  return [
    appearance.bodyType,
    appearance.skinTone,
    appearance.faceShape,
    appearance.eyeShape,
    appearance.irisColor,
    hairPresetForAppearance(appearance),
    appearance.hairColorPrimary,
    appearance.earType,
    appearance.horns,
    appearance.halo,
    appearance.wings,
    appearance.tail,
    appearance.permanentMarks.join("."),
  ].join("-");
}
