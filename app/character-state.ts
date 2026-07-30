import type { ActivityId } from "./game-definitions";
import type {
  AvatarState,
  RunState,
  SoulMood,
} from "./game-state";
import type { HomeRuntimeMode } from "./home-runtime";

export type NeedStage = "well" | "light" | "medium" | "critical";
export type DominantPose =
  | "idle"
  | "hunger"
  | "dirty"
  | "bored"
  | "tired"
  | "activity"
  | "reaction";
export type RelationshipBand = "guarded" | "neutral" | "close" | "trusted";

export interface CharacterVisualState {
  identity: Pick<AvatarState, "genomeId" | "outfit" | "faceShape" | "eyeShape">;
  hungerStage: NeedStage;
  dirtStage: NeedStage;
  boredomStage: NeedStage;
  energyStage: NeedStage;
  mood: SoulMood;
  relationshipBand: RelationshipBand;
  runtimeMode: HomeRuntimeMode;
  dominantPose: DominantPose;
  reaction: string | null;
  activity: ActivityId | null;
  temporaryFx: string[];
}

export const NEED_STAGE_THRESHOLDS = {
  well: 70,
  light: 45,
  medium: 20,
} as const;

export function needStage(value: number): NeedStage {
  if (value >= NEED_STAGE_THRESHOLDS.well) return "well";
  if (value >= NEED_STAGE_THRESHOLDS.light) return "light";
  if (value >= NEED_STAGE_THRESHOLDS.medium) return "medium";
  return "critical";
}

export function relationshipBand(run: Pick<RunState, "relationship" | "social">) {
  if (run.social.intrusion >= 65 || run.relationship.sin >= 70) {
    return "guarded";
  }
  if (run.relationship.attachment >= 65) return "trusted";
  if (run.relationship.attachment >= 30) return "close";
  return "neutral";
}

function criticalPose(stages: {
  hunger: NeedStage;
  dirt: NeedStage;
  boredom: NeedStage;
  energy: NeedStage;
}): DominantPose | null {
  if (stages.hunger === "critical") return "hunger";
  if (stages.energy === "critical") return "tired";
  if (stages.dirt === "critical") return "dirty";
  if (stages.boredom === "critical") return "bored";
  return null;
}

export function deriveCharacterVisualState(options: {
  run: RunState;
  runtimeMode: HomeRuntimeMode;
  reaction?: string | null;
  activity?: ActivityId | null;
}): CharacterVisualState {
  const { run, runtimeMode } = options;
  const stages = {
    hunger: needStage(run.needs.hunger),
    dirt: needStage(run.needs.hygiene),
    boredom: needStage(run.needs.leisure),
    energy: needStage(run.needs.energy),
  };
  const physicalCritical = criticalPose(stages);
  const dominantPose: DominantPose =
    physicalCritical ??
    (runtimeMode === "activity"
      ? "activity"
      : options.reaction
        ? "reaction"
        : stages.hunger !== "well"
          ? "hunger"
          : stages.energy !== "well"
            ? "tired"
            : stages.dirt !== "well"
              ? "dirty"
              : stages.boredom !== "well"
                ? "bored"
                : "idle");

  const temporaryFx: string[] = [];
  if (stages.dirt === "medium" || stages.dirt === "critical") {
    temporaryFx.push("dirt_skin", "dirt_clothing", "hair_mess");
  }
  if (stages.dirt === "critical") temporaryFx.push("flies", "odor");
  if (options.reaction?.startsWith("touch.")) temporaryFx.push("contact");

  return {
    identity: {
      genomeId: run.avatar.genomeId,
      outfit: run.avatar.outfit,
      faceShape: run.avatar.faceShape,
      eyeShape: run.avatar.eyeShape,
    },
    hungerStage: stages.hunger,
    dirtStage: stages.dirt,
    boredomStage: stages.boredom,
    energyStage: stages.energy,
    mood: run.social.mood,
    relationshipBand: relationshipBand(run),
    runtimeMode,
    dominantPose,
    reaction: options.reaction ?? null,
    activity: options.activity ?? null,
    temporaryFx,
  };
}

export function isCriticalPhysicalState(state: CharacterVisualState) {
  return (
    state.hungerStage === "critical" ||
    state.dirtStage === "critical" ||
    state.energyStage === "critical"
  );
}

export function visualStateSummary(state: CharacterVisualState) {
  const parts: string[] = [];
  if (state.hungerStage !== "well") parts.push("голод");
  if (state.dirtStage !== "well") parts.push("загрязнение");
  if (state.boredomStage !== "well") parts.push("скука");
  if (state.energyStage !== "well") parts.push("усталость");
  if (state.relationshipBand === "guarded") parts.push("раздражение");
  return parts.length ? parts.join(", ") : "спокойное состояние";
}
