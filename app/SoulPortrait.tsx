"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import type { AvatarState } from "./game-state";
import {
  talkPortraitDefinition,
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
  const portrait = talkPortraitDefinition(
    avatar.genomeId,
    expression.expressionId,
    avatar.outfit,
  );
  const asset = portrait.src;
  const [failedAsset, setFailedAsset] = useState<string | null>(null);
  const failed = failedAsset === asset;
  const portraitStyle = {
    "--portrait-scale":
      variant === "compact"
        ? portrait.framing.compactScale
        : portrait.framing.conversationScale,
    "--portrait-compact-scale": portrait.framing.compactScale,
    "--portrait-conversation-scale": portrait.framing.conversationScale,
    "--portrait-low-landscape-scale":
      portrait.framing.lowLandscapeScale,
    "--portrait-x": `${portrait.framing.x}%`,
    "--portrait-y": `${portrait.framing.y}%`,
    "--portrait-cheek-y": `${portrait.framing.cheekY}%`,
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
        // Talk is a separate authored asset, never a crop of the Home sprite.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={asset}
          src={asset}
          alt=""
          draggable={false}
          onError={() => setFailedAsset(asset)}
        />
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
