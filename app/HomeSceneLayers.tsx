"use client";

import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import {
  INTERACTIVE_OBJECT_DEFINITIONS,
  LOCATION_DEFINITIONS,
  SCENE_LAYER_ORDER,
  type FunctionalObjectId,
  type SceneLayerId,
  type UpgradeTier,
} from "./game-definitions";
import type { Daypart } from "./SoulCanvas";
import type { LocationId } from "./game-state";
import {
  contactKindForDuration,
  type ContactKind,
  type HomeRuntimeMode,
} from "./home-runtime";
import type { CharacterVisualState } from "./character-state";
import { CEMETERY_SCENE_CONFIG } from "./scene-geometry";

interface HomeSceneLayersProps {
  location: LocationId | null;
  daypart: Daypart;
  cleanliness: number;
  objectDirt: Record<FunctionalObjectId, number>;
  upgrades: Record<string, UpgradeTier>;
  selectedObjectId: FunctionalObjectId | null;
  runtimeMode: HomeRuntimeMode;
  characterState: CharacterVisualState;
  objectsEnabled: boolean;
  talkEnabled: boolean;
  characterTouchEnabled: boolean;
  onSelectObject: (objectId: FunctionalObjectId) => void;
  onTalk: () => void;
  onCharacterContact: (kind: ContactKind) => void;
  children: ReactNode;
  characterProps?: ReactNode;
}

const AMBIENT_PARTICLES = Array.from({ length: 7 }, (_, index) => index);
const DIRT_MARKS = Array.from({ length: 6 }, (_, index) => index);

function layerStyle(zIndex: number) {
  return { "--scene-z": zIndex } as CSSProperties;
}

function placementStyle(options: {
  x: number;
  y: number;
  width: number;
  height: number;
  dirt: number;
}) {
  return {
    "--object-x": `${options.x * 100}%`,
    "--object-y": `${options.y * 100}%`,
    "--object-width": `${options.width * 100}%`,
    "--object-height": `${options.height * 100}%`,
    "--object-dirt": options.dirt,
  } as CSSProperties;
}

function ObjectMarkers({
  location,
  selectedObjectId,
  objectDirt,
  upgrades,
  disabled,
  onSelect,
}: {
  location: LocationId;
  selectedObjectId: FunctionalObjectId | null;
  objectDirt: Record<FunctionalObjectId, number>;
  upgrades: Record<string, UpgradeTier>;
  disabled: boolean;
  onSelect: (objectId: FunctionalObjectId) => void;
}) {
  const definition = LOCATION_DEFINITIONS[location];
  return (["landscape", "portrait"] as const).flatMap((layoutId) =>
    definition.layouts[layoutId].objectPlacements.map((placement) => {
      const object = Object.values(INTERACTIVE_OBJECT_DEFINITIONS).find(
        (candidate) => candidate.id === placement.definitionId,
      );
      if (!object) return null;
      const active = selectedObjectId === object.functionalId;
      const tier = upgrades[object.upgradeTrackId] ?? "base";
      return (
        <button
          key={`${layoutId}.${placement.instanceId}`}
          type="button"
          className={`scene-object scene-object-${layoutId} scene-object-${object.functionalId} ${active ? "is-selected" : ""}`}
          style={placementStyle({
            x: placement.hitbox.x,
            y: placement.hitbox.y,
            width: placement.hitbox.width,
            height: placement.hitbox.height,
            dirt: objectDirt[object.functionalId],
          })}
          data-functional-id={object.functionalId}
          data-upgrade-tier={tier}
          disabled={disabled}
          aria-label={`${object.displayName}, уровень: ${tier}`}
          aria-pressed={active}
          onClick={() => onSelect(object.functionalId)}
        >
          {/* These are separate replaceable technical assets, not emoji. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={placement.assetSrc} alt="" draggable={false} />
          <span>{object.displayName}</span>
          <i aria-hidden="true" />
        </button>
      );
    }),
  );
}

function CharacterTouchTarget({
  enabled,
  onContact,
}: {
  enabled: boolean;
  onContact: (kind: ContactKind) => void;
}) {
  const pointerRef = useRef<{
    id: number;
    startedAt: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);

  const finish = (event: PointerEvent<HTMLButtonElement>) => {
    const pointer = pointerRef.current;
    pointerRef.current = null;
    if (!pointer || pointer.id !== event.pointerId || pointer.moved) return;
    onContact(contactKindForDuration(performance.now() - pointer.startedAt));
  };

  return (
    <button
      type="button"
      className="character-touch-target"
      disabled={!enabled}
      aria-label="Коснуться Души"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pointerRef.current = {
          id: event.pointerId,
          startedAt: performance.now(),
          x: event.clientX,
          y: event.clientY,
          moved: false,
        };
      }}
      onPointerMove={(event) => {
        const pointer = pointerRef.current;
        if (!pointer || pointer.id !== event.pointerId) return;
        pointer.moved =
          pointer.moved ||
          Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 12;
      }}
      onPointerUp={finish}
      onPointerCancel={() => {
        pointerRef.current = null;
      }}
    />
  );
}

function LayerContent({
  layer,
  location,
  daypart,
  cleanliness,
  objectDirt,
  upgrades,
  selectedObjectId,
  objectsEnabled,
  talkEnabled,
  onSelectObject,
  onTalk,
  characterTouchEnabled,
  onCharacterContact,
  children,
  characterProps,
  characterState,
}: Omit<HomeSceneLayersProps, "runtimeMode"> & { layer: SceneLayerId }) {
  if (!location) return layer === "character" ? children : null;
  const definition = LOCATION_DEFINITIONS[location];

  if (layer === "background_far") {
    return (
      <picture className="scene-base-art">
        <source
          media="(max-aspect-ratio: 1/1)"
          srcSet={definition.layouts.portrait.backgroundSrc}
        />
        <img
          src={definition.layouts.landscape.backgroundSrc}
          alt=""
          draggable={false}
        />
      </picture>
    );
  }
  if (layer === "ambient_fx_back" || layer === "ambient_fx_front") {
    return (
      <div className={`scene-particles ${layer}`} aria-hidden="true">
        {AMBIENT_PARTICLES.map((index) => (
          <i key={index} style={{ "--particle-index": index } as CSSProperties} />
        ))}
      </div>
    );
  }
  if (layer === "interaction_surface") {
    return (
      <ObjectMarkers
        location={location}
        selectedObjectId={selectedObjectId}
        objectDirt={objectDirt}
        upgrades={upgrades}
        disabled={!objectsEnabled}
        onSelect={onSelectObject}
      />
    );
  }
  if (layer === "dirt_or_state_back") {
    const visible = Math.round(((100 - cleanliness) / 100) * DIRT_MARKS.length);
    return (
      <div
        className="scene-dirt-field"
        data-dirt-stage={cleanliness >= 70 ? 0 : cleanliness >= 40 ? 1 : 2}
        aria-hidden="true"
      >
        {DIRT_MARKS.slice(0, visible).map((index) => (
          <i key={index} style={{ "--dirt-index": index } as CSSProperties} />
        ))}
      </div>
    );
  }
  if (layer === "character") return children;
  if (layer === "character_props") return characterProps ?? null;
  if (layer === "foreground_props" && location === "cemetery") {
    return CEMETERY_SCENE_CONFIG.foregroundMasks.map((mask) => (
      <picture
        key={mask.id}
        className="scene-foreground-mask"
        style={{ clipPath: mask.clipPath }}
      >
        <source
          media="(max-aspect-ratio: 1/1)"
          srcSet={definition.layouts.portrait.backgroundSrc}
        />
        <img
          src={definition.layouts.landscape.backgroundSrc}
          alt=""
          draggable={false}
        />
      </picture>
    ));
  }
  if (layer === "dirt_or_state_front") {
    return (
      <div
        className="character-state-overlay"
        data-hunger-stage={characterState.hungerStage}
        data-dirt-stage={characterState.dirtStage}
        data-boredom-stage={characterState.boredomStage}
        data-energy-stage={characterState.energyStage}
        aria-hidden="true"
      >
        <span className="character-dirt-stains">
          <i />
          <i />
          <i />
        </span>
        <span className="character-fly character-fly-one" />
        <span className="character-fly character-fly-two" />
        <span className="character-need-cue character-hunger-cue" />
        <span className="character-need-cue character-boredom-cue" />
      </div>
    );
  }
  if (layer === "interaction_fx") {
    return (
      <>
        <div className="scene-selection-glow" aria-hidden="true" />
        <CharacterTouchTarget
          enabled={characterTouchEnabled}
          onContact={onCharacterContact}
        />
        <button
          type="button"
          className="scene-talk-callout"
          disabled={!talkEnabled}
          onClick={onTalk}
          aria-label="Поговорить с Душой"
        >
          <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
            <path d="M3 5h26v18H13l-6 5v-5H3z" />
            <path d="M8 12h4v4H8zm6 0h4v4h-4zm6 0h4v4h-4z" className="scene-talk-dots" />
          </svg>
          <span>Разговор</span>
        </button>
      </>
    );
  }
  if (layer === "lighting_overlay") {
    return <div className={`scene-light scene-light-${daypart}`} aria-hidden="true" />;
  }
  if (layer === "weather_overlay" && definition.weatherEffect) {
    return (
      <div
        className={`scene-weather scene-weather-${definition.weatherEffect}`}
        aria-hidden="true"
      />
    );
  }
  return null;
}

export default function HomeSceneLayers(props: HomeSceneLayersProps) {
  return (
    <div
      className="home-scene-stack"
      data-location={props.location ?? "signal"}
      data-home-runtime={props.runtimeMode}
      data-selected-object={props.selectedObjectId ?? "none"}
    >
      {SCENE_LAYER_ORDER.map((layer, index) => (
        <div
          key={layer}
          className={`scene-layer scene-layer-${layer}`}
          data-scene-layer={layer}
          style={layerStyle(index * 10)}
        >
          <LayerContent layer={layer} {...props} />
        </div>
      ))}
    </div>
  );
}
