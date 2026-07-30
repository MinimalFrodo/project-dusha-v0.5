import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("Netlify build output contains the SPA shell and critical public assets", async () => {
  await access("dist-netlify/index.html");
  await access("dist-netlify/sw.js");
  await access("dist-netlify/manifest.webmanifest");
  await access("dist-netlify/art/room-desktop.webp");
  await access("dist-netlify/art/objects/food.svg");

  const html = await readFile("dist-netlify/index.html", "utf8");
  assert.match(html, /<div id="root"><\/div>/);
  assert.match(html, /assets\/index-[^"]+\.js/);
});

test("Netlify config defines build, publish, SPA fallback and cache policy", async () => {
  const config = await readFile("netlify.toml", "utf8");
  assert.match(config, /command = "npm run build:netlify"/);
  assert.match(config, /publish = "dist-netlify"/);
  assert.match(config, /from = "\/\*"/);
  assert.match(config, /to = "\/index\.html"/);
  assert.match(config, /status = 200/);
  assert.match(config, /max-age=0, must-revalidate/);
  assert.match(config, /max-age=31536000, immutable/);
});

test("example environment contains only public client variable names", async () => {
  const example = await readFile(".env.example", "utf8");
  assert.match(example, /^VITE_SUPABASE_URL=/m);
  assert.match(example, /^VITE_SUPABASE_ANON_KEY=/m);
  assert.doesNotMatch(example, /^VITE_.*SERVICE_ROLE/m);
});
