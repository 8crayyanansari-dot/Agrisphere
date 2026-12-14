import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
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

  for (const path of ["/farm-location", "/recommend", "/disease", "/weather", "/dashboard", "/team", "/about"]) {
    assert.match(app, new RegExp(path.replace("/", "\\/")));
  }
  for (const endpoint of ["farm/location", "crop/predict", "crop/can-grow", "crop/what-if", "crop/price", "disease/predict", "weather"]) {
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

test("keeps manual soil entry and maps the required soil types internally", async () => {
  const app = await readFile(new URL("../app/AgriSphereApp.tsx", import.meta.url), "utf8");
  for (const mapping of [
    '"Alluvial": { N: 230, P: 60, K: 250, ph: 7.2 }',
    '"Black": { N: 300, P: 25, K: 400, ph: 7.8 }',
    '"Red & Yellow": { N: 200, P: 20, K: 250, ph: 6.2 }',
    '"Laterite": { N: 210, P: 15, K: 120, ph: 5.5 }',
    '"Arid/Desert": { N: 100, P: 20, K: 150, ph: 8.0 }',
    '"Forest & Mountain": { N: 250, P: 30, K: 200, ph: 6.0 }',
    '"Saline & Alkaline": { N: 150, P: 25, K: 300, ph: 8.5 }',
    '"Peaty & Marshy": { N: 400, P: 40, K: 150, ph: 5.5 }',
  ]) assert.match(app, new RegExp(mapping.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(app, /Enter Soil Values Manually/);
  assert.match(app, /Select Soil Type/);
  assert.match(app, /soilInputMode === "type" \? soilTypes\[soilType\]/);
});

test("shows Member 3 overall risk and recorded model accuracies", async () => {
  const [app, services, performance] = await Promise.all([
    readFile(new URL("../app/AgriSphereApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../backend/services.py", import.meta.url), "utf8"),
    readFile(new URL("../backend/vendor/member3/model_performance.json", import.meta.url), "utf8").then(JSON.parse),
  ]);
  assert.match(app, /Overall Risk:/);
  assert.match(app, /weather\.risks\.overall/);
  assert.match(app, /Model Accuracy/);
  assert.match(services, /model_performance\.json/);
  assert.deepEqual(performance.models.map(({ name, accuracy_percent }) => [name, accuracy_percent]), [
    ["Drought", 99.87], ["Excess rainfall", 99.97], ["Extreme cold", 100],
  ]);
});

test("adds the requested Team route, hierarchy and member photos", async () => {
  const app = await readFile(new URL("../app/AgriSphereApp.tsx", import.meta.url), "utf8");
  for (const text of ["Mentor", "Danish Sir", "Member 1", "Mudassir Ansari", "Member 2", "Atharva Samble", "Member 3", "Umar Ansari", "Member 4", "Rayyan Ansari"]) assert.match(app, new RegExp(text));
  for (const photo of ["mudassir-ansari.png", "atharva-samble.jpeg", "umar-ansari.jpeg", "rayyan-ansari.jpeg"]) {
    assert.match(app, new RegExp(photo));
    assert.ok((await readFile(new URL(`../public/team/${photo}`, import.meta.url))).length > 0);
  }
  assert.match(app, /<Route path="\/team" element={<TeamPage \/>} \/>/);
  assert.match(app, /anonymous-profile/);
  assert.match(app, /team-split/);
  assert.match(app, /team-merge/);
});

test("keeps price prediction inside a successful crop recommendation", async () => {
  const [app, api, services, predictor, model, metadata] = await Promise.all([
    readFile(new URL("../app/AgriSphereApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/lib/api.ts", import.meta.url), "utf8"),
    readFile(new URL("../backend/services.py", import.meta.url), "utf8"),
    readFile(new URL("../backend/vendor/member4/src/predict_v7.py", import.meta.url), "utf8"),
    stat(new URL("../backend/vendor/member4/models/v7/price_model_v7.cbm", import.meta.url)),
    stat(new URL("../backend/vendor/member4/models/v7/v7_model_info.pkl", import.meta.url)),
  ]);
  assert.match(app, /step === 3 && result && <ResultSection/);
  assert.match(app, /Predict Crop Price/);
  assert.match(app, /<PricePrediction crop={result\.recommended_crop} location={location}/);
  assert.match(app, /predictPrice\({ crop, latitude: location\.latitude, longitude: location\.longitude }\)/);
  assert.doesNotMatch(app, /priceFields|modal_price|rolling_mean_14/);
  assert.doesNotMatch(app, /<Route path="\/price"/);
  assert.match(api, /\/api\/crop\/price/);
  assert.match(api, /latitude: number;\s+longitude: number;/);
  assert.match(services, /from \.vendor\.member4\.src\.predict_v7 import predict_v7/);
  assert.doesNotMatch(services, /best_price_model_v6_final_native|price_model_v6/);
  assert.match(predictor, /"Latitude": latitude[\s\S]+"Longitude": longitude[\s\S]+"Crop": str\(crop\)\.strip\(\)/);
  assert.ok(model.size > 1_000_000);
  assert.ok(metadata.size > 0);
});

test("adds English-default Hindi support without changing functional select values", async () => {
  const [app, i18n] = await Promise.all([
    readFile(new URL("../app/AgriSphereApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/lib/i18n.ts", import.meta.url), "utf8"),
  ]);
  assert.match(app, /useState<Language>\("en"\)/);
  assert.match(app, /<option value="en">English<\/option><option value="hi">हिंदी<\/option>/);
  assert.match(app, /usePageLanguage\(language\)/);
  assert.match(app, /<option key={name} value={name}>{name}<\/option>/);
  assert.match(i18n, /"Crop Recommendation": "फसल सुझाव"/);
  assert.match(i18n, /"Disease Detection": "रोग पहचान"/);
  assert.match(i18n, /MutationObserver/);
});
