"use client";

import type Phaser from "phaser";
import { useEffect, useMemo, useRef } from "react";
import type {
  AvatarState,
  LocationId,
  NormalizedPoint,
} from "./game-state";
import type { CharacterVisualState } from "./character-state";
import type { ContactKind } from "./home-runtime";
import {
  MODULAR_CHARACTER_RIG,
  modularCharacterLayers,
} from "./soul-visual-system";
import {
  FULL_BODY_CHARACTER_CONTRACT,
  integerPixelScale,
  snapToPixel,
} from "./character-rendering-contract";
import { cemeteryFloorRatio } from "./scene-geometry";

export type Daypart = "morning" | "day" | "evening" | "night";
export type CanvasPresentation =
  | "signal"
  | "story"
  | "explore"
  | "panel"
  | "creator";

export interface SoulScreenAnchors {
  head: NormalizedPoint;
  mouth: NormalizedPoint;
  feet: NormalizedPoint;
}

export interface SoulMovementCommand {
  token: number;
  target: NormalizedPoint;
  durationMs: number;
}

interface SoulCanvasProps {
  position: NormalizedPoint;
  awakened: boolean;
  excited: boolean;
  avatar: AvatarState;
  useIllustratedModel: boolean;
  location: LocationId | null;
  daypart: Daypart;
  bondStage: number;
  hygiene: number;
  visualState: CharacterVisualState;
  presentation: CanvasPresentation;
  interactive: boolean;
  allowDrag: boolean;
  renderWorld: boolean;
  showSoul: boolean;
  onTap: () => void;
  onContact: (kind: ContactKind) => void;
  onDragComplete: (position: NormalizedPoint) => void;
  onPositionChange: (position: NormalizedPoint) => void;
  onAnchorsChange: (anchors: SoulScreenAnchors) => void;
  movement: SoulMovementCommand | null;
  onMovementComplete: (command: SoulMovementCommand) => void;
}

interface CallbackBag {
  onTap: SoulCanvasProps["onTap"];
  onContact: SoulCanvasProps["onContact"];
  onDragComplete: SoulCanvasProps["onDragComplete"];
  onPositionChange: SoulCanvasProps["onPositionChange"];
  onAnchorsChange: SoulCanvasProps["onAnchorsChange"];
  onMovementComplete: SoulCanvasProps["onMovementComplete"];
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const skinColors: Record<AvatarState["skin"], number> = {
  fair: 0xf3cbb9,
  warm: 0xd99d76,
  brown: 0x9a6048,
  crimson: 0xc46368,
};

const hairColors: Record<AvatarState["hairColor"], number> = {
  silver: 0xe8e4f1,
  black: 0x242337,
  auburn: 0x8f4a3d,
  rose: 0xc96f9d,
};

const skyColors: Record<Daypart, [number, number]> = {
  morning: [0xf0a987, 0x6466a2],
  day: [0x64b7d7, 0x386f9d],
  evening: [0xf07e6e, 0x503c7d],
  night: [0x17172f, 0x242b54],
};

const characterLight: Record<Daypart, number> = {
  morning: 0xffe4c0,
  day: 0xffffff,
  evening: 0xd9a0ae,
  night: 0x7f8dad,
};

function multiplyTint(left: number, right: number) {
  const channel = (shift: number) =>
    Math.round((((left >> shift) & 0xff) * ((right >> shift) & 0xff)) / 255);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

export default function SoulCanvas({
  position,
  awakened,
  excited,
  avatar,
  useIllustratedModel,
  location,
  daypart,
  bondStage,
  hygiene,
  visualState,
  presentation,
  interactive,
  allowDrag,
  renderWorld,
  showSoul,
  onTap,
  onContact,
  onDragComplete,
  onPositionChange,
  onAnchorsChange,
  movement,
  onMovementComplete,
}: SoulCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const illustratedLayers = useMemo(
    () =>
      useIllustratedModel
        ? modularCharacterLayers(avatar, avatar.outfit, "idle")
        : [],
    [avatar, useIllustratedModel],
  );
  const illustratedDefinition = useMemo(
    () =>
      useIllustratedModel
        ? {
            rig: {
              origin: MODULAR_CHARACTER_RIG.origin,
              anchors: MODULAR_CHARACTER_RIG.anchors,
            },
          }
        : null,
    [useIllustratedModel],
  );
  const illustratedTextureKeys = useMemo(
    () =>
      illustratedLayers.map(
        (layer, index) => `modular-${index}-${layer.id}`,
      ),
    [illustratedLayers],
  );
  const callbacksRef = useRef<CallbackBag>({
    onTap,
    onContact,
    onDragComplete,
    onPositionChange,
    onAnchorsChange,
    onMovementComplete,
  });
  const positionRef = useRef(position);
  const moodRef = useRef({ awakened, excited });
  const hygieneRef = useRef(hygiene);
  const presentationRef = useRef(presentation);
  const interactiveRef = useRef(interactive);
  const allowDragRef = useRef(allowDrag);
  const showSoulRef = useRef(showSoul);
  const movementRef = useRef(movement);

  callbacksRef.current = {
    onTap,
    onContact,
    onDragComplete,
    onPositionChange,
    onAnchorsChange,
    onMovementComplete,
  };
  positionRef.current = position;
  moodRef.current = { awakened, excited };
  hygieneRef.current = hygiene;
  presentationRef.current = presentation;
  interactiveRef.current = interactive;
  allowDragRef.current = allowDrag;
  showSoulRef.current = showSoul;
  movementRef.current = movement;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const mountHost: HTMLDivElement = host;
    let cancelled = false;

    const mount = async () => {
      const PhaserRuntime = (await import("phaser")).default;
      if (cancelled) return;
      mountHost.replaceChildren();

      class SoulScene extends PhaserRuntime.Scene {
        private soul!: Phaser.GameObjects.Container;
        private aura!: Phaser.GameObjects.Shape;
        private pulseCore!: Phaser.GameObjects.Shape;
        private motes: Phaser.GameObjects.Rectangle[] = [];
        private worldLayer?: Phaser.GameObjects.Container;
        private illustratedSoul?: Phaser.GameObjects.Image;
        private illustratedLayers: Phaser.GameObjects.Image[] = [];
        private illustratedShadow?: Phaser.GameObjects.Ellipse;
        private soulHitArea?: Phaser.GameObjects.Zone;
        private dragging = false;
        private moved = false;
        private pressStartedAt = 0;
        private activePointerId: number | null = null;
        private dragStart = new PhaserRuntime.Math.Vector2();
        private dragOffsetX = 0;
        private baseSoulY = 0;
        private artGroundY: number | null = null;

        constructor() {
          super("soul-world");
        }

        preload() {
          if (location && renderWorld) {
            this.load.image(
              `${location}-desktop`,
              `/art/${location}-desktop.webp`,
            );
            this.load.image(
              `${location}-mobile`,
              `/art/${location}-mobile.webp`,
            );
          }

          if (illustratedDefinition) {
            illustratedLayers.forEach((layer, index) => {
              this.load.image(illustratedTextureKeys[index], layer.src);
            });
          }
        }

        create() {
          if (renderWorld) {
            this.cameras.main.setBackgroundColor("rgba(0,0,0,0)");
          }
          this.drawWorld();
          this.createSoul();
          this.soul.setVisible(showSoulRef.current);
          this.illustratedShadow?.setVisible(showSoulRef.current);
          this.scale.on("resize", this.handleResize, this);
          this.layoutSoul();
          this.drawDebugGeometry();
          // A pose/state change can remount the layered Phaser scene while an
          // authored route is already active. Reattach the pending command to
          // the new root so the approach still reaches its completion event.
          const pendingMovement = movementRef.current;
          if (pendingMovement) {
            this.moveToPosition(pendingMovement);
          }
        }

        refreshPresentation() {
          this.soul?.setVisible(showSoulRef.current);
          this.illustratedShadow?.setVisible(showSoulRef.current);
          this.resizeIllustratedPerson();
          this.layoutSoul();
        }

        private drawDebugGeometry() {
          if (
            !this.soul ||
            !new URLSearchParams(window.location.search).has("debugGeometry")
          ) {
            return;
          }

          const contract = FULL_BODY_CHARACTER_CONTRACT;
          const grid = this.add.graphics();
          grid.lineStyle(1, 0x77efff, 0.35);
          for (let x = 0; x <= contract.width; x += 32) {
            grid.lineBetween(
              x - contract.root.x,
              -contract.root.y,
              x - contract.root.x,
              contract.height - contract.root.y,
            );
          }
          for (let y = 0; y <= contract.height; y += 32) {
            grid.lineBetween(
              -contract.root.x,
              y - contract.root.y,
              contract.width - contract.root.x,
              y - contract.root.y,
            );
          }
          grid.lineStyle(2, 0xffd46f, 0.9);
          grid.strokeRect(
            -contract.root.x,
            -contract.root.y,
            contract.width,
            contract.height,
          );
          for (const anchor of Object.values(contract.anchors)) {
            grid.fillStyle(0xff6f91, 0.95);
            grid.fillCircle(
              anchor.x - contract.root.x,
              anchor.y - contract.root.y,
              3,
            );
          }
          this.soul.add(grid);

          const floor = this.add.graphics().setDepth(1000);
          floor.lineStyle(2, 0xffd46f, 0.88);
          floor.lineBetween(
            0,
            this.artGroundY ?? this.soul.y,
            Math.max(this.scale.width, 1),
            this.artGroundY ?? this.soul.y,
          );
        }

        moveToPosition(command: SoulMovementCommand) {
          if (!this.soul || this.dragging) return;
          const width = Math.max(this.scale.width, 1);
          const height = Math.max(this.scale.height, 1);
          const stage = this.stageRect(width, height);
          const reference = this.positionReferenceRect(width);
          const horizontalMargin = this.horizontalMargin();
          const minX = stage.left + horizontalMargin;
          const maxX = stage.left + stage.width - horizontalMargin;
          const targetX = snapToPixel(
            clamp(
              reference.left + command.target.x * reference.width,
              Math.min(minX, maxX),
              Math.max(minX, maxX),
            ),
          );
          positionRef.current = command.target;
          this.tweens.killTweensOf(this.soul);
          if (this.illustratedShadow) {
            this.tweens.killTweensOf(this.illustratedShadow);
            this.tweens.add({
              targets: this.illustratedShadow,
              x: targetX,
              duration: command.durationMs,
              ease: "Sine.InOut",
            });
          }
          this.tweens.add({
            targets: this.soul,
            x: targetX,
            duration: command.durationMs,
            ease: "Sine.InOut",
            onUpdate: () => this.emitAnchors(),
            onComplete: () => {
              callbacksRef.current.onPositionChange(command.target);
              callbacksRef.current.onMovementComplete(command);
              this.emitAnchors();
            },
          });
        }

        private handleResize() {
          this.drawWorld();
          this.resizeIllustratedPerson();
          this.layoutSoul();
        }

        private addToWorld<T extends Phaser.GameObjects.GameObject>(object: T) {
          this.worldLayer?.add(object);
          return object;
        }

        private drawWorld() {
          this.worldLayer?.destroy(true);
          this.worldLayer = this.add.container(0, 0).setDepth(-10);
          this.artGroundY = null;

          const width = Math.max(this.scale.width, 1);
          const height = Math.max(this.scale.height, 1);
          if (location && !renderWorld) {
            this.artGroundY =
              height *
              (location === "cemetery"
                ? cemeteryFloorRatio(width, height)
                : width / height < 1
                  ? 0.85
                  : 0.81);
            return;
          }
          const [skyTop, skyBottom] = skyColors[daypart];
          const background = this.add.graphics();
          background.fillGradientStyle(
            skyTop,
            skyTop,
            skyBottom,
            skyBottom,
            1,
          );
          background.fillRect(0, 0, width, height);
          this.addToWorld(background);

          if (!location) {
            this.drawSignalWorld(width, height);
          } else if (this.textures.exists(`${location}-desktop`)) {
            this.drawLocationArtwork(location, width, height);
          } else if (location === "forest") {
            this.drawForest(width, height);
          } else if (location === "room") {
            this.drawRoom(width, height);
          } else if (location === "beach") {
            this.drawBeach(width, height);
          } else {
            this.drawCemetery(width, height);
          }
        }

        private drawLocationArtwork(
          currentLocation: LocationId,
          width: number,
          height: number,
        ) {
          const isPortrait = width / height < 1;
          const mobileKey = `${currentLocation}-mobile`;
          const desktopKey = `${currentLocation}-desktop`;
          const key =
            isPortrait && this.textures.exists(mobileKey)
              ? mobileKey
              : desktopKey;
          const source = this.textures.get(key).getSourceImage() as {
            width: number;
            height: number;
          };
          const scale = Math.max(width / source.width, height / source.height);
          const groundRatio =
            currentLocation === "cemetery"
              ? cemeteryFloorRatio(width, height)
              : isPortrait
                ? 0.85
                : 0.81;
          this.artGroundY =
            height - (1 - groundRatio) * source.height * scale;
          const forest = this.add
            .image(width / 2, height, key)
            .setScale(scale)
            .setOrigin(0.5, 1);
          this.addToWorld(forest);

          const tint: Record<Daypart, [number, number]> =
            currentLocation === "cemetery"
              ? {
                  morning: [0xe8bd8d, 0.06],
                  day: [0xb9d5c5, 0.03],
                  evening: [0x684763, 0.08],
                  night: [0x132352, 0.12],
                }
              : {
                  morning: [0xffd49c, 0.08],
                  day: [0xfff0c4, 0.02],
                  evening: [0x6c3b72, 0.2],
                  night: [0x101b4e, 0.36],
                };
          const [color, alpha] = tint[daypart];
          if (alpha > 0) {
            this.addToWorld(
              this.add.rectangle(width / 2, height / 2, width, height, color, alpha),
            );
          }

          if (bondStage > 0 && !useIllustratedModel) {
            const glow = this.add.graphics();
            glow.fillStyle(0xffd787, 0.1 + bondStage * 0.025);
            glow.fillEllipse(width * 0.5, height * 0.55, width * 0.42, height * 0.48);
            this.addToWorld(glow);
          }
        }

        private drawSignalWorld(width: number, height: number) {
          const random = new PhaserRuntime.Math.RandomDataGenerator(["dushaa"]);
          for (let index = 0; index < 78; index += 1) {
            const star = this.add.rectangle(
              random.frac() * width,
              random.frac() * height,
              random.pick([1, 1, 2, 2, 3]),
              random.pick([1, 1, 2, 2, 3]),
              random.pick([0x7ddfff, 0xd4a7ff, 0xffffff]),
              random.realInRange(0.12, 0.6),
            );
            this.addToWorld(star);
          }
        }

        private drawForest(width: number, height: number) {
          const groundY = height * 0.69;
          this.addToWorld(
            this.add.rectangle(
              width / 2,
              groundY + height * 0.2,
              width,
              height * 0.42,
              daypart === "night" ? 0x18352c : 0x2d6843,
              1,
            ),
          );

          for (let index = 0; index < 8; index += 1) {
            const x = (index / 7) * width;
            const trunkHeight = height * (0.28 + (index % 3) * 0.045);
            this.addToWorld(
              this.add.rectangle(
                x,
                groundY - trunkHeight / 2,
                24 + (index % 2) * 8,
                trunkHeight,
                0x3c2b32,
                1,
              ),
            );
            this.addToWorld(
              this.add.circle(
                x,
                groundY - trunkHeight,
                72 + (index % 3) * 12,
                daypart === "night" ? 0x173c36 : 0x276b4a,
                1,
              ),
            );
          }

          const fireX = width * 0.48;
          this.addToWorld(
            this.add.ellipse(fireX, groundY + 42, 104, 26, 0x18251f, 0.7),
          );
          this.addToWorld(
            this.add.triangle(
              fireX,
              groundY + 18,
              0,
              38,
              19,
              0,
              38,
              38,
              0xffa34e,
              0.95,
            ),
          );

          if (bondStage > 0) {
            for (let index = 0; index < 8 + bondStage * 4; index += 1) {
              const flower = this.add.circle(
                width * (0.12 + ((index * 17) % 76) / 100),
                groundY + 32 + (index % 3) * 24,
                3 + (index % 2),
                index % 2 ? 0xffb4d8 : 0xd9bdff,
                1,
              );
              this.addToWorld(flower);
            }
          }
        }

        private drawRoom(width: number, height: number) {
          const floorY = height * 0.7;
          this.addToWorld(
            this.add.rectangle(
              width / 2,
              floorY + height * 0.2,
              width,
              height * 0.42,
              0x3a2f45,
              1,
            ),
          );
          const floor = this.add.graphics();
          floor.lineStyle(2, 0x7a607b, 0.24);
          for (let x = 0; x < width; x += 64) {
            floor.lineBetween(x, floorY, x, height);
          }
          for (let y = floorY; y < height; y += 42) {
            floor.lineBetween(0, y, width, y);
          }
          this.addToWorld(floor);

          const windowGlow =
            daypart === "night" ? 0x2c3c78 : daypart === "evening" ? 0xf08379 : 0x8ed8df;
          this.addToWorld(
            this.add.rectangle(
              width * 0.2,
              height * 0.3,
              Math.min(170, width * 0.24),
              height * 0.29,
              windowGlow,
              0.75,
            ),
          );
          const frame = this.add.graphics();
          frame.lineStyle(8, 0x292539, 1);
          frame.strokeRect(
            width * 0.2 - Math.min(170, width * 0.24) / 2,
            height * 0.3 - height * 0.29 / 2,
            Math.min(170, width * 0.24),
            height * 0.29,
          );
          frame.lineBetween(width * 0.2, height * 0.155, width * 0.2, height * 0.445);
          this.addToWorld(frame);

          this.addToWorld(
            this.add.rectangle(width * 0.82, floorY - 58, 92, 118, 0x444b63, 1),
          );
          this.addToWorld(
            this.add.rectangle(width * 0.82, floorY - 40, 72, 4, 0xb7d8df, 0.5),
          );
          this.addToWorld(
            this.add.rectangle(width * 0.3, floorY - 18, 170, 28, 0x674a4e, 1),
          );

          if (bondStage > 0) {
            for (let index = 0; index < bondStage + 1; index += 1) {
              const x = width * 0.45 + index * 34;
              this.addToWorld(
                this.add.rectangle(x, height * 0.19, 26, 30, 0xf2d8aa, 0.9),
              );
              this.addToWorld(
                this.add.rectangle(x, height * 0.19, 17, 19, 0x665f86, 1),
              );
            }
          }
        }

        private drawBeach(width: number, height: number) {
          const seaY = height * 0.56;
          this.addToWorld(
            this.add.rectangle(
              width / 2,
              seaY + height * 0.12,
              width,
              height * 0.25,
              daypart === "night" ? 0x243f67 : 0x338ea7,
              1,
            ),
          );
          this.addToWorld(
            this.add.rectangle(
              width / 2,
              height * 0.84,
              width,
              height * 0.32,
              daypart === "night" ? 0x81725e : 0xd8b77f,
              1,
            ),
          );

          const water = this.add.graphics();
          water.lineStyle(3, 0xb9ecdf, 0.5);
          for (let row = 0; row < 6; row += 1) {
            for (let col = 0; col < 6; col += 1) {
              const x = ((col * 0.19 + row * 0.07) % 1) * width;
              const y = seaY + row * 19;
              water.lineBetween(x, y, Math.min(width, x + 48), y);
            }
          }
          this.addToWorld(water);

          this.addToWorld(
            this.add.arc(
              width * 0.16,
              height * 0.84,
              18,
              15,
              345,
              false,
              0xf4c8bf,
              1,
            ),
          );

          if (bondStage > 0) {
            for (let index = 0; index < 4 + bondStage * 2; index += 1) {
              this.addToWorld(
                this.add.circle(
                  width * (0.08 + ((index * 23) % 84) / 100),
                  seaY + 12 + (index % 4) * 24,
                  2,
                  0xd6f4ff,
                  0.85,
                ),
              );
            }
          }
        }

        private drawCemetery(width: number, height: number) {
          const groundY = height * 0.7;
          this.addToWorld(
            this.add.rectangle(
              width / 2,
              groundY + height * 0.2,
              width,
              height * 0.42,
              0x202f34,
              1,
            ),
          );

          for (let index = 0; index < 9; index += 1) {
            const x = width * (0.06 + ((index * 13) % 90) / 100);
            const y = groundY + (index % 3) * 44;
            this.addToWorld(
              this.add.rectangle(x, y, 34, 48, 0x61666f, 1),
            );
            this.addToWorld(
              this.add.circle(x, y - 24, 17, 0x61666f, 1),
            );
          }

          const chapelX = width * 0.83;
          this.addToWorld(
            this.add.rectangle(chapelX, groundY - 62, 128, 126, 0x181a26, 1),
          );
          this.addToWorld(
            this.add.triangle(
              chapelX,
              groundY - 154,
              0,
              80,
              64,
              0,
              128,
              80,
              0x181a26,
              1,
            ),
          );

          if (bondStage > 0) {
            for (let index = 0; index < 3 + bondStage; index += 1) {
              const x = width * (0.18 + index * 0.1);
              this.addToWorld(
                this.add.rectangle(x, groundY + 28, 5, 22, 0xf0d3a0, 1),
              );
              this.addToWorld(
                this.add.circle(x, groundY + 14, 5, 0xffc160, 0.9),
              );
            }
          }
        }

        private createSoul() {
          if (avatar.confirmed) this.createPerson();
          else this.createOrb();
          this.attachInteraction();
        }

        private createOrb() {
          this.aura = this.add
            .circle(0, 0, 66, 0x7be8ff, 0.13)
            .setBlendMode(PhaserRuntime.BlendModes.ADD);
          const halo = this.add
            .circle(0, 0, 45, 0xa782ff, 0.18)
            .setBlendMode(PhaserRuntime.BlendModes.ADD);
          const inner = this.add
            .rectangle(0, 0, 48, 48, 0x87eaff, 0.32)
            .setAngle(45);
          this.pulseCore = this.add
            .rectangle(0, 0, 26, 26, 0xf6fbff, 0.95)
            .setAngle(45);
          const center = this.add.rectangle(0, 0, 10, 10, 0xffffff, 1);

          this.createMotes(18, 48);
          const hitArea = this.add.zone(0, 0, 150, 150);
          hitArea.setInteractive({
            useHandCursor: true,
            draggable: true,
          });

          this.soul = this.add.container(0, 0, [
            this.aura,
            halo,
            inner,
            this.pulseCore,
            center,
            ...this.motes,
            hitArea,
          ]);
          this.input.setDraggable(hitArea);
          this.soulHitArea = hitArea;
          hitArea.setData("soul-hit", true);
        }

        private createMotes(count: number, radius: number) {
          for (let index = 0; index < count; index += 1) {
            const mote = this.add
              .rectangle(
                0,
                0,
                index % 4 === 0 ? 5 : 3,
                index % 4 === 0 ? 5 : 3,
              )
              .setFillStyle(index % 3 === 0 ? 0xd7a2ff : 0x7eeaff, 0.72)
              .setData("radius", radius + (index % 5) * 7);
            this.motes.push(mote);
          }
        }

        private createPerson() {
          if (
            illustratedDefinition &&
            illustratedLayers.length > 0 &&
            illustratedTextureKeys.some((key) => this.textures.exists(key))
          ) {
            this.createIllustratedPerson();
            return;
          }

          const skin = skinColors[avatar.skin];
          const hair = hairColors[avatar.hairColor];
          const bodySize = {
            slim: [34, 40],
            fit: [40, 44],
            curvy: [44, 54],
            soft: [48, 60],
            plush: [54, 66],
          }[avatar.body];
          const [torsoWidth, hipWidth] = bodySize;

          const parts: Phaser.GameObjects.GameObject[] = [];
          this.aura = this.add
            .ellipse(0, 2, 142, 218, 0xa68bff, 0.1)
            .setBlendMode(PhaserRuntime.BlendModes.ADD);
          parts.push(this.aura);
          parts.push(this.add.ellipse(0, 104, 84, 18, 0x15182a, 0.42));

          if (avatar.fantasy === "halo") {
            const wings = this.add.graphics();
            wings.fillStyle(0xe8f6ff, 0.55);
            wings.fillTriangle(-24, -10, -76, 5, -48, 58);
            wings.fillTriangle(24, -10, 76, 5, 48, 58);
            parts.push(wings);
          }

          parts.push(
            this.add.rectangle(-15, 73, 18, 62, skin, 1),
            this.add.rectangle(15, 73, 18, 62, skin, 1),
            this.add.rectangle(-15, 96, 20, 22, 0x28263d, 1),
            this.add.rectangle(15, 96, 20, 22, 0x28263d, 1),
            this.add.ellipse(0, 43, hipWidth, 49, 0x51436f, 1),
            this.add.rectangle(0, 3, torsoWidth, 65, 0x615486, 1),
            this.add.rectangle(-torsoWidth / 2 - 7, 7, 12, 60, skin, 1),
            this.add.rectangle(torsoWidth / 2 + 7, 7, 12, 60, skin, 1),
            this.add.rectangle(-torsoWidth / 2 - 7, 34, 13, 14, skin, 1),
            this.add.rectangle(torsoWidth / 2 + 7, 34, 13, 14, skin, 1),
          );

          this.pulseCore = this.add
            .rectangle(0, 8, 12, 12, 0xe7d7ff, 0.65)
            .setAngle(45)
            .setBlendMode(PhaserRuntime.BlendModes.ADD);
          parts.push(this.pulseCore);

          const head = this.add.circle(0, -58, 31, skin, 1);
          parts.push(head);

          const hairBack = this.add.ellipse(
            0,
            avatar.hair === "long" ? -32 : -54,
            avatar.hair === "messy" ? 78 : 68,
            avatar.hair === "long" ? 112 : avatar.hair === "bob" ? 78 : 58,
            hair,
            1,
          );
          parts.splice(parts.indexOf(head), 0, hairBack);
          parts.push(
            this.add.rectangle(-10, -61, 5, 5, 0x202033, 1),
            this.add.rectangle(10, -61, 5, 5, 0x202033, 1),
            this.add.rectangle(0, -44, 10, 3, 0x9b506b, 0.9),
          );

          const fringe = this.add.graphics();
          fringe.fillStyle(hair, 1);
          fringe.fillTriangle(-31, -70, -10, -91, -2, -72);
          fringe.fillTriangle(-5, -76, 17, -90, 30, -70);
          if (avatar.hair === "messy") {
            fringe.fillTriangle(-25, -81, -36, -105, -8, -84);
            fringe.fillTriangle(16, -83, 33, -104, 31, -72);
          }
          parts.push(fringe);

          const fantasy = this.add.graphics();
          if (avatar.fantasy === "horns") {
            fantasy.fillStyle(0x3b293b, 1);
            fantasy.fillTriangle(-24, -82, -35, -119, -10, -91);
            fantasy.fillTriangle(24, -82, 35, -119, 10, -91);
          } else if (avatar.fantasy === "halo") {
            fantasy.lineStyle(5, 0xffefad, 0.95);
            fantasy.strokeEllipse(0, -116, 62, 15);
          } else if (avatar.fantasy === "ram") {
            fantasy.fillStyle(0xc7a779, 1);
            fantasy.fillCircle(-31, -69, 14);
            fantasy.fillCircle(31, -69, 14);
            fantasy.fillStyle(hair, 1);
            fantasy.fillCircle(-31, -69, 7);
            fantasy.fillCircle(31, -69, 7);
          } else if (avatar.fantasy === "elf") {
            fantasy.fillStyle(skin, 1);
            fantasy.fillTriangle(-28, -66, -56, -72, -27, -52);
            fantasy.fillTriangle(28, -66, 56, -72, 27, -52);
          }
          parts.push(fantasy);

          if (hygieneRef.current < 30) {
            for (let index = 0; index < 4; index += 1) {
              parts.push(
                this.add
                  .rectangle(-42 + index * 28, -10 + (index % 2) * 34, 4, 4, 0x1d1727, 1)
                  .setData("fly", true),
              );
            }
          }

          this.createMotes(12, 76);
          const hitArea = this.add.zone(0, 0, 170, 240);
          hitArea.setInteractive({
            useHandCursor: true,
            draggable: true,
          });
          parts.push(...this.motes, hitArea);

          this.soul = this.add.container(0, 0, parts);
          this.input.setDraggable(hitArea);
          this.soulHitArea = hitArea;
          hitArea.setData("soul-hit", true);
        }

        private createIllustratedPerson() {
          const parts: Phaser.GameObjects.GameObject[] = [];
          // The old oval glow separated the character from the background and
          // made her read like a sticker. V2 keeps the scene lighting and only
          // uses a small contact shadow at the canonical floor/root anchor.
          this.aura = this.add.rectangle(0, 0, 1, 1, 0xffffff, 0);
          this.illustratedShadow = this.add.ellipse(
            0,
            0,
            94,
            14,
            0x18120e,
            0.28,
          ).setDepth(-1);
          this.illustratedLayers = illustratedLayers.flatMap((layer, index) => {
            const textureKey = illustratedTextureKeys[index];
            if (!this.textures.exists(textureKey)) return [];
            const image = this.add
              .image(0, 0, textureKey)
              .setOrigin(
                illustratedDefinition?.rig.origin.x ?? 0.5,
                illustratedDefinition?.rig.origin.y ?? 0.95,
              )
              .setAlpha(layer.alpha ?? 1)
              .setTint(
                layer.tint === undefined
                  ? characterLight[daypart]
                  : multiplyTint(layer.tint, characterLight[daypart]),
              )
              .setData("modular-layer", layer.id);
            return [image];
          });
          this.illustratedSoul = this.illustratedLayers.find((image) =>
            String(image.getData("modular-layer") ?? "").startsWith("core-"),
          );
          this.illustratedSoul?.setData("illustrated-soul", true);
          this.pulseCore = this.add
            .rectangle(0, -8, 2, 2, 0xffe2a8, 0)
            .setBlendMode(PhaserRuntime.BlendModes.ADD);
          this.soulHitArea = this.add.zone(0, -205, 210, 410);
          this.soulHitArea.setInteractive({
            useHandCursor: true,
            draggable: true,
          });
          parts.push(
            this.aura,
            ...this.illustratedLayers,
            this.pulseCore,
          );

          parts.push(this.soulHitArea);
          this.soul = this.add.container(0, 0, parts);
          this.input.setDraggable(this.soulHitArea);
          this.soulHitArea.setData("soul-hit", true);
          this.resizeIllustratedPerson();
        }

        private resizeIllustratedPerson() {
          if (!this.illustratedSoul || !this.soulHitArea) return;
          const width = Math.max(this.scale.width, 1);
          const height = Math.max(this.scale.height, 1);
          const stage = this.stageRect(width, height);
          const source = this.illustratedSoul.texture.getSourceImage() as {
            width: number;
            height: number;
          };
          const pixelScale = integerPixelScale({
            availableWidth: stage.width * 0.78,
            availableHeight: stage.height * 0.82,
            sourceWidth: source.width,
            sourceHeight: source.height,
            // Desktop remains a preview of the mobile composition instead of
            // growing the character with monitor width.
            max: 1,
          });
          const targetWidth = source.width * pixelScale;
          const targetHeight = source.height * pixelScale;
          this.illustratedLayers.forEach((layer) => layer.setScale(pixelScale));
          this.soulHitArea.setSize(
            Math.max(128, Math.round(targetWidth * 0.82)),
            Math.max(210, Math.round(targetHeight * 0.9)),
          );
          this.soulHitArea.setPosition(0, -Math.round(targetHeight * 0.49));
          this.illustratedShadow
            ?.setDisplaySize(Math.max(78, Math.round(targetWidth * 0.38)), 14);
        }

        private stageRect(width: number, height: number) {
          const portrait = width / height < 1;
          const lowLandscape = height <= 560 && !portrait;
          const safeTop = this.safeInset("--safe-top", 12);
          const safeRight = this.safeInset("--safe-right", 12);
          const safeBottom = this.safeInset("--safe-bottom", 10);
          const safeLeft = this.safeInset("--safe-left", 12);
          const activePresentation = presentationRef.current;
          let top = Math.max(68, safeTop + 56);
          const right = Math.max(18, safeRight + 6);
          let bottom = Math.max(104, safeBottom + 92);
          let left = Math.max(18, safeLeft + 6);

          if (activePresentation === "signal") {
            top = Math.max(44, safeTop + 18);
            bottom = Math.max(44, safeBottom + 18);
          } else if (
            portrait &&
            (activePresentation === "explore" ||
              activePresentation === "panel")
          ) {
            top = 124;
          } else if (activePresentation === "story") {
            if (lowLandscape) {
              left = Math.min(width * 0.48, 420);
              top = 20;
              bottom = 20;
            } else {
              bottom = portrait
                ? Math.min(height * 0.5, 430)
                : Math.min(height * 0.36, 310);
            }
          } else if (activePresentation === "panel" && !portrait) {
            left = Math.min(width * 0.34, 450);
          } else if (activePresentation === "creator") {
            if (portrait) {
              top = 58;
              bottom = Math.min(height * 0.58, 540);
            } else {
              left = Math.min(width * 0.56, 680);
              bottom = 28;
            }
          }

          return {
            left,
            top,
            right,
            bottom,
            width: Math.max(120, width - left - right),
            height: Math.max(150, height - top - bottom),
          };
        }

        private safeInset(
          customProperty: "--safe-top" | "--safe-right" | "--safe-bottom" | "--safe-left",
          fallback: number,
        ) {
          const value = window
            .getComputedStyle(mountHost)
            .getPropertyValue(customProperty);
          const parsed = Number.parseFloat(value);
          return Number.isFinite(parsed) ? parsed : fallback;
        }

        private groundLine(height: number) {
          const stage = this.stageRect(this.scale.width, height);
          const activePresentation = presentationRef.current;
          if (
            activePresentation === "explore" ||
            activePresentation === "panel"
          ) {
            return clamp(
              Math.min(
                this.artGroundY ?? stage.top + stage.height * 0.86,
                height - stage.bottom - 16,
              ),
              stage.top + Math.min(80, stage.height * 0.3),
              height - stage.bottom - 8,
            );
          }
          return stage.top + stage.height * 0.92;
        }

        private positionReferenceRect(width: number) {
          const left = Math.max(
            18,
            this.safeInset("--safe-left", 12) + 6,
          );
          const right = Math.max(
            18,
            this.safeInset("--safe-right", 12) + 6,
          );
          return {
            left,
            width: Math.max(120, width - left - right),
          };
        }

        private emitAnchors() {
          if (!this.soul) return;
          const width = Math.max(this.scale.width, 1);
          const height = Math.max(this.scale.height, 1);
          const normalizePoint = (x: number, y: number): NormalizedPoint => ({
            x: clamp(x / width, 0, 1),
            y: clamp(y / height, 0, 1),
          });

          if (this.illustratedSoul) {
            const displayHeight = this.illustratedSoul.displayHeight;
            const displayWidth = this.illustratedSoul.displayWidth;
            const rig = illustratedDefinition?.rig;
            const origin = rig?.origin ?? { x: 0.483, y: 0.941 };
            const anchors = rig?.anchors ?? {
              headTop: { x: 0.5, y: 0.075 },
              mouth: { x: 0.5, y: 0.176 },
              feet: { x: 0.5, y: 0.941 },
            };
            const point = (x: number, y: number) =>
              normalizePoint(
                this.soul.x + (x - origin.x) * displayWidth,
                this.baseSoulY + (y - origin.y) * displayHeight,
              );
            callbacksRef.current.onAnchorsChange({
              head: point(anchors.headTop.x, anchors.headTop.y),
              mouth: point(anchors.mouth.x, anchors.mouth.y),
              feet: point(anchors.feet.x, anchors.feet.y),
            });
            return;
          }

          callbacksRef.current.onAnchorsChange({
            head: normalizePoint(this.soul.x, this.baseSoulY - 72),
            mouth: normalizePoint(this.soul.x, this.baseSoulY - 8),
            feet: normalizePoint(this.soul.x, this.baseSoulY + 82),
          });
        }

        private attachInteraction() {
          const hitArea = this.soul.list.find(
            (item) =>
              item instanceof PhaserRuntime.GameObjects.Zone &&
              item.getData("soul-hit"),
          ) as Phaser.GameObjects.Zone | undefined;
          if (!hitArea) return;

          hitArea.on(
            "pointerdown",
            (pointer: Phaser.Input.Pointer) => {
              if (!interactiveRef.current || !showSoulRef.current) return;
              this.activePointerId = pointer.id;
              this.pressStartedAt = performance.now();
              this.dragging = allowDragRef.current;
              this.moved = false;
              this.dragStart.set(pointer.x, pointer.y);
              this.dragOffsetX = this.soul.x - pointer.x;
              this.tweens.add({
                targets: this.soul,
                scale: 1.06,
                duration: 90,
                ease: "Sine.Out",
              });
            },
          );

          hitArea.on(
            "drag",
            (pointer: Phaser.Input.Pointer) => {
              if (!interactiveRef.current || !showSoulRef.current) return;
              if (
                this.activePointerId !== null &&
                pointer.id !== this.activePointerId
              ) {
                return;
              }
              if (
                PhaserRuntime.Math.Distance.Between(
                  this.dragStart.x,
                  this.dragStart.y,
                  pointer.x,
                  pointer.y,
                ) > 8
              ) {
                this.moved = true;
              }
              if (!allowDragRef.current) return;

              const stage = this.stageRect(
                this.scale.width,
                this.scale.height,
              );
              const horizontalMargin = this.horizontalMargin();
              const minX = stage.left + horizontalMargin;
              const maxX = stage.left + stage.width - horizontalMargin;
              this.soul.x = snapToPixel(
                clamp(
                  pointer.x + this.dragOffsetX,
                  Math.min(minX, maxX),
                  Math.max(minX, maxX),
                ),
              );
              if (this.illustratedSoul) {
                this.baseSoulY = snapToPixel(
                  this.groundLine(this.scale.height),
                );
                this.soul.y = this.baseSoulY;
                this.illustratedShadow?.setPosition(
                  this.soul.x,
                  this.baseSoulY,
                );
              } else {
                const verticalMargin = this.verticalMargin();
                const minY = stage.top + verticalMargin;
                const maxY = stage.top + stage.height - verticalMargin;
                this.baseSoulY = clamp(
                  pointer.y,
                  Math.min(minY, maxY),
                  Math.max(minY, maxY),
                );
                this.soul.y = this.baseSoulY;
              }
              const next = this.normalizedPosition();
              positionRef.current = next;
              callbacksRef.current.onPositionChange(next);
              this.emitAnchors();
            },
          );

          hitArea.on("dragend", () => {
            if (!interactiveRef.current || !showSoulRef.current) return;
            this.dragging = false;
            this.tweens.add({
              targets: this.soul,
              scale: 1,
              duration: 160,
              ease: "Back.Out",
            });
            if (this.moved && allowDragRef.current) {
              callbacksRef.current.onDragComplete(this.normalizedPosition());
            }
            this.emitAnchors();
          });

          hitArea.on("pointerup", (pointer: Phaser.Input.Pointer) => {
            if (!interactiveRef.current || !showSoulRef.current) return;
            if (
              this.activePointerId !== null &&
              pointer.id !== this.activePointerId
            ) {
              return;
            }
            const duration = performance.now() - this.pressStartedAt;
            if (!this.moved) {
              if (duration >= 1200) {
                callbacksRef.current.onContact("hug");
              } else if (duration >= 450) {
                callbacksRef.current.onContact("hold");
              } else {
                callbacksRef.current.onContact("tap");
                callbacksRef.current.onTap();
              }
            }
            this.activePointerId = null;
            this.dragging = false;
          });

          this.tweens.add({
            targets: this.aura,
            scale: 1.06,
            alpha: Math.min(0.14, this.aura.alpha + 0.025),
            duration: 1450,
            yoyo: true,
            repeat: -1,
            ease: "Sine.InOut",
          });
        }

        private normalizedPosition(): NormalizedPoint {
          const stage = this.stageRect(this.scale.width, this.scale.height);
          const reference = this.positionReferenceRect(this.scale.width);
          return {
            x: clamp((this.soul.x - reference.left) / reference.width, 0, 1),
            y: this.illustratedSoul
              ? 0.93
              : clamp((this.baseSoulY - stage.top) / stage.height, 0, 1),
          };
        }

        private horizontalMargin() {
          if (this.illustratedSoul) {
            return Math.min(
              this.scale.width * 0.42,
              Math.max(68, this.illustratedSoul.displayWidth * 0.26 + 12),
            );
          }
          return avatar.confirmed ? 96 : 82;
        }

        private verticalMargin() {
          if (this.illustratedSoul) {
            return Math.max(18, this.illustratedSoul.displayHeight * 0.04);
          }
          return avatar.confirmed ? 128 : 82;
        }

        private layoutSoul() {
          const width = Math.max(this.scale.width, 1);
          const height = Math.max(this.scale.height, 1);
          const stage = this.stageRect(width, height);
          const reference = this.positionReferenceRect(width);
          const horizontalMargin = this.horizontalMargin();
          const verticalMargin = this.verticalMargin();
          const desiredX =
            reference.left + positionRef.current.x * reference.width;
          const minX = stage.left + horizontalMargin;
          const maxX = stage.left + stage.width - horizontalMargin;
          const minY = stage.top + verticalMargin;
          const maxY = stage.top + stage.height - verticalMargin;
          this.baseSoulY = this.illustratedSoul
            ? snapToPixel(this.groundLine(height))
            : clamp(
                stage.top + positionRef.current.y * stage.height,
                Math.min(minY, maxY),
                Math.max(minY, maxY),
              );
          this.soul?.setPosition(
            snapToPixel(
              clamp(desiredX, Math.min(minX, maxX), Math.max(minX, maxX)),
            ),
            this.baseSoulY,
          );
          this.illustratedShadow?.setPosition(
            this.soul?.x ?? desiredX,
            this.baseSoulY,
          );
          this.emitAnchors();
        }

        update(time: number) {
          if (!this.soul) return;

          const awakeMultiplier = moodRef.current.awakened ? 1 : 0.55;
          const excitement = moodRef.current.excited ? 1.35 : 1;

          if (!this.dragging && !this.illustratedSoul) {
            this.soul.y =
              this.baseSoulY +
              Math.sin(time / 620) * 1.8 * awakeMultiplier * excitement;
            this.soul.rotation = Math.sin(time / 1100) * 0.014;
          } else if (!this.dragging) {
            // Authored Home art keeps the root fixed between the feet.
            this.soul.y = this.baseSoulY;
            this.soul.rotation = 0;
          }

          this.pulseCore.alpha =
            0.7 + Math.sin(time / (420 / excitement)) * 0.24;

          this.motes.forEach((mote, index) => {
            const angle = time / (1050 + index * 31) + index * 0.72;
            const radius = Number(mote.getData("radius") ?? 48);
            mote.x = Math.cos(angle) * radius;
            mote.y = Math.sin(angle * 1.18) * radius * 0.7;
            mote.alpha = 0.2 + ((Math.sin(angle * 2.1) + 1) / 2) * 0.56;
          });

          this.soul.list.forEach((part, index) => {
            if (
              part instanceof PhaserRuntime.GameObjects.Rectangle &&
              part.getData("fly")
            ) {
              part.x += Math.sin(time / 180 + index) * 0.18;
              part.y += Math.cos(time / 230 + index) * 0.14;
            }
          });
        }
      }

      gameRef.current = new PhaserRuntime.Game({
        type: renderWorld ? PhaserRuntime.AUTO : PhaserRuntime.CANVAS,
        parent: mountHost,
        transparent: true,
        backgroundColor: "rgba(0,0,0,0)",
        pixelArt: true,
        antialias: false,
        render: {
          antialias: false,
          pixelArt: true,
          roundPixels: true,
          transparent: true,
        },
        scale: {
          mode: PhaserRuntime.Scale.RESIZE,
          width: "100%",
          height: "100%",
        },
        input: {
          activePointers: 2,
        },
        scene: SoulScene,
      });
    };

    void mount();

    return () => {
      cancelled = true;
      gameRef.current?.destroy(true);
      gameRef.current = null;
      mountHost.replaceChildren();
    };
  }, [
    avatar,
    bondStage,
    daypart,
    illustratedDefinition,
    illustratedLayers,
    illustratedTextureKeys,
    location,
    renderWorld,
    useIllustratedModel,
  ]);

  useEffect(() => {
    const scene = gameRef.current?.scene.getScene("soul-world") as
      | { refreshPresentation?: () => void }
      | undefined;
    scene?.refreshPresentation?.();
  }, [allowDrag, interactive, presentation, showSoul]);

  useEffect(() => {
    if (!movement) return;
    const scene = gameRef.current?.scene.getScene("soul-world") as
      | { moveToPosition?: (command: SoulMovementCommand) => void }
      | undefined;
    scene?.moveToPosition?.(movement);
  }, [movement]);

  return (
    <div
      ref={hostRef}
      className="soul-canvas"
      data-hunger-stage={visualState.hungerStage}
      data-dirt-stage={visualState.dirtStage}
      data-boredom-stage={visualState.boredomStage}
      data-energy-stage={visualState.energyStage}
      data-dominant-pose={visualState.dominantPose}
      data-relationship-band={visualState.relationshipBand}
      aria-label={
        avatar.confirmed
          ? "Пиксельная модель Души"
          : "Светящийся пиксельный сгусток Души"
      }
    />
  );
}
