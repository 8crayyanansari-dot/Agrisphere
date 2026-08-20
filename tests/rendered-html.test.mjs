import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the AgriSphere application shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /AgriSphere — Intelligence for Every Acre/);
  assert.match(html, /aria-label="Loading AgriSphere"/);
  assert.match(html, /AI crop recommendation and explainable agricultural intelligence/);
  assert.match(html, /\/favicon\.svg/);
});

test("keeps the real API workflow, Google farm map and required routes wired", async () => {
  const [app, api, map] = await Promise.all([
    readFile(new URL("../app/AgriSphereApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/lib/api.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/components/FarmMap.tsx", import.meta.url), "utf8"),
  ]);

  for (const path of ["/farm-location", "/recommend", "/disease", "/weather", "/dashboard", "/about"]) {
    assert.match(app, new RegExp(path.replace("/", "\\/")));
  }
  for (const endpoint of ["farm/location", "crop/predict", "crop/can-grow", "crop/what-if", "disease/predict", "weather"]) {
    assert.match(api, new RegExp(endpoint.replace("/", "\\/")));
  }
  assert.match(api, /VITE_USE_DEMO_MODE/);
  assert.doesNotMatch(api, /VITE_USE_DEMO_MODE\s*\?\?\s*["']true["']/);
  assert.match(map, /VITE_GOOGLE_MAPS_API_KEY/);
  assert.match(map, /maps\.googleapis\.com\/maps\/api\/js/);
  assert.match(map, /callback=agrisphereGoogleMapsReady/);
  assert.match(map, /typeof window\.google\?\.maps\?\.Map === "function"/);
  assert.match(map, /geometry\.spherical\.computeArea/);
  assert.doesNotMatch(map, /leaflet/i);
});
