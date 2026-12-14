from __future__ import annotations

import asyncio
import os
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .schemas import CanGrowRequest, CropRequest, FarmLocation, HealthResponse, PriceRequest, WhatIfRequest
from .services import ModelRegistry, Store, WeatherService, combined_features


ROOT = Path(__file__).resolve().parent
store = Store(Path(os.getenv("AGRISPHERE_DB_PATH", ROOT / "agrisphere.db")))
models = ModelRegistry()
weather_service = WeatherService(models)


@asynccontextmanager
async def lifespan(_: FastAPI):
    await asyncio.to_thread(models.load)
    yield


app = FastAPI(title="AgriSphere API", version="1.0.0", lifespan=lifespan)
origins = [origin.strip() for origin in os.getenv(
    "AGRISPHERE_CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173"
).split(",") if origin.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


def public_error(exc: Exception, fallback: str):
    if isinstance(exc, ValueError):
        return HTTPException(422, str(exc))
    if isinstance(exc, LookupError):
        return HTTPException(409, str(exc))
    if isinstance(exc, RuntimeError):
        return HTTPException(503, str(exc))
    return HTTPException(500, fallback)


@app.get("/api/health", response_model=HealthResponse)
async def health():
    services = models.status()
    return {"status": "ok" if all(services.values()) else "degraded", "services": services}


@app.post("/api/farm/location")
async def save_farm(payload: FarmLocation):
    data = payload.model_dump()
    farm_id = store.save_farm(data)
    try:
        weather = await weather_service.fetch(payload.latitude, payload.longitude)
        store.save_weather(farm_id, weather)
    except (httpx.HTTPError, KeyError, TypeError, ValueError) as exc:
        raise HTTPException(502, "Farm saved, but the weather service is currently unavailable.") from exc
    return {"farm": {"id": farm_id, **data}, "weather": weather}


@app.get("/api/weather")
async def weather(latitude: float = Query(ge=-90, le=90), longitude: float = Query(ge=-180, le=180), farm_id: int | None = Query(default=None, gt=0)):
    try:
        result = await weather_service.fetch(latitude, longitude)
        if farm_id:
            store.save_weather(farm_id, result)
        return result
    except (httpx.HTTPError, KeyError, TypeError, ValueError) as exc:
        raise HTTPException(502, "Weather data is currently unavailable for this location.") from exc


@app.post("/api/crop/predict")
async def crop_predict(payload: CropRequest):
    try:
        features = combined_features(store, payload.farm_id, payload.soil.model_dump())
        result = await asyncio.to_thread(models.explain_crop, features)
        store.save_crop(payload.farm_id, features, result)
        return result
    except Exception as exc:
        raise public_error(exc, "Crop prediction failed.") from exc


@app.post("/api/crop/can-grow")
async def crop_can_grow(payload: CanGrowRequest):
    try:
        features = combined_features(store, payload.farm_id, payload.soil.model_dump())
        return await asyncio.to_thread(models.can_grow, features, payload.crop_name)
    except Exception as exc:
        raise public_error(exc, "Crop suitability check failed.") from exc


@app.post("/api/crop/what-if")
async def crop_what_if(payload: WhatIfRequest):
    try:
        features = combined_features(store, payload.farm_id, payload.soil.model_dump())
        changes = {name: change.model_dump(exclude_none=True) for name, change in payload.changes.items()}
        return await asyncio.to_thread(models.what_if, features, changes)
    except Exception as exc:
        raise public_error(exc, "What-if analysis failed.") from exc


@app.post("/api/crop/price")
async def crop_price(payload: PriceRequest):
    try:
        return await asyncio.to_thread(models.predict_price, payload.model_dump())
    except Exception as exc:
        raise public_error(exc, "Crop price prediction failed.") from exc


@app.post("/api/disease/predict")
async def disease_predict(image: UploadFile = File(...)):
    if image.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(415, "Upload a JPG, PNG, or WebP crop image.")
    content = await image.read(10 * 1024 * 1024 + 1)
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(413, "The image must be 10 MB or smaller.")
    if not content:
        raise HTTPException(422, "The image file is empty.")
    try:
        result = await asyncio.to_thread(models.predict_disease, content)
        store.save_disease(result["predicted_class"], result["confidence"])
        return result
    except Exception as exc:
        raise public_error(exc, "Disease prediction failed.") from exc
