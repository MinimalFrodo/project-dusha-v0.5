import {
  cloneAppearance,
  clothingSlotsForWardrobe,
  isSoulGenomeId,
  type SoulAppearance,
  type SoulGenomeId,
} from "./soul-visual-system";
import { gameStorage } from "./game-storage";
import type { FunctionalObjectId, UpgradeTier } from "./game-definitions";

export const RUN_STORAGE_KEY = "soul.run.v1";
export const META_STORAGE_KEY = "soul.meta.v1";
export const SETTINGS_STORAGE_KEY = "soul.settings.v1";

export const TWELVE_HOURS = 12 * 60 * 60 * 1000;
export const FOUR_HOURS = 4 * 60 * 60 * 1000;
export const FORTY_EIGHT_HOURS = 48 * 60 * 60 * 1000;

export type StoryPhase =
  | "signal"
  | "awakened"
  | "drag"
  | "player-name"
  | "address"
  | "tone"
  | "soul-name"
  | "named"
  | "hunger"
  | "feed"
  | "body-prompt"
  | "creator"
  | "body-reveal"
  | "location-choice"
  | "settled"
  | "free";

export type AddressChoice = "boss" | "friend" | "name";
export type RelationshipTone = "care" | "friend" | "flirt";
export type BodyType = "slim" | "fit" | "curvy" | "soft" | "plush";
export type SkinTone = "fair" | "warm" | "brown" | "crimson";
export type HairStyle = "bob" | "long" | "short" | "messy";
export type HairColor = "silver" | "black" | "auburn" | "rose";
export type FantasyTrait = "none" | "horns" | "halo" | "ram" | "elf";
export type OutfitId = "forest" | "punk" | "home";
export type Archetype = "steady" | "rebel" | "gentle" | "dreamer";
export type LocationId = "room" | "forest" | "beach" | "cemetery";
export type RequestKind = "feed" | "wash" | "clean" | "play";

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface AvatarState extends SoulAppearance {
  // Legacy render shortcuts stay available while Home art is migrated to layers.
  body: BodyType;
  skin: SkinTone;
  hair: HairStyle;
  hairColor: HairColor;
  fantasy: FantasyTrait;
  outfit: OutfitId;
  confirmed: boolean;
}

export interface NeedState {
  hunger: number;
  hygiene: number;
  leisure: number;
  energy: number;
}

export interface RelationshipState {
  attachment: number;
  emotional: number;
  sin: number;
  care: number;
  friend: number;
  flirt: number;
}

export interface ActionLog {
  lastFeedAt: number | null;
  lastWashRewardAt: number | null;
  lastCleanRewardAt: number | null;
  lastSleepAt: number | null;
  lastPlayAt: number | null;
  lastContactAt: number | null;
  recentContactTimestamps: number[];
  gameRewardTimestamps: number[];
  overfeedWarnings: number;
}

export type SoulMood =
  | "calm"
  | "warm"
  | "lonely"
  | "tired"
  | "annoyed"
  | "guarded";

export interface SocialContextState {
  mood: SoulMood;
  intrusion: number;
  neglect: number;
  lastRefusalAt: number | null;
}

export interface WorldTraceInstance {
  id: string;
  slotId: string;
  createdAt: number;
}

export interface LocationRuntimeState {
  cleanliness: number;
  dirtStage: number;
  objectDirt: Record<FunctionalObjectId, number>;
  boredomTraces: WorldTraceInstance[];
  temporaryAftereffects: string[];
  damageStage: number;
  magicDistortionStage: number;
  restorationStage: number;
}

export interface WorldProgressState {
  currentLocationId: LocationId | null;
  upgradeByTrack: Record<string, UpgradeTier>;
  locations: Record<LocationId, LocationRuntimeState>;
}

export interface SignificantAction {
  id: string;
  kind:
    | "feed"
    | "wash"
    | "clean"
    | "play"
    | "sleep"
    | "talk"
    | "touch"
    | "upgrade"
    | "travel";
  at: number;
  detail?: string;
}

export interface SoulRequest {
  kind: RequestKind;
  issuedAt: number;
  expiresAt: number;
  fulfilled: boolean;
}

export interface RunState {
  schemaVersion: 5;
  phase: StoryPhase;
  playerName: string;
  address: AddressChoice | null;
  tone: RelationshipTone | null;
  soulName: string;
  nameReaction: string;
  soulPosition: NormalizedPoint;
  fed: boolean;
  feedAttempts: number;
  avatar: AvatarState;
  archetype: Archetype | null;
  location: LocationId | null;
  needs: NeedState;
  relationship: RelationshipState;
  social: SocialContextState;
  world: WorldProgressState;
  currentAnchorId: string;
  actionLog: ActionLog;
  lastSignificantActions: SignificantAction[];
  completedTalks: string[];
  request: SoulRequest | null;
  sessionCount: number;
  createdAt: number;
  updatedAt: number;
  lastNeedTickAt: number;
  lastVisitAt: number;
}

export interface MetaState {
  schemaVersion: 5;
  coins: number;
  unlockedAchievements: string[];
  unreadAchievements: string[];
  unlockedLocations: LocationId[];
  unlockedFeatures: string[];
  unreadStories: string[];
}

export interface SettingsState {
  schemaVersion: 5;
  muted: boolean;
}

export interface GameState {
  run: RunState;
  meta: MetaState;
  settings: SettingsState;
  returning: boolean;
  offlineSummary: string[];
}

type LegacyRun = Omit<
  Partial<RunState>,
  | "schemaVersion"
  | "avatar"
  | "needs"
  | "relationship"
  | "social"
  | "world"
  | "actionLog"
> & {
  schemaVersion?: number;
  phase?: StoryPhase | "free";
  avatar?: Partial<AvatarState>;
  needs?: Partial<NeedState> & { roomClean?: number };
  relationship?: Partial<RelationshipState>;
  social?: Partial<SocialContextState>;
  world?: Partial<WorldProgressState> & {
    locations?: Partial<Record<LocationId, Partial<LocationRuntimeState>>>;
  };
  actionLog?: Partial<ActionLog>;
};

type LegacyMeta = Omit<Partial<MetaState>, "schemaVersion"> & {
  schemaVersion?: number;
};

const clamp = (value: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const FUNCTIONAL_OBJECT_IDS: FunctionalObjectId[] = [
  "food",
  "wash",
  "sleep",
  "leisure",
  "wardrobe",
  "clean",
  "travel",
];

function createObjectDirt(value = 12): Record<FunctionalObjectId, number> {
  return Object.fromEntries(
    FUNCTIONAL_OBJECT_IDS.map((id) => [id, value]),
  ) as Record<FunctionalObjectId, number>;
}

export function createDefaultLocationRuntime(
  cleanliness = 76,
): LocationRuntimeState {
  return {
    cleanliness,
    dirtStage: cleanliness >= 70 ? 0 : cleanliness >= 40 ? 1 : 2,
    objectDirt: createObjectDirt(Math.max(0, 100 - cleanliness)),
    boredomTraces: [],
    temporaryAftereffects: [],
    damageStage: 0,
    magicDistortionStage: 0,
    restorationStage: 0,
  };
}

export function createDefaultWorldProgress(): WorldProgressState {
  return {
    currentLocationId: null,
    upgradeByTrack: {
      "care.food": "base",
      "care.wash": "base",
      "care.sleep": "base",
      "care.leisure": "base",
      "care.wardrobe": "base",
      "care.clean": "base",
      "care.travel": "base",
    },
    locations: {
      room: createDefaultLocationRuntime(76),
      forest: createDefaultLocationRuntime(82),
      beach: createDefaultLocationRuntime(78),
      cemetery: createDefaultLocationRuntime(68),
    },
  };
}

export function currentLocationRuntime(
  run: Pick<RunState, "location" | "world">,
): LocationRuntimeState {
  const location = run.location ?? run.world.currentLocationId ?? "room";
  return run.world.locations[location];
}

export function currentWorldCleanliness(
  run: Pick<RunState, "location" | "world">,
) {
  return currentLocationRuntime(run).cleanliness;
}

export function patchCurrentLocation(
  run: RunState,
  patch:
    | Partial<LocationRuntimeState>
    | ((current: LocationRuntimeState) => LocationRuntimeState),
): RunState {
  const location = run.location ?? run.world.currentLocationId ?? "room";
  const current = run.world.locations[location];
  const next = typeof patch === "function" ? patch(current) : { ...current, ...patch };
  return {
    ...run,
    world: {
      ...run.world,
      currentLocationId: location,
      locations: {
        ...run.world.locations,
        [location]: {
          ...next,
          cleanliness: clamp(next.cleanliness),
          dirtStage:
            next.cleanliness >= 70 ? 0 : next.cleanliness >= 40 ? 1 : 2,
        },
      },
    },
  };
}

export function recordSignificantAction(
  run: RunState,
  action: Omit<SignificantAction, "id" | "at"> & {
    id?: string;
    at?: number;
  },
): RunState {
  const at = action.at ?? Date.now();
  const next: SignificantAction = {
    id: action.id ?? `${action.kind}.${at}`,
    kind: action.kind,
    at,
    detail: action.detail,
  };
  return {
    ...run,
    lastSignificantActions: [next, ...run.lastSignificantActions].slice(0, 24),
  };
}

export function createDefaultAvatar(): AvatarState {
  return createAvatarFromGenome("hearth_ram", "forest", false);
}

function legacyAppearanceShortcuts(appearance: SoulAppearance) {
  const hair: HairStyle =
    appearance.hairBack === "short"
      ? "short"
      : appearance.hairBack === "bob"
        ? "bob"
        : appearance.hairBack === "shoulder"
          ? "messy"
          : "long";
  const fantasy: FantasyTrait =
    appearance.earType === "ram" || appearance.horns === "ram"
      ? "ram"
      : appearance.halo !== "none"
        ? "halo"
        : appearance.horns !== "none" || appearance.wings === "demon"
          ? "horns"
          : appearance.earType === "elf" || appearance.earType === "webbed"
            ? "elf"
            : "none";

  return {
    body: appearance.bodyType,
    skin: appearance.skinTone,
    hair,
    hairColor: appearance.hairColorPrimary,
    fantasy,
  };
}

export function updateAvatarAppearance(
  avatar: AvatarState,
  patch: Partial<SoulAppearance>,
): AvatarState {
  const next = { ...avatar, ...patch } as AvatarState;
  return {
    ...next,
    ...legacyAppearanceShortcuts(next),
  };
}

export function createAvatarFromGenome(
  genomeId: SoulGenomeId,
  outfit: OutfitId = "forest",
  confirmed = true,
): AvatarState {
  const appearance = cloneAppearance(genomeId);

  return {
    ...appearance,
    ...legacyAppearanceShortcuts(appearance),
    outfit,
    clothingSlots: clothingSlotsForWardrobe(outfit),
    confirmed,
  };
}

function migrateAvatar(
  rawAvatar: Partial<AvatarState> | undefined,
  fallback: AvatarState,
): AvatarState {
  if (!rawAvatar) return fallback;

  const genomeId: SoulGenomeId = isSoulGenomeId(rawAvatar.genomeId)
    ? rawAvatar.genomeId
    : rawAvatar.fantasy === "horns"
      ? "thorn"
      : rawAvatar.fantasy === "halo"
        ? "starlight"
        : rawAvatar.fantasy === "elf"
          ? "tide"
          : "hearth_ram";
  const appearance = cloneAppearance(genomeId);
  const legacyHair = rawAvatar.hair ?? fallback.hair;
  const legacyFantasy = rawAvatar.fantasy ?? fallback.fantasy;

  return {
    ...fallback,
    ...appearance,
    ...rawAvatar,
    genomeId,
    body: rawAvatar.body ?? appearance.bodyType,
    skin: rawAvatar.skin ?? appearance.skinTone,
    hair: legacyHair,
    hairColor: rawAvatar.hairColor ?? appearance.hairColorPrimary,
    fantasy: legacyFantasy,
    earType:
      rawAvatar.earType ??
      (legacyFantasy === "ram"
        ? "ram"
        : legacyFantasy === "elf"
          ? "elf"
          : appearance.earType),
    horns:
      rawAvatar.horns ??
      (legacyFantasy === "ram"
        ? "ram"
        : legacyFantasy === "horns"
          ? "demonic"
          : appearance.horns),
    halo:
      rawAvatar.halo ??
      (legacyFantasy === "halo" ? "light" : appearance.halo),
    permanentMarks: Array.isArray(rawAvatar.permanentMarks)
      ? rawAvatar.permanentMarks
      : [...appearance.permanentMarks],
    clothingSlots: {
      ...appearance.clothingSlots,
      ...(rawAvatar.clothingSlots ?? {}),
    },
    accessories: Array.isArray(rawAvatar.accessories)
      ? rawAvatar.accessories
      : [...appearance.accessories],
    preferredExpressions: Array.isArray(rawAvatar.preferredExpressions)
      ? rawAvatar.preferredExpressions
      : [...appearance.preferredExpressions],
    preferredGestures: Array.isArray(rawAvatar.preferredGestures)
      ? rawAvatar.preferredGestures
      : [...appearance.preferredGestures],
  };
}

export function createDefaultGameState(): GameState {
  const now = Date.now();

  return {
    run: {
      schemaVersion: 5,
      phase: "signal",
      playerName: "",
      address: null,
      tone: null,
      soulName: "",
      nameReaction: "",
      soulPosition: { x: 0.7, y: 0.46 },
      fed: false,
      feedAttempts: 0,
      avatar: createDefaultAvatar(),
      archetype: null,
      location: null,
      needs: {
        hunger: 55,
        hygiene: 72,
        leisure: 64,
        energy: 74,
      },
      relationship: {
        attachment: 0,
        emotional: 0,
        sin: 0,
        care: 0,
        friend: 0,
        flirt: 0,
      },
      social: {
        mood: "calm",
        intrusion: 0,
        neglect: 0,
        lastRefusalAt: null,
      },
      world: createDefaultWorldProgress(),
      currentAnchorId: "idle.center",
      actionLog: {
        lastFeedAt: null,
        lastWashRewardAt: null,
        lastCleanRewardAt: null,
        lastSleepAt: null,
        lastPlayAt: null,
        lastContactAt: null,
        recentContactTimestamps: [],
        gameRewardTimestamps: [],
        overfeedWarnings: 0,
      },
      lastSignificantActions: [],
      completedTalks: [],
      request: null,
      sessionCount: 1,
      createdAt: now,
      updatedAt: now,
      lastNeedTickAt: now,
      lastVisitAt: now,
    },
    meta: {
      schemaVersion: 5,
      coins: 0,
      unlockedAchievements: [],
      unreadAchievements: [],
      unlockedLocations: [],
      unlockedFeatures: [],
      unreadStories: [],
    },
    settings: {
      schemaVersion: 5,
      muted: false,
    },
    returning: false,
    offlineSummary: [],
  };
}

function migrateLocationRuntime(
  raw: Partial<LocationRuntimeState> | undefined,
  fallback: LocationRuntimeState,
): LocationRuntimeState {
  const cleanliness = clamp(raw?.cleanliness ?? fallback.cleanliness);
  return {
    ...fallback,
    ...(raw ?? {}),
    cleanliness,
    dirtStage: cleanliness >= 70 ? 0 : cleanliness >= 40 ? 1 : 2,
    objectDirt: {
      ...fallback.objectDirt,
      ...(raw?.objectDirt ?? {}),
    },
    boredomTraces: Array.isArray(raw?.boredomTraces)
      ? raw.boredomTraces
      : [],
    temporaryAftereffects: Array.isArray(raw?.temporaryAftereffects)
      ? raw.temporaryAftereffects
      : [],
  };
}

function migrateWorld(
  raw: LegacyRun,
  fallback: WorldProgressState,
): WorldProgressState {
  const legacyCleanliness = clamp(
    raw.needs?.roomClean ?? fallback.locations.room.cleanliness,
  );
  const source = raw.world;
  const currentLocationId =
    raw.location ?? source?.currentLocationId ?? fallback.currentLocationId;

  return {
    currentLocationId,
    upgradeByTrack: {
      ...fallback.upgradeByTrack,
      ...(source?.upgradeByTrack ?? {}),
    },
    locations: {
      room: migrateLocationRuntime(
        source?.locations?.room,
        raw.schemaVersion && raw.schemaVersion >= 4
          ? fallback.locations.room
          : createDefaultLocationRuntime(legacyCleanliness),
      ),
      forest: migrateLocationRuntime(
        source?.locations?.forest,
        raw.location === "forest" && (!raw.schemaVersion || raw.schemaVersion < 4)
          ? createDefaultLocationRuntime(legacyCleanliness)
          : fallback.locations.forest,
      ),
      beach: migrateLocationRuntime(
        source?.locations?.beach,
        raw.location === "beach" && (!raw.schemaVersion || raw.schemaVersion < 4)
          ? createDefaultLocationRuntime(legacyCleanliness)
          : fallback.locations.beach,
      ),
      cemetery: migrateLocationRuntime(
        source?.locations?.cemetery,
        raw.location === "cemetery" && (!raw.schemaVersion || raw.schemaVersion < 4)
          ? createDefaultLocationRuntime(legacyCleanliness)
          : fallback.locations.cemetery,
      ),
    },
  };
}

function migrateRun(raw: LegacyRun, fallback: RunState): RunState {
  const legacyPhase =
    raw.schemaVersion === 1 && raw.phase === "free"
      ? "body-prompt"
      : raw.phase;
  const now = Date.now();

  return {
    ...fallback,
    ...raw,
    schemaVersion: 5,
    phase: legacyPhase ?? fallback.phase,
    avatar: migrateAvatar(raw.avatar, fallback.avatar),
    needs: {
      hunger: clamp(raw.needs?.hunger ?? (raw.fed ? 100 : fallback.needs.hunger)),
      hygiene: clamp(raw.needs?.hygiene ?? fallback.needs.hygiene),
      leisure: clamp(raw.needs?.leisure ?? fallback.needs.leisure),
      energy: clamp(raw.needs?.energy ?? fallback.needs.energy),
    },
    relationship: {
      ...fallback.relationship,
      ...(raw.relationship ?? {}),
      attachment: clamp(
        raw.relationship?.attachment ?? (raw.fed ? 8 : 0),
      ),
      emotional: clamp(raw.relationship?.emotional ?? 0),
      sin: clamp(raw.relationship?.sin ?? 0),
    },
    social: {
      ...fallback.social,
      ...(raw.social ?? {}),
      intrusion: clamp(raw.social?.intrusion ?? 0),
      neglect: clamp(raw.social?.neglect ?? 0),
    },
    world: migrateWorld(raw, fallback.world),
    currentAnchorId: raw.currentAnchorId ?? fallback.currentAnchorId,
    actionLog: {
      ...fallback.actionLog,
      ...(raw.actionLog ?? {}),
      recentContactTimestamps: Array.isArray(
        raw.actionLog?.recentContactTimestamps,
      )
        ? raw.actionLog.recentContactTimestamps.filter(Number.isFinite)
        : [],
      gameRewardTimestamps: Array.isArray(
        raw.actionLog?.gameRewardTimestamps,
      )
        ? raw.actionLog.gameRewardTimestamps.filter(Number.isFinite)
        : [],
    },
    completedTalks: Array.isArray(raw.completedTalks)
      ? raw.completedTalks
      : [],
    lastSignificantActions: Array.isArray(raw.lastSignificantActions)
      ? raw.lastSignificantActions.slice(0, 24)
      : [],
    soulPosition: {
      x: clamp01(raw.soulPosition?.x ?? fallback.soulPosition.x),
      y: clamp01(
        raw.schemaVersion && raw.schemaVersion >= 3
          ? (raw.soulPosition?.y ?? fallback.soulPosition.y)
          : raw.avatar?.confirmed
            ? 0.93
            : (raw.soulPosition?.y ?? 0.5),
      ),
    },
    createdAt: raw.createdAt ?? now,
    updatedAt: raw.updatedAt ?? now,
    lastNeedTickAt: raw.lastNeedTickAt ?? raw.updatedAt ?? now,
    lastVisitAt: raw.lastVisitAt ?? raw.updatedAt ?? now,
  };
}

function applyOfflineProgress(run: RunState, now: number) {
  const summary: string[] = [];
  const elapsedNeedTime = Math.max(0, now - run.lastNeedTickAt);
  const needTicks = Math.floor(elapsedNeedTime / TWELVE_HOURS);
  const absentFor = Math.max(0, now - run.lastVisitAt);
  const neglectTicks =
    absentFor > FORTY_EIGHT_HOURS
      ? Math.floor((absentFor - FORTY_EIGHT_HOURS) / TWELVE_HOURS)
      : 0;

  let next = { ...run };

  if (needTicks > 0 && run.phase === "free") {
    next = patchCurrentLocation(
      {
        ...next,
        needs: {
          hunger: clamp(run.needs.hunger - needTicks * 20),
          hygiene: clamp(run.needs.hygiene - needTicks * 12),
          leisure: clamp(run.needs.leisure - needTicks * 15),
          energy: clamp(run.needs.energy - needTicks * 10),
        },
        social: {
          ...run.social,
          neglect: clamp(run.social.neglect + needTicks * 2),
        },
        lastNeedTickAt: run.lastNeedTickAt + needTicks * TWELVE_HOURS,
      },
      (location) => ({
        ...location,
        cleanliness: clamp(location.cleanliness - needTicks * 10),
        objectDirt: Object.fromEntries(
          Object.entries(location.objectDirt).map(([id, value]) => [
            id,
            clamp(value + needTicks * 8),
          ]),
        ) as Record<FunctionalObjectId, number>,
      }),
    );
    summary.push("Пока тебя не было, здесь прошло немного времени.");
  }

  if (neglectTicks > 0 && run.phase === "free") {
    const passiveSin = Math.min(
      90,
      next.relationship.sin + neglectTicks * 2,
    );
    next = {
      ...next,
      relationship: {
        ...next.relationship,
        sin: passiveSin,
      },
      social: {
        ...next.social,
        mood: "lonely",
        neglect: clamp(next.social.neglect + neglectTicks * 6),
      },
    };
    summary.push("Долгое молчание её задело.");
  }

  if (
    next.request &&
    !next.request.fulfilled &&
    now > next.request.expiresAt
  ) {
    next = {
      ...next,
      relationship: {
        ...next.relationship,
        sin: Math.min(90, next.relationship.sin + 1),
      },
      request: null,
    };
    summary.push("Одна просьба осталась без ответа.");
  } else if (
    next.request &&
    next.request.fulfilled &&
    now > next.request.expiresAt
  ) {
    next = {
      ...next,
      request: null,
    };
  }

  return {
    run: {
      ...next,
      sessionCount: Math.max(1, next.sessionCount + 1),
      lastVisitAt: now,
      updatedAt: now,
    },
    summary,
  };
}

export function loadGameState(): GameState {
  const fallback = createDefaultGameState();
  const rawRun = gameStorage.read<LegacyRun>(RUN_STORAGE_KEY);
  const rawMeta = gameStorage.read<LegacyMeta>(META_STORAGE_KEY);
  const rawSettings =
    gameStorage.read<Partial<SettingsState>>(SETTINGS_STORAGE_KEY);

  if (!rawRun) return fallback;

  const migratedRun = migrateRun(rawRun, fallback.run);
  const { run, summary } = applyOfflineProgress(migratedRun, Date.now());
  const returning = run.phase !== "signal";

  return {
    run,
    meta: {
      ...fallback.meta,
      ...(rawMeta ?? {}),
      schemaVersion: 5,
      coins: Math.max(0, Math.floor(rawMeta?.coins ?? 0)),
      unlockedAchievements: Array.isArray(rawMeta?.unlockedAchievements)
        ? rawMeta.unlockedAchievements
        : [],
      unreadAchievements: Array.isArray(rawMeta?.unreadAchievements)
        ? rawMeta.unreadAchievements
        : [],
      unlockedLocations: Array.isArray(rawMeta?.unlockedLocations)
        ? rawMeta.unlockedLocations
        : [],
      unlockedFeatures: Array.isArray(rawMeta?.unlockedFeatures)
        ? rawMeta.unlockedFeatures
        : [],
      unreadStories: Array.isArray(rawMeta?.unreadStories)
        ? rawMeta.unreadStories
        : [],
    },
    settings: {
      ...fallback.settings,
      ...(rawSettings ?? {}),
      schemaVersion: 5,
    },
    returning,
    offlineSummary: summary,
  };
}

export function saveGameState(state: GameState): void {
  try {
    const now = Date.now();
    const run: RunState = {
      ...state.run,
      soulPosition: {
        x: clamp01(state.run.soulPosition.x),
        y: clamp01(state.run.soulPosition.y),
      },
      updatedAt: now,
      lastVisitAt: now,
    };

    gameStorage.write(RUN_STORAGE_KEY, run);
    gameStorage.write(META_STORAGE_KEY, state.meta);
    gameStorage.write(SETTINGS_STORAGE_KEY, state.settings);
  } catch {
    // The game remains playable when private browsing blocks persistence.
  }
}

export function clearGameState(): void {
  try {
    gameStorage.remove(RUN_STORAGE_KEY);
    gameStorage.remove(META_STORAGE_KEY);
    gameStorage.remove(SETTINGS_STORAGE_KEY);
  } catch {
    // Nothing else to clear.
  }
}

export function addressPlayer(
  run: Pick<RunState, "address" | "playerName">,
): string {
  if (run.address === "boss") return "Шеф";
  if (run.address === "friend") return "дружище";
  return run.playerName || "человек";
}

export function toneLabel(tone: RelationshipTone | null): string {
  if (tone === "care") return "забота";
  if (tone === "flirt") return "флирт";
  return "дружба";
}

export function pickNameReaction(name: string): string {
  const reactions = [
    "Вау. Это же буквально я.",
    "Звучит так, будто у меня уже есть история.",
    "Хм-м… Примерю. Пока не жмёт.",
    "Красиво. Даже подозрительно красиво.",
    "Ого. Теперь я официально существую.",
    "Ты это сейчас придумал или давно готовился?",
    "Мне нравится. Только не вздумай звать меня иначе.",
    "Серьёзно? Ладно… возможно, оно мне идёт.",
    "Имя принято. Возврату и обмену не подлежит.",
    "У него приятный звук. Почти как у живого.",
    "Ну всё. Теперь от меня так просто не отделаешься.",
    "Вау… ты реально хочешь называть меня так?",
  ];

  const hash = [...name].reduce(
    (sum, character) => sum + (character.codePointAt(0) ?? 0),
    0,
  );
  return reactions[hash % reactions.length];
}

export function deriveArchetype(avatar: AvatarState): Archetype {
  if (avatar.horns !== "none" && avatar.horns !== "ram") return "rebel";
  if (avatar.wings === "demon" || avatar.tail === "demon") return "rebel";
  if (avatar.halo !== "none" || avatar.horns === "ram") return "gentle";
  if (
    avatar.earType === "elf" ||
    avatar.earType === "webbed" ||
    avatar.hairBack === "long"
  ) {
    return "dreamer";
  }
  return "steady";
}

export const LOCATION_NAMES: Record<LocationId, string> = {
  room: "Комната",
  forest: "Лесная поляна",
  beach: "Берег",
  cemetery: "Старое кладбище",
};

export const LOCATION_PRICES: Record<LocationId, number> = {
  room: 44,
  forest: 48,
  beach: 56,
  cemetery: 52,
};

const LOCATION_FIT: Record<
  Archetype,
  Record<LocationId, "ideal" | "neutral" | "bad">
> = {
  steady: {
    room: "ideal",
    forest: "neutral",
    beach: "neutral",
    cemetery: "bad",
  },
  rebel: {
    cemetery: "ideal",
    room: "neutral",
    beach: "neutral",
    forest: "bad",
  },
  gentle: {
    forest: "ideal",
    room: "neutral",
    beach: "neutral",
    cemetery: "bad",
  },
  dreamer: {
    beach: "ideal",
    forest: "neutral",
    room: "neutral",
    cemetery: "bad",
  },
};

export function locationFit(
  archetype: Archetype | null,
  location: LocationId,
) {
  return LOCATION_FIT[archetype ?? "steady"][location];
}

export function emotionalMultiplier(
  archetype: Archetype | null,
  location: LocationId | null,
) {
  if (!location) return 1;
  const fit = locationFit(archetype, location);
  if (fit === "ideal") return 1.5;
  if (fit === "bad") return 0.65;
  return 1;
}

export function needWord(value: number) {
  if (value >= 80) return "отлично";
  if (value >= 55) return "нормально";
  if (value >= 30) return "требует внимания";
  return "плохо";
}

export function canReward(
  previousAt: number | null,
  interval = TWELVE_HOURS,
  now = Date.now(),
) {
  return previousAt === null || now - previousAt >= interval;
}

export function canRewardGame(
  timestamps: number[],
  now = Date.now(),
) {
  const recent = timestamps
    .filter((stamp) => now - stamp < TWELVE_HOURS)
    .sort((a, b) => a - b);
  const last = recent.at(-1) ?? null;

  return {
    allowed: recent.length < 3 && (last === null || now - last >= FOUR_HOURS),
    recent,
  };
}

export function addAchievement(meta: MetaState, achievement: string) {
  if (meta.unlockedAchievements.includes(achievement)) return meta;
  return {
    ...meta,
    unlockedAchievements: [
      ...meta.unlockedAchievements,
      achievement,
    ],
    unreadAchievements: [
      ...new Set([...meta.unreadAchievements, achievement]),
    ],
  };
}
