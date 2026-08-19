# AgriSphere frontend API contract

No HTTP backend is present in the inspected repository. The existing Member 1 model exposes Python methods through `CropRecommendationEngine`. The backend should wrap them with these endpoints.

## Crop prediction

`POST /api/crop/predict`

Body: the 14 raw model inputs (`N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`, `wind_speed_2m_ms`, `wind_speed_50m_ms`, `surface_pressure_kpa`, `solar_radiation_mj_m2_day`, `elevation_m`, `latitude`, `longitude`).

Response: the existing `engine.explain_prediction(input_data)` result, containing `recommended_crop`, `probability`, `top_crops`, `confidence`, and `explanation.positive_factors` / `negative_factors`.

## Can I grow this crop?

`POST /api/crop/can-grow`

Body: `{ "input_data": { ...14 inputs }, "crop_name": "rice" }`

Response: the existing `engine.can_grow_crop(input_data, crop_name)` result.

## What-if analysis

`POST /api/crop/what-if`

Body: `{ "input_data": { ...14 inputs }, "changes": { "rainfall": { "percent": 20 } } }`

Response: the existing `engine.what_if_analysis(input_data, changes)` result.

## Environmental data

`GET /api/weather?latitude=...&longitude=...`

Return only verified provider data and identify its source/time. Missing soil values must remain missing so the frontend can ask the farmer to enter them.

## Disease detection

`POST /api/disease/predict` as `multipart/form-data` with field `image`.

Expected response: `{ "crop": "tomato", "status": "diseased", "disease": "early_blight", "confidence": 0.94, "symptoms": [] }`. Symptoms must come from the Member 2 backend or a verified knowledge source. The frontend does not fabricate a result while this endpoint is unavailable.
