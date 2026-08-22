import type { LocationId, NormalizedPoint } from "./game-state";

export type SceneLayoutId = "portrait" | "landscape";
export type SceneLayerId =
  | "background_far"
  | "background_mid"
  | "background_props_back"
  | "ambient_fx_back"
  | "interaction_surface"
  | "dirt_or_state_back"
  | "character"
  | "character_props"
  | "dirt_or_state_front"
  | "foreground_props"
  | "interaction_fx"
  | "ambient_fx_front"
  | "lighting_overlay"
  | "weather_overlay"
  | "ui";

export type FunctionalObjectId =
  | "food"
  | "wash"
  | "sleep"
  | "leisure"
  | "wardrobe"
  | "clean"
  | "travel";

export type UpgradeTier = "base" | "improved" | "advanced" | "special";
export type Facing = "left" | "right" | "front";
export type ActivityId =
  | "feed"
  | "wash"
  | "sleep"
  | "thoughts"
  | "wardrobe"
  | "clean"
  | "travel";

export type UnlockCondition =
  | { type: "always" }
  | { type: "story-phase"; phase: "free" }
  | { type: "feature"; featureId: string };

export interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CharacterAnchor {
  id: string;
  position: NormalizedPoint;
  facing: Facing;
  pose: "stand" | "sit" | "rest";
  safeRadius: number;
  depth: number;
}

export interface CharacterRoute {
  id: string;
  fromAnchorId: string;
  toAnchorId: string;
  waypoints: NormalizedPoint[];
  speed: number;
  reversible: boolean;
}

export interface VisualLayer {
  id: SceneLayerId;
  zIndex: number;
  assetSrc?: string;
  blendMode?: "normal" | "screen" | "multiply" | "soft-light";
}

export interface AmbientEffect {
  id: string;
  layer: "ambient_fx_back" | "ambient_fx_front";
  density: number;
  reducedMotionDensity: number;
}

export interface ObjectUpgradeLevel {
  tier: UpgradeTier;
  label: string;
  cost: number;
  effectDescription: string;
  effectModifiers: Partial<{
    hunger: number;
    hygiene: number;
    energy: number;
    leisure: number;
    cleanliness: number;
    coins: number;
  }>;
  availableActions: ActivityId[];
  visualStateId: string;
  sfxId: string;
}

export interface InteractionAction {
  id: ActivityId;
  label: string;
  effectDescription: string;
  activityId: ActivityId;
}

export interface InteractiveObjectDefinition {
  id: string;
  functionalId: FunctionalObjectId;
  displayName: string;
  upgradeTrackId: string;
  iconSrc: string;
  primaryAction: InteractionAction;
  inspectText: string;
  unlockCondition: UnlockCondition;
  upgradeLevels: ObjectUpgradeLevel[];
}

export interface LocationObjectPlacement {
  instanceId: string;
  definitionId: string;
  visualVariantId: string;
  assetSrc: string;
  root: NormalizedPoint;
  hitbox: NormalizedRect;
  approachAnchorId: string;
  activityAnchorId: string;
  menuAnchor: NormalizedPoint;
}

export interface LocationLayoutDefinition {
  virtualCanvas: { width: number; height: number };
  gameplaySafeRect: NormalizedRect;
  backgroundSrc: string;
  layers: VisualLayer[];
  anchors: Record<string, CharacterAnchor>;
  routes: Record<string, CharacterRoute>;
  objectPlacements: LocationObjectPlacement[];
}

export interface LocationDefinition {
  id: LocationId;
  displayName: string;
  unlockCondition: UnlockCondition;
  layouts: Record<SceneLayoutId, LocationLayoutDefinition>;
  ambientEffects: AmbientEffect[];
  weatherEffect?: "rain" | "mist" | "sea-spray";
}

export interface ActivityDefinition {
  id: ActivityId;
  label: string;
  objectId: FunctionalObjectId;
  canInterrupt: boolean;
  resultDelayMs: number;
}

export const SCENE_LAYER_ORDER: readonly SceneLayerId[] = [
  "background_far",
  "background_mid",
  "background_props_back",
  "ambient_fx_back",
  "interaction_surface",
  "dirt_or_state_back",
  "character",
  "character_props",
  "dirt_or_state_front",
  "foreground_props",
  "interaction_fx",
  "ambient_fx_front",
  "lighting_overlay",
  "weather_overlay",
  "ui",
] as const;

const SCENE_LAYERS: VisualLayer[] = SCENE_LAYER_ORDER.map((id, index) => ({
  id,
  zIndex: index * 10,
  blendMode:
    id === "lighting_overlay"
      ? "soft-light"
      : id.includes("dirt")
        ? "multiply"
        : "normal",
}));

const objectIcon = (id: FunctionalObjectId) => `/art/objects/${id}.svg`;

function upgradeTrack(
  functionalId: FunctionalObjectId,
  effects: [
    ObjectUpgradeLevel["effectModifiers"],
    ObjectUpgradeLevel["effectModifiers"],
    ObjectUpgradeLevel["effectModifiers"],
    ObjectUpgradeLevel["effectModifiers"],
  ],
  descriptions: [string, string, string, string],
  action: ActivityId,
): ObjectUpgradeLevel[] {
  const tiers: UpgradeTier[] = ["base", "improved", "advanced", "special"];
  const labels = ["Базовый", "Улучшенный", "Продвинутый", "Особый"];
  const costs = [0, 18, 34, 58];
  return tiers.map((tier, index) => ({
    tier,
    label: labels[index],
    cost: costs[index],
    effectDescription: descriptions[index],
    effectModifiers: effects[index],
    availableActions: [action],
    visualStateId: `${functionalId}.${tier}`,
    sfxId: `object.${functionalId}.${tier}`,
  }));
}

export const INTERACTIVE_OBJECT_DEFINITIONS: Record<
  FunctionalObjectId,
  InteractiveObjectDefinition
> = {
  food: {
    id: "care.food",
    functionalId: "food",
    displayName: "Источник еды",
    upgradeTrackId: "care.food",
    iconSrc: objectIcon("food"),
    primaryAction: {
      id: "feed",
      label: "Покормить",
      effectDescription: "+38 к сытости",
      activityId: "feed",
    },
    inspectText:
      "В каждом мире выглядит иначе, но хранит общий прогресс заботы.",
    unlockCondition: { type: "story-phase", phase: "free" },
    upgradeLevels: upgradeTrack(
      "food",
      [
        { hunger: 38 },
        { hunger: 42 },
        { hunger: 46, coins: 1 },
        { hunger: 50, coins: 2 },
      ],
      [
        "+38 к сытости",
        "+42 к сытости",
        "+46 к сытости · первая порция приносит монету",
        "+50 к сытости · открывает особую подачу",
      ],
      "feed",
    ),
  },
  wash: {
    id: "care.wash",
    functionalId: "wash",
    displayName: "Место мытья",
    upgradeTrackId: "care.wash",
    iconSrc: objectIcon("wash"),
    primaryAction: {
      id: "wash",
      label: "Помыться",
      effectDescription: "+58 к чистоте",
      activityId: "wash",
    },
    inspectText:
      "Грязь персонажа и грязь мира очищаются разными действиями.",
    unlockCondition: { type: "story-phase", phase: "free" },
    upgradeLevels: upgradeTrack(
      "wash",
      [
        { hygiene: 58 },
        { hygiene: 64 },
        { hygiene: 70, coins: 1 },
        { hygiene: 78, coins: 2 },
      ],
      [
        "+58 к чистоте",
        "быстрее восстанавливает чистоту",
        "+70 к чистоте · мягкий след пара",
        "+78 к чистоте · особая итоговая реакция",
      ],
      "wash",
    ),
  },
  sleep: {
    id: "care.sleep",
    functionalId: "sleep",
    displayName: "Место отдыха",
    upgradeTrackId: "care.sleep",
    iconSrc: objectIcon("sleep"),
    primaryAction: {
      id: "sleep",
      label: "Отдохнуть",
      effectDescription: "+45 к энергии",
      activityId: "sleep",
    },
    inspectText:
      "Самостоятельный отдых декоративен; параметры меняются только по выбору игрока.",
    unlockCondition: { type: "story-phase", phase: "free" },
    upgradeLevels: upgradeTrack(
      "sleep",
      [
        { energy: 45 },
        { energy: 54 },
        { energy: 62 },
        { energy: 72, leisure: 4 },
      ],
      [
        "+45 к энергии",
        "+54 к энергии",
        "+62 к энергии · спокойнее пробуждение",
        "+72 к энергии · немного снижает скуку",
      ],
      "sleep",
    ),
  },
  leisure: {
    id: "care.leisure",
    functionalId: "leisure",
    displayName: "Досуг",
    upgradeTrackId: "care.leisure",
    iconSrc: objectIcon("leisure"),
    primaryAction: {
      id: "thoughts",
      label: "Поиграть",
      effectDescription: "+34 к досугу",
      activityId: "thoughts",
    },
    inspectText:
      "В комнате это шахматы, в других мирах функциональная оболочка меняется.",
    unlockCondition: { type: "story-phase", phase: "free" },
    upgradeLevels: upgradeTrack(
      "leisure",
      [
        { leisure: 34 },
        { leisure: 40 },
        { leisure: 48, coins: 2 },
        { leisure: 58, coins: 4 },
      ],
      [
        "+34 к досугу",
        "+40 к досугу",
        "первая игра за день приносит больше монет",
        "+58 к досугу · особый игровой вариант",
      ],
      "thoughts",
    ),
  },
  wardrobe: {
    id: "care.wardrobe",
    functionalId: "wardrobe",
    displayName: "Гардероб",
    upgradeTrackId: "care.wardrobe",
    iconSrc: objectIcon("wardrobe"),
    primaryAction: {
      id: "wardrobe",
      label: "Переодеться",
      effectDescription: "Открыть доступные комплекты",
      activityId: "wardrobe",
    },
    inspectText:
      "Смена одежды не меняет лицо, рост, pivot или выбранный геном.",
    unlockCondition: { type: "story-phase", phase: "free" },
    upgradeLevels: upgradeTrack(
      "wardrobe",
      [{}, {}, {}, {}],
      [
        "три базовых образа",
        "открывает новые комплекты одежды",
        "добавляет аксессуары",
        "открывает сюжетный комплект",
      ],
      "wardrobe",
    ),
  },
  clean: {
    id: "care.clean",
    functionalId: "clean",
    displayName: "Набор для уборки",
    upgradeTrackId: "care.clean",
    iconSrc: objectIcon("clean"),
    primaryAction: {
      id: "clean",
      label: "Прибраться",
      effectDescription: "+64 к порядку",
      activityId: "clean",
    },
    inspectText:
      "Очищает базовую сцену и локальные загрязнения объектов.",
    unlockCondition: { type: "story-phase", phase: "free" },
    upgradeLevels: upgradeTrack(
      "clean",
      [
        { cleanliness: 64 },
        { cleanliness: 70 },
        { cleanliness: 78, coins: 1 },
        { cleanliness: 88, coins: 2 },
      ],
      [
        "+64 к порядку",
        "быстрее восстанавливает чистоту мира",
        "+78 к порядку · очищает два локальных следа",
        "+88 к порядку · оставляет тёплый свет",
      ],
      "clean",
    ),
  },
  travel: {
    id: "care.travel",
    functionalId: "travel",
    displayName: "Путь",
    upgradeTrackId: "care.travel",
    iconSrc: objectIcon("travel"),
    primaryAction: {
      id: "travel",
      label: "Выбрать мир",
      effectDescription: "Открыть карту переезда",
      activityId: "travel",
    },
    inspectText:
      "Маршрут между мирами; функциональный ID сохраняется при смене оболочки.",
    unlockCondition: { type: "story-phase", phase: "free" },
    upgradeLevels: upgradeTrack(
      "travel",
      [{}, {}, {}, {}],
      [
        "доступ к открытым мирам",
        "сохраняет избранный якорь",
        "добавляет атмосферный след перехода",
        "открывает сюжетный путь",
      ],
      "travel",
    ),
  },
};

const OBJECT_ORDER: FunctionalObjectId[] = [
  "food",
  "wash",
  "sleep",
  "leisure",
  "wardrobe",
  "clean",
  "travel",
];

type PlacementSeed = Record<
  FunctionalObjectId,
  {
    root: NormalizedPoint;
    hitbox: NormalizedRect;
    menu?: NormalizedPoint;
  }
>;

function makeAnchor(
  id: string,
  position: NormalizedPoint,
  facing: Facing = "front",
  pose: CharacterAnchor["pose"] = "stand",
): CharacterAnchor {
  return {
    id,
    position,
    facing,
    pose,
    safeRadius: 0.04,
    depth: 60,
  };
}

function makeLayout(
  location: LocationId,
  layout: SceneLayoutId,
  backgroundSrc: string,
  seeds: PlacementSeed,
): LocationLayoutDefinition {
  const anchors: Record<string, CharacterAnchor> = {
    "idle.center": makeAnchor("idle.center", { x: 0.52, y: 0.86 }),
    "idle.left": makeAnchor("idle.left", { x: 0.38, y: 0.86 }, "right"),
    "idle.right": makeAnchor("idle.right", { x: 0.66, y: 0.86 }, "left"),
  };
  const routes: Record<string, CharacterRoute> = {};
  const objectPlacements = OBJECT_ORDER.map((functionalId) => {
    const seed = seeds[functionalId];
    const approachAnchorId = `${functionalId}.approach`;
    const activityAnchorId = `${functionalId}.activity`;
    const center = {
      x: clampNormalized(seed.root.x + (seed.root.x < 0.5 ? 0.09 : -0.09)),
      y: 0.86,
    };
    const facing: Facing = seed.root.x < 0.5 ? "left" : "right";
    anchors[approachAnchorId] = makeAnchor(
      approachAnchorId,
      center,
      facing,
      functionalId === "sleep" ? "rest" : functionalId === "leisure" ? "sit" : "stand",
    );
    anchors[activityAnchorId] = makeAnchor(
      activityAnchorId,
      center,
      facing,
      functionalId === "sleep" ? "rest" : functionalId === "leisure" ? "sit" : "stand",
    );
    routes[`idle.center>${approachAnchorId}`] = {
      id: `idle.center>${approachAnchorId}`,
      fromAnchorId: "idle.center",
      toAnchorId: approachAnchorId,
      waypoints: [
        { x: 0.52, y: 0.86 },
        { x: (0.52 + center.x) / 2, y: 0.86 },
        center,
      ],
      speed: layout === "portrait" ? 0.2 : 0.24,
      reversible: true,
    };
    return {
      instanceId: `${location}.${functionalId}`,
      definitionId: INTERACTIVE_OBJECT_DEFINITIONS[functionalId].id,
      visualVariantId: `${location}.${functionalId}`,
      assetSrc: objectIcon(functionalId),
      root: seed.root,
      hitbox: seed.hitbox,
      approachAnchorId,
      activityAnchorId,
      menuAnchor: seed.menu ?? seed.root,
    };
  });

  return {
    virtualCanvas:
      layout === "portrait"
        ? { width: 941, height: 1672 }
        : { width: 1672, height: 941 },
    gameplaySafeRect: { x: 0.03, y: 0.08, width: 0.94, height: 0.82 },
    backgroundSrc,
    layers: SCENE_LAYERS.map((layer) => ({ ...layer })),
    anchors,
    routes,
    objectPlacements,
  };
}

function clampNormalized(value: number) {
  return Math.max(0.04, Math.min(0.96, value));
}

const ROOM_LANDSCAPE: PlacementSeed = {
  food: {
    root: { x: 0.085, y: 0.48 },
    hitbox: { x: 0.02, y: 0.24, width: 0.14, height: 0.4 },
  },
  wash: {
    root: { x: 0.91, y: 0.55 },
    hitbox: { x: 0.83, y: 0.32, width: 0.16, height: 0.31 },
  },
  sleep: {
    root: { x: 0.66, y: 0.49 },
    hitbox: { x: 0.54, y: 0.34, width: 0.24, height: 0.24 },
  },
  leisure: {
    root: { x: 0.2, y: 0.78 },
    hitbox: { x: 0.08, y: 0.67, width: 0.2, height: 0.23 },
  },
  wardrobe: {
    root: { x: 0.85, y: 0.78 },
    hitbox: { x: 0.78, y: 0.66, width: 0.15, height: 0.22 },
  },
  clean: {
    root: { x: 0.77, y: 0.55 },
    hitbox: { x: 0.74, y: 0.42, width: 0.1, height: 0.2 },
  },
  travel: {
    root: { x: 0.5, y: 0.2 },
    hitbox: { x: 0.4, y: 0.08, width: 0.2, height: 0.29 },
  },
};

const ROOM_PORTRAIT: PlacementSeed = {
  food: {
    root: { x: 0.15, y: 0.45 },
    hitbox: { x: 0.03, y: 0.31, width: 0.25, height: 0.25 },
  },
  wash: {
    root: { x: 0.89, y: 0.54 },
    hitbox: { x: 0.77, y: 0.4, width: 0.22, height: 0.22 },
  },
  sleep: {
    root: { x: 0.43, y: 0.39 },
    hitbox: { x: 0.25, y: 0.31, width: 0.36, height: 0.17 },
  },
  leisure: {
    root: { x: 0.83, y: 0.8 },
    hitbox: { x: 0.7, y: 0.7, width: 0.27, height: 0.19 },
  },
  wardrobe: {
    root: { x: 0.12, y: 0.78 },
    hitbox: { x: 0.01, y: 0.67, width: 0.2, height: 0.22 },
  },
  clean: {
    root: { x: 0.73, y: 0.54 },
    hitbox: { x: 0.65, y: 0.45, width: 0.13, height: 0.17 },
  },
  travel: {
    root: { x: 0.5, y: 0.18 },
    hitbox: { x: 0.32, y: 0.08, width: 0.36, height: 0.25 },
  },
};

function shiftedSeeds(
  source: PlacementSeed,
  delta: Partial<Record<FunctionalObjectId, NormalizedPoint>>,
): PlacementSeed {
  return Object.fromEntries(
    OBJECT_ORDER.map((id) => {
      const shift = delta[id] ?? { x: 0, y: 0 };
      const original = source[id];
      return [
        id,
        {
          ...original,
          root: {
            x: clampNormalized(original.root.x + shift.x),
            y: clampNormalized(original.root.y + shift.y),
          },
          hitbox: {
            ...original.hitbox,
            x: clampNormalized(original.hitbox.x + shift.x),
            y: clampNormalized(original.hitbox.y + shift.y),
          },
        },
      ];
    }),
  ) as PlacementSeed;
}

function locationDefinition(
  id: LocationId,
  name: string,
  effects: AmbientEffect[],
  landscapeSeeds: PlacementSeed,
  portraitSeeds: PlacementSeed,
  weatherEffect?: LocationDefinition["weatherEffect"],
): LocationDefinition {
  return {
    id,
    displayName: name,
    unlockCondition: { type: "story-phase", phase: "free" },
    layouts: {
      landscape: makeLayout(
        id,
        "landscape",
        `/art/${id}-desktop.webp`,
        landscapeSeeds,
      ),
      portrait: makeLayout(
        id,
        "portrait",
        `/art/${id}-mobile.webp`,
        portraitSeeds,
      ),
    },
    ambientEffects: effects,
    weatherEffect,
  };
}

export const LOCATION_DEFINITIONS: Record<LocationId, LocationDefinition> = {
  room: locationDefinition(
    "room",
    "Комната",
    [
      { id: "room.dust.back", layer: "ambient_fx_back", density: 5, reducedMotionDensity: 1 },
      { id: "room.dust.front", layer: "ambient_fx_front", density: 4, reducedMotionDensity: 1 },
    ],
    ROOM_LANDSCAPE,
    ROOM_PORTRAIT,
  ),
  forest: locationDefinition(
    "forest",
    "Лесная поляна",
    [
      { id: "forest.motes.back", layer: "ambient_fx_back", density: 8, reducedMotionDensity: 2 },
      { id: "forest.leaves.front", layer: "ambient_fx_front", density: 4, reducedMotionDensity: 1 },
    ],
    shiftedSeeds(ROOM_LANDSCAPE, {
      food: { x: 0.08, y: 0.02 },
      wash: { x: -0.09, y: 0.04 },
      sleep: { x: 0.07, y: 0.08 },
      leisure: { x: 0.12, y: -0.03 },
    }),
    shiftedSeeds(ROOM_PORTRAIT, {
      food: { x: 0.04, y: 0.02 },
      wash: { x: -0.05, y: 0.05 },
      sleep: { x: 0.08, y: 0.05 },
    }),
    "mist",
  ),
  beach: locationDefinition(
    "beach",
    "Берег",
    [
      { id: "beach.haze.back", layer: "ambient_fx_back", density: 5, reducedMotionDensity: 1 },
      { id: "beach.spray.front", layer: "ambient_fx_front", density: 6, reducedMotionDensity: 2 },
    ],
    shiftedSeeds(ROOM_LANDSCAPE, {
      food: { x: 0.06, y: 0.1 },
      wash: { x: -0.02, y: 0.1 },
      sleep: { x: 0.08, y: 0.09 },
      travel: { x: 0.27, y: 0.1 },
    }),
    shiftedSeeds(ROOM_PORTRAIT, {
      food: { x: 0.05, y: 0.08 },
      wash: { x: -0.04, y: 0.11 },
      travel: { x: 0.23, y: 0.1 },
    }),
    "sea-spray",
  ),
  cemetery: locationDefinition(
    "cemetery",
    "Старое кладбище",
    [
      { id: "cemetery.fog.back", layer: "ambient_fx_back", density: 7, reducedMotionDensity: 2 },
      { id: "cemetery.ash.front", layer: "ambient_fx_front", density: 3, reducedMotionDensity: 1 },
    ],
    shiftedSeeds(ROOM_LANDSCAPE, {
      food: { x: 0.06, y: 0.03 },
      wash: { x: -0.02, y: 0.04 },
      clean: { x: -0.08, y: 0.05 },
      sleep: { x: -0.02, y: 0.08 },
      travel: { x: 0.18, y: 0.08 },
    }),
    shiftedSeeds(ROOM_PORTRAIT, {
      wash: { x: 0, y: 0.06 },
      clean: { x: -0.12, y: 0.06 },
      travel: { x: 0.2, y: 0.08 },
    }),
    "rain",
  ),
};

export const ACTIVITY_DEFINITIONS: Record<ActivityId, ActivityDefinition> = {
  feed: { id: "feed", label: "Покормить", objectId: "food", canInterrupt: false, resultDelayMs: 900 },
  wash: { id: "wash", label: "Помыться", objectId: "wash", canInterrupt: false, resultDelayMs: 360 },
  sleep: { id: "sleep", label: "Отдохнуть", objectId: "sleep", canInterrupt: false, resultDelayMs: 2200 },
  thoughts: { id: "thoughts", label: "Суетные мысли", objectId: "leisure", canInterrupt: true, resultDelayMs: 360 },
  wardrobe: { id: "wardrobe", label: "Переодеться", objectId: "wardrobe", canInterrupt: true, resultDelayMs: 0 },
  clean: { id: "clean", label: "Прибраться", objectId: "clean", canInterrupt: false, resultDelayMs: 360 },
  travel: { id: "travel", label: "Выбрать мир", objectId: "travel", canInterrupt: true, resultDelayMs: 0 },
};

export function nextUpgradeLevel(
  definition: InteractiveObjectDefinition,
  currentTier: UpgradeTier,
) {
  const index = definition.upgradeLevels.findIndex(
    (level) => level.tier === currentTier,
  );
  return index >= 0 ? definition.upgradeLevels[index + 1] ?? null : null;
}

export function upgradeLevel(
  definition: InteractiveObjectDefinition,
  tier: UpgradeTier,
) {
  return (
    definition.upgradeLevels.find((level) => level.tier === tier) ??
    definition.upgradeLevels[0]
  );
}
