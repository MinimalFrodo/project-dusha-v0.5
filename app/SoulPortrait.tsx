"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import type { AvatarState } from "./game-state";
import {
  CHARACTER_ASSET_MANIFEST,
  type ProductionExpression,
  type ExpressionState,
} from "./soul-visual-system";
import {
  visualStateSummary,
  type CharacterVisualState,
} from "./character-state";

interface SoulPortraitProps {
  avatar: AvatarState;
  expression: ExpressionState;
  variant: "compact" | "conversation";
  name: string;
  visualState?: CharacterVisualState;
}

function productionExpression(expression: ExpressionState): ProductionExpression {
  if (
    expression.expressionId === "joy" ||
    expression.expressionId === "tender" ||
    expression.expressionId === "relieved" ||
    expression.expressionId === "playful"
  ) {
    return "warm";
  }
  if (
    expression.expressionId === "worried" ||
    expression.expressionId === "sad" ||
    expression.expressionId === "afraid" ||
    expression.expressionId === "annoyed" ||
    expression.expressionId === "angry"
  ) {
    return "concerned";
  }
  return "neutral";
}

export default function SoulPortrait({
  avatar,
  expression,
  variant,
  name,
  visualState,
}: SoulPortraitProps) {
  const resolvedVisualState: CharacterVisualState =
    visualState ?? {
      identity: {
        genomeId: avatar.genomeId,
        outfit: avatar.outfit,
        faceShape: avatar.faceShape,
        eyeShape: avatar.eyeShape,
      },
      hungerStage: "well",
      dirtStage: "well",
      boredomStage: "well",
      energyStage: "well",
      mood: "calm",
      relationshipBand: "neutral",
      runtimeMode: "idle",
      dominantPose: "idle",
      reaction: null,
      activity: null,
      temporaryFx: [],
    };
  const manifest =
    CHARACTER_ASSET_MANIFEST[avatar.genomeId] ??
    CHARACTER_ASSET_MANIFEST.thorn;
  const asset =
    manifest?.talk.expressionByWardrobe[avatar.outfit][
      productionExpression(expression)
    ] ?? "/art/characters/thorn/talk.webp";
  const [failedAsset, setFailedAsset] = useState<string | null>(null);
  const failed = failedAsset === asset;
  const portraitStyle = {
    "--portrait-scale": 1,
    "--portrait-compact-scale": 1,
    "--portrait-conversation-scale": 1,
    "--portrait-low-landscape-scale": 1,
    "--portrait-x": "50%",
    "--portrait-y": "0%",
    "--portrait-cheek-y": "28%",
  } as CSSProperties;

  return (
    <figure
      className={`soul-portrait soul-portrait-${variant} expression-${expression.expressionId}`}
      style={portraitStyle}
      data-outfit={avatar.outfit}
      data-eye-shape={avatar.eyeShape}
      data-face-shape={avatar.faceShape}
      data-eyelid-left={expression.eyelidStateLeft}
      data-eyelid-right={expression.eyelidStateRight}
      data-gaze={expression.gazeDirection}
      data-mouth={expression.mouthState}
      data-hunger-stage={resolvedVisualState.hungerStage}
      data-dirt-stage={resolvedVisualState.dirtStage}
      data-boredom-stage={resolvedVisualState.boredomStage}
      data-energy-stage={resolvedVisualState.energyStage}
      data-mood={resolvedVisualState.mood}
      data-relationship-band={resolvedVisualState.relationshipBand}
      aria-label={`Разговорный портрет: ${name || "Душа"}; ${visualStateSummary(resolvedVisualState)}`}
    >
      {!failed ? (
        <span className="authored-portrait-frame" aria-hidden="true">
          {/* Dialogue art is independently authored; it is never a zoomed crop
              of the full-body canvas. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="authored-portrait-image"
            src={asset}
            alt=""
            draggable={false}
            onError={() => setFailedAsset(asset)}
          />
        </span>
      ) : (
        <div className="soul-portrait-fallback" aria-hidden="true">
          <span>{name?.slice(0, 1) || "Д"}</span>
        </div>
      )}
      <span
        className={`portrait-blush blush-${expression.blushLevel}`}
        aria-hidden="true"
      />
      <span
        className={`portrait-tears tears-${expression.tearsLevel}`}
        aria-hidden="true"
      />
      <span
        className={`portrait-sweat sweat-${expression.sweatLevel}`}
        aria-hidden="true"
      />
      {expression.extraFX.map((effect) => (
        <i key={effect} className={`portrait-fx fx-${effect}`} aria-hidden="true" />
      ))}
      <span className="portrait-state-layer portrait-state-dirt" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="portrait-state-layer portrait-state-fatigue" aria-hidden="true" />
      <span className="portrait-state-layer portrait-state-boredom" aria-hidden="true" />
    </figure>
  );
}
