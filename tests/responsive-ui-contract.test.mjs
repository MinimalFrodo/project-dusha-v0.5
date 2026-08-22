import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the game shell is locked to the dynamic viewport without horizontal scroll", async () => {
  const css = await readFile("app/globals.css", "utf8");
  assert.match(css, /html,\s*body\s*\{[\s\S]*overflow:\s*hidden/);
  assert.match(css, /\.game-shell,[\s\S]*height:\s*100dvh/);
  assert.match(css, /\.game-shell,[\s\S]*min-height:\s*100svh/);
  assert.match(css, /overscroll-behavior:\s*none/);
});

test("Home interaction remains touch-safe and switches to portrait composition", async () => {
  const css = await readFile("app/home-scene.css", "utf8");
  assert.match(css, /\.home-scene-stack\s*\{[\s\S]*touch-action:\s*manipulation/);
  assert.match(css, /\.scene-object\s*\{[\s\S]*min-width:\s*48px/);
  assert.match(css, /\.scene-object\s*\{[\s\S]*min-height:\s*48px/);
  assert.match(css, /@media \(max-aspect-ratio:\s*1\/1\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});

test("conversation mode replaces interactive HUD and owns separate responsive zones", async () => {
  const css = await readFile("app/ui-layout-v4.css", "utf8");
  const component = await readFile("app/SoulGame.tsx", "utf8");

  assert.match(
    css,
    /\.game-shell\[data-ui-mode="conversation"\]\s+\.world[\s\S]*pointer-events:\s*none/,
  );
  assert.match(css, /\.vn-overlay\s*\{[\s\S]*grid-template-columns/);
  assert.match(css, /@media \(max-width:\s*700px\), \(orientation:\s*portrait\)/);
  assert.match(css, /@media \(max-height:\s*560px\) and \(orientation:\s*landscape\)/);
  assert.match(css, /\.vn-choices button\s*\{[\s\S]*min-height:\s*48px/);
  assert.match(component, /data-ui-mode=\{uiMode\}/);
});

test("the character editor exposes only contract-approved touch-safe layers", async () => {
  const css = await readFile("app/ui-layout-v4.css", "utf8");
  const component = await readFile("app/SoulGame.tsx", "utf8");

  assert.match(component, /SOUL_GENOME_ORDER\.map/);
  assert.match(component, /createAvatarFromGenome\(/);
  assert.match(component, /BODY_TYPE_OPTIONS/);
  assert.match(component, /HAIR_PRESET_OPTIONS/);
  assert.match(component, /WING_OPTIONS/);
  assert.doesNotMatch(component, /import \{[\s\S]*FACE_SHAPE_OPTIONS/);
  assert.match(component, /Собери свою Душу/);
  assert.match(component, /Лицо, оттенки кожи и отдельная одежда вернутся/);
  assert.match(component, /POSTGAME_APPEARANCE_FEATURE/);
  assert.match(component, /Пересборка внешности откроется после завершения истории/);
  assert.match(css, /\.creator-layer-tabs\s*\{[\s\S]*grid-template-columns/);
  assert.match(css, /\.creator-option-grid button,[\s\S]*min-height:\s*50px/);
  assert.match(css, /@media \(max-width:\s*700px\)/);
});
