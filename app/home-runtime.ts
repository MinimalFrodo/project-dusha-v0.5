import type { ActivityId, FunctionalObjectId } from "./game-definitions";

export type ContactKind = "tap" | "hold" | "hug";
export type HomeRuntimeMode =
  | "idle"
  | "object-menu"
  | "reacting"
  | "travelling"
  | "aligning"
  | "activity"
  | "result";

export interface HomeRuntimeState {
  mode: HomeRuntimeMode;
  currentAnchorId: string;
  selectedObjectId: FunctionalObjectId | null;
  pendingActivityId: ActivityId | null;
  reactionId: string | null;
  resultId: string | null;
}

export type HomeRuntimeEvent =
  | { type: "RESET"; anchorId?: string }
  | { type: "SELECT_OBJECT"; objectId: FunctionalObjectId }
  | { type: "CLOSE_OBJECT" }
  | { type: "CHOOSE_ACTION"; activityId: ActivityId }
  | { type: "REACTION_FINISHED" }
  | { type: "ROUTE_FINISHED"; anchorId: string }
  | { type: "ALIGNED" }
  | { type: "ACTIVITY_FINISHED"; resultId: string }
  | { type: "RESULT_CLOSED" }
  | { type: "CONTACT"; contact: ContactKind; reactionId: string }
  | { type: "MOVE_IDLE"; anchorId: string };

export const DEFAULT_HOME_RUNTIME: HomeRuntimeState = {
  mode: "idle",
  currentAnchorId: "idle.center",
  selectedObjectId: null,
  pendingActivityId: null,
  reactionId: null,
  resultId: null,
};

export function reduceHomeRuntime(
  state: HomeRuntimeState,
  event: HomeRuntimeEvent,
): HomeRuntimeState {
  switch (event.type) {
    case "RESET":
      return {
        ...DEFAULT_HOME_RUNTIME,
        currentAnchorId: event.anchorId ?? DEFAULT_HOME_RUNTIME.currentAnchorId,
      };
    case "SELECT_OBJECT":
      if (state.mode !== "idle" && state.mode !== "object-menu") return state;
      return {
        ...state,
        mode: "object-menu",
        selectedObjectId: event.objectId,
        pendingActivityId: null,
        reactionId: null,
      };
    case "CLOSE_OBJECT":
      if (state.mode !== "object-menu") return state;
      return {
        ...state,
        mode: "idle",
        selectedObjectId: null,
        pendingActivityId: null,
      };
    case "CHOOSE_ACTION":
      if (state.mode !== "object-menu" || !state.selectedObjectId) return state;
      return {
        ...state,
        mode: "reacting",
        pendingActivityId: event.activityId,
        reactionId: `accept.${event.activityId}`,
      };
    case "REACTION_FINISHED":
      if (state.mode !== "reacting") return state;
      return state.pendingActivityId
        ? { ...state, mode: "travelling", reactionId: null }
        : { ...state, mode: "idle", reactionId: null };
    case "ROUTE_FINISHED":
      if (state.mode !== "travelling") return state;
      if (!state.pendingActivityId) {
        return {
          ...state,
          mode: "idle",
          currentAnchorId: event.anchorId,
        };
      }
      return {
        ...state,
        mode: "aligning",
        currentAnchorId: event.anchorId,
      };
    case "ALIGNED":
      if (state.mode !== "aligning") return state;
      return { ...state, mode: "activity" };
    case "ACTIVITY_FINISHED":
      if (state.mode !== "activity") return state;
      return { ...state, mode: "result", resultId: event.resultId };
    case "RESULT_CLOSED":
      if (state.mode !== "result") return state;
      return {
        ...state,
        mode: "idle",
        selectedObjectId: null,
        pendingActivityId: null,
        reactionId: null,
        resultId: null,
      };
    case "CONTACT":
      if (state.mode !== "idle") return state;
      return {
        ...state,
        mode: "reacting",
        reactionId: event.reactionId,
        pendingActivityId: null,
      };
    case "MOVE_IDLE":
      if (state.mode !== "idle") return state;
      return {
        ...state,
        mode: "travelling",
        currentAnchorId: event.anchorId,
      };
    default:
      return state;
  }
}

export function canAutonomouslyMove(options: {
  runtime: HomeRuntimeState;
  criticalPhysical: boolean;
  hasBlockingUi: boolean;
  dragging: boolean;
  storyActive: boolean;
}) {
  return (
    options.runtime.mode === "idle" &&
    !options.criticalPhysical &&
    !options.hasBlockingUi &&
    !options.dragging &&
    !options.storyActive
  );
}

export function contactKindForDuration(durationMs: number): ContactKind {
  if (durationMs >= 1200) return "hug";
  if (durationMs >= 450) return "hold";
  return "tap";
}
