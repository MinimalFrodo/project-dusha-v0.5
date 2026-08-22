import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const canonicalFullBodyLayers = [
  ...["slim", "fit", "curvy", "soft"].map(
    (id) => `characters/v2/fullbody/core/${id}.png`,
  ),
  ...[
    "copper_waves",
    "silver_ponytail",
    "black_bob",
    "rose_braid",
    "chestnut_bun",
  ].map((id) => `characters/v2/fullbody/hair/${id}.png`),
  ...[
    "wings-angel",
    "wings-demon",
    "wings-fairy",
    "tail-fluffy",
    "tail-demon",
    "tail-water",
  ].map((id) => `characters/v2/fullbody/fantasy_back/${id}.png`),
  ...["ears-ram", "ears-elf", "horns-ram", "horns-demon"].map(
    (id) => `characters/v2/fullbody/fantasy_mid/${id}.png`,
  ),
  "characters/v2/fullbody/fantasy_front/halo.png",
];

const activityCharacterAssets = [
  ["activities/thoughts/portrait-tension.png", 280, 350],
  ["activities/wash/bath-back.png", 320, 420],
  ["activities/clean/half-kneel.png", 360, 300],
];

const activityObjectAssets = [
  ...[
    "eye",
    "figure",
    "heart",
    "knot",
    "lightning",
    "moon",
    "rain",
    "spiral",
  ].map((id) => [`activities/thoughts/cloud-${id}.png`, 128, 96]),
  ...[
    "boot",
    "dry",
    "dust",
    "foam",
    "magic",
    "oil",
    "splash",
    "wipe",
  ].map((id) => [`activities/clean/stain-${id}.png`, 128, 96]),
  ["activities/wash/foam-foreground.png", 448, 224],
];

async function pngSize(relativePath) {
  const file = await readFile(
    new URL(`../public/art/${relativePath}`, import.meta.url),
  );

  assert.deepEqual(
    [...file.subarray(0, 8)],
    [137, 80, 78, 71, 13, 10, 26, 10],
    `${relativePath} must remain a PNG`,
  );
  assert.equal(file.toString("ascii", 12, 16), "IHDR");

  return {
    width: file.readUInt32BE(16),
    height: file.readUInt32BE(20),
  };
}

async function importTypeScriptModule(path) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return import(
    `data:text/javascript;base64,${Buffer.from(output).toString("base64")}`
  );
}

test("every production full-body layer uses the exact 256×420 canvas", async () => {
  const sizes = await Promise.all(canonicalFullBodyLayers.map(pngSize));
  assert.deepEqual(
    sizes,
    canonicalFullBodyLayers.map(() => ({ width: 256, height: 420 })),
  );
});

test("full-body contract has one root, one floor and all required anchors", async () => {
  const contract = await importTypeScriptModule(
    "../app/character-rendering-contract.ts",
  );
  const fullBody = contract.FULL_BODY_CHARACTER_CONTRACT;
  assert.deepEqual(
    { width: fullBody.width, height: fullBody.height, root: fullBody.root },
    { width: 256, height: 420, root: { x: 128, y: 410 } },
  );
  assert.deepEqual(fullBody.anchors.floor, fullBody.root);
  assert.equal(Object.keys(fullBody.anchors).length, 26);
  for (const anchor of Object.values(fullBody.anchors)) {
    assert.equal(Number.isInteger(anchor.x), true);
    assert.equal(Number.isInteger(anchor.y), true);
  }
  assert.equal(contract.snapToPixel(17.51), 18);
  assert.equal(
    contract.integerPixelScale({
      availableWidth: 900,
      availableHeight: 900,
      sourceWidth: 256,
      sourceHeight: 420,
      max: 4,
    }),
    2,
  );
});

test("portrait and activity poses are independently authored canvases", async () => {
  for (const [asset, width, height] of activityCharacterAssets) {
    assert.deepEqual(await pngSize(asset), { width, height });
  }
});

test("activity targets are authored bitmap objects on fixed canvases", async () => {
  for (const [asset, width, height] of activityObjectAssets) {
    assert.deepEqual(await pngSize(asset), { width, height });
  }
});

test("production renderer excludes the rejected Alpha 0.7 face/pose/clothes stack", async () => {
  const source = await readFile(
    new URL("../app/soul-visual-system.ts", import.meta.url),
    "utf8",
  );
  const renderer = source.slice(
    source.indexOf("export function modularCharacterLayers"),
  );
  assert.match(renderer, /characters\/v2\/fullbody/);
  assert.doesNotMatch(renderer, /modular\/face/);
  assert.doesNotMatch(renderer, /modular\/pose/);
  assert.doesNotMatch(renderer, /modular\/clothes/);
});

test("global CRT and scanline overlays are absent", async () => {
  const files = await Promise.all(
    [
      "../app/SoulGame.tsx",
      "../app/globals.css",
      "../app/visual-v3.css",
      "../app/ui-layout-v4.css",
      "../app/home-scene.css",
    ].map((path) => readFile(new URL(path, import.meta.url), "utf8")),
  );
  const combined = files.join("\n").toLowerCase();
  assert.doesNotMatch(combined, /scanlines/);
  assert.doesNotMatch(combined, /repeating-linear-gradient/);
  assert.doesNotMatch(combined, /\bcrt\b|\bvhs\b|screen-flicker/);
});

test("the PWA precaches every v2 production character asset", async () => {
  const serviceWorker = await readFile(
    new URL("../public/sw.js", import.meta.url),
    "utf8",
  );

  for (const asset of [
    ...canonicalFullBodyLayers,
    ...activityCharacterAssets.map(([asset]) => asset),
    ...activityObjectAssets.map(([asset]) => asset),
  ]) {
    assert.match(serviceWorker, new RegExp(`"/art/${asset}"`));
  }
});
