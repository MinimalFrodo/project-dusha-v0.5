import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const fullBodyModels = [
  "ram-forest.png",
  "ram-home.png",
  "ram-punk.png",
];

const talkExpressions = [
  "talk/ram-neutral.png",
  "talk/ram-warm.png",
  "talk/ram-concerned.png",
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

test("all home-mode outfits share one production canvas", async () => {
  const sizes = await Promise.all(fullBodyModels.map(pngSize));
  assert.deepEqual(
    sizes,
    fullBodyModels.map(() => ({ width: 941, height: 1672 })),
  );
});

test("authored Talk expressions share one production canvas", async () => {
  const sizes = await Promise.all(talkExpressions.map(pngSize));
  assert.deepEqual(
    sizes,
    talkExpressions.map(() => ({ width: 1120, height: 1400 })),
  );
});

test("the PWA precaches every production character asset", async () => {
  const serviceWorker = await readFile(
    new URL("../public/sw.js", import.meta.url),
    "utf8",
  );

  for (const asset of [...fullBodyModels, ...talkExpressions]) {
    assert.match(serviceWorker, new RegExp(`"/art/${asset}"`));
  }
});
