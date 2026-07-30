import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

async function importTypeScriptModule(path) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

test("Home scene preserves the canonical 15-layer order", async () => {
  const definitions = await importTypeScriptModule("../app/game-definitions.ts");
  assert.deepEqual(definitions.SCENE_LAYER_ORDER, [
    "background_far",
    "background_mid",
    "background_props_back",
    "ambient_fx_back",
    "interaction_surface",
    "dirt_or_state_back",
    "character",
    "character_props",
    "dirt_or_state_front",
    "foreground_props",
    "interaction_fx",
    "ambient_fx_front",
    "lighting_overlay",
    "weather_overlay",
    "ui",
  ]);
});

test("every location exposes both layouts, seven objects, anchors and routes", async () => {
  const definitions = await importTypeScriptModule("../app/game-definitions.ts");
  const functionalIds = [
    "food",
    "wash",
    "sleep",
    "leisure",
    "wardrobe",
    "clean",
    "travel",
  ];

  for (const location of Object.values(definitions.LOCATION_DEFINITIONS)) {
    for (const layoutId of ["portrait", "landscape"]) {
      const layout = location.layouts[layoutId];
      assert.ok(layout.backgroundSrc);
      assert.equal(layout.objectPlacements.length, functionalIds.length);
      assert.ok(layout.anchors["idle.center"]);
      assert.ok(layout.anchors["idle.left"]);
      assert.ok(layout.anchors["idle.right"]);
      for (const functionalId of functionalIds) {
        assert.ok(layout.anchors[`${functionalId}.approach`]);
        assert.ok(layout.anchors[`${functionalId}.activity`]);
        assert.ok(layout.routes[`idle.center>${functionalId}.approach`]);
      }
    }
  }
});

test("object definitions provide four data-driven upgrade tiers", async () => {
  const definitions = await importTypeScriptModule("../app/game-definitions.ts");
  for (const object of Object.values(definitions.INTERACTIVE_OBJECT_DEFINITIONS)) {
    assert.deepEqual(
      object.upgradeLevels.map((level) => level.tier),
      ["base", "improved", "advanced", "special"],
    );
    assert.ok(object.primaryAction.activityId);
    assert.match(object.iconSrc, /^\/art\/objects\/.+\.svg$/);
  }
});

test("Home FSM enforces object feedback, route, activity and result order", async () => {
  const runtime = await importTypeScriptModule("../app/home-runtime.ts");
  let state = runtime.DEFAULT_HOME_RUNTIME;
  state = runtime.reduceHomeRuntime(state, {
    type: "SELECT_OBJECT",
    objectId: "food",
  });
  assert.equal(state.mode, "object-menu");
  state = runtime.reduceHomeRuntime(state, {
    type: "CHOOSE_ACTION",
    activityId: "feed",
  });
  assert.equal(state.mode, "reacting");
  state = runtime.reduceHomeRuntime(state, { type: "REACTION_FINISHED" });
  assert.equal(state.mode, "travelling");
  state = runtime.reduceHomeRuntime(state, {
    type: "ROUTE_FINISHED",
    anchorId: "food.approach",
  });
  assert.equal(state.mode, "aligning");
  state = runtime.reduceHomeRuntime(state, { type: "ALIGNED" });
  assert.equal(state.mode, "activity");
  state = runtime.reduceHomeRuntime(state, {
    type: "ACTIVITY_FINISHED",
    resultId: "feed.complete",
  });
  assert.equal(state.mode, "result");
  state = runtime.reduceHomeRuntime(state, { type: "RESULT_CLOSED" });
  assert.equal(state.mode, "idle");
  assert.equal(state.currentAnchorId, "food.approach");
});

test("touch duration recognizer separates tap, hold and hug", async () => {
  const runtime = await importTypeScriptModule("../app/home-runtime.ts");
  assert.equal(runtime.contactKindForDuration(120), "tap");
  assert.equal(runtime.contactKindForDuration(450), "hold");
  assert.equal(runtime.contactKindForDuration(1199), "hold");
  assert.equal(runtime.contactKindForDuration(1200), "hug");
});
