from __future__ import annotations

import io
import json
import math
import os
import sqlite3
import sys
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
import joblib
import numpy as np
import pandas as pd
from PIL import Image, UnidentifiedImageError


ROOT = Path(__file__).resolve().parent
VENDOR = ROOT / "vendor"
MEMBER1 = VENDOR / "member1"
MEMBER4 = VENDOR / "member4"
sys.path.insert(0, str(MEMBER1))

WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
CMA_URL = "https://api.open-meteo.com/v1/cma"
RISK_FEATURES = [
    "Temperature_Avg_C", "Temperature_Min_C", "Temperature_Max_C",
    "Rainfall_mm", "Humidity_Percent", "Wind_Speed_kmph",
    "Rainy_Days_7", "Dry_Days_7", "Rainy_Days_30", "Dry_Days_30",
    "Rainfall_7_Day_mm", "Rainfall_30_Day_mm",
]

FRIENDLY_FEATURES = {
    "N": "soil nitrogen", "P": "soil phosphorus", "K": "soil potassium",
    "ph": "soil pH", "temperature": "temperature", "humidity": "humidity",
    "rainfall": "recent rainfall", "rainfall_temp_ratio": "rainfall relative to temperature",
    "humidity_rainfall": "combined humidity and rainfall",
    "npk_total": "total N, P and K", "npk_balance": "overall N-P-K balance",
    "wind_speed_2m_ms": "near-surface wind", "wind_speed_50m_ms": "higher-level wind",
    "surface_pressure_kpa": "surface pressure", "solar_radiation_mj_m2_day": "solar radiation",
    "elevation_m": "farm elevation", "elevation_temperature": "elevation and temperature together",
    "vpd_proxy_kpa": "estimated atmospheric dryness",
}


class Store:
    def __init__(self, path: Path):
        self.path = path
        self._init()

    def connect(self):
        connection = sqlite3.connect(self.path)
        connection.row_factory = sqlite3.Row
        return connection

    def _init(self):
        with self.connect() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS farms (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    latitude REAL NOT NULL,
                    longitude REAL NOT NULL,
                    boundary_json TEXT NOT NULL DEFAULT '[]',
                    area_square_meters REAL,
                    area_hectares REAL,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS weather_records (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    farm_id INTEGER NOT NULL,
                    payload_json TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY(farm_id) REFERENCES farms(id)
                );
                CREATE TABLE IF NOT EXISTS crop_predictions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    farm_id INTEGER NOT NULL,
                    request_json TEXT NOT NULL,
                    result_json TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS disease_predictions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    predicted_class TEXT NOT NULL,
                    confidence REAL NOT NULL,
                    created_at TEXT NOT NULL
                );
            """)

    def save_farm(self, payload: dict[str, Any]) -> int:
        now = datetime.now(timezone.utc).isoformat()
        with self.connect() as db:
            cursor = db.execute(
                "INSERT INTO farms(latitude, longitude, boundary_json, area_square_meters, area_hectares, created_at) VALUES(?,?,?,?,?,?)",
                (payload["latitude"], payload["longitude"], json.dumps(payload.get("boundary", [])),
                 payload.get("area_square_meters"), payload.get("area_hectares"), now),
            )
            return int(cursor.lastrowid)

    def save_weather(self, farm_id: int, payload: dict[str, Any]):
        with self.connect() as db:
            db.execute(
                "INSERT INTO weather_records(farm_id, payload_json, created_at) VALUES(?,?,?)",
                (farm_id, json.dumps(payload), datetime.now(timezone.utc).isoformat()),
            )

    def latest_weather(self, farm_id: int) -> dict[str, Any] | None:
        with self.connect() as db:
            row = db.execute(
                "SELECT payload_json FROM weather_records WHERE farm_id=? ORDER BY id DESC LIMIT 1", (farm_id,)
            ).fetchone()
        return json.loads(row["payload_json"]) if row else None

    def save_crop(self, farm_id: int, request: dict[str, Any], result: dict[str, Any]):
        with self.connect() as db:
            db.execute(
                "INSERT INTO crop_predictions(farm_id, request_json, result_json, created_at) VALUES(?,?,?,?)",
                (farm_id, json.dumps(request), json.dumps(result), datetime.now(timezone.utc).isoformat()),
            )

    def save_disease(self, predicted_class: str, confidence: float):
        with self.connect() as db:
            db.execute(
                "INSERT INTO disease_predictions(predicted_class, confidence, created_at) VALUES(?,?,?)",
                (predicted_class, confidence, datetime.now(timezone.utc).isoformat()),
            )


class ModelRegistry:
    def __init__(self):
        self.crop = None
        self.disease = None
        self.price = None
        self.risks: dict[str, Any] = {}
        self.class_names: list[str] = []
        self.disease_responses: dict[str, Any] = {}
        self.risk_performance: dict[str, Any] = {}
        self.errors: dict[str, str] = {}
        self.crop_lock = threading.Lock()
        self.disease_lock = threading.Lock()
        self.price_lock = threading.Lock()

    def load(self):
        try:
            self.crop = joblib.load(MEMBER1 / "models/crop_recommendation_model.pkl")
        except Exception as exc:
            self.errors["member1_crop_model"] = str(exc)

        try:
            for name in ("drought", "rainfall", "extreme_cold"):
                self.risks[name] = joblib.load(VENDOR / "member3" / f"{name}_model.pkl")
            self.risk_performance = json.loads((VENDOR / "member3/model_performance.json").read_text())
        except Exception as exc:
            self.risks = {}
            self.errors["member3_risk_models"] = str(exc)

        try:
            os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
            import tensorflow as tf
            self.disease = tf.keras.models.load_model(VENDOR / "member2/agrisphere_mobilenetv2.keras")
            self.class_names = json.loads((VENDOR / "member2/class_names.json").read_text())
            self.disease_responses = json.loads((VENDOR / "member2/agrisphere_disease_responses.json").read_text())
        except Exception as exc:
            self.errors["member2_disease_model"] = str(exc)

        try:
            from .vendor.member4.src.predict_v7 import predict_v7
            self.price = predict_v7
        except Exception as exc:
            self.price = None
            self.errors["member4_price_model"] = str(exc)

    def status(self) -> dict[str, bool]:
        return {
            "member1_crop_model": self.crop is not None,
            "member2_disease_model": self.disease is not None,
            "member3_risk_models": len(self.risks) == 3,
            "member4_price_model": self.price is not None,
            "weather_service": True,
        }

    def explain_crop(self, features: dict[str, Any]) -> dict[str, Any]:
        if self.crop is None:
            raise RuntimeError("Crop model is unavailable.")
        with self.crop_lock:
            result = self.crop.explain_prediction(features)
        explanation = result["explanation"]
        crop = result["recommended_crop"].title()
        for factor in explanation["positive_factors"] + explanation["negative_factors"]:
            name = FRIENDLY_FEATURES.get(factor["feature"], factor["feature"].replace("_", " "))
            action = "supported" if factor["direction"] == "supports" else "reduced"
            factor["friendly_explanation"] = f"Your {name} {action} the model's preference for {crop}."
        return result

    def can_grow(self, features: dict[str, Any], crop_name: str) -> dict[str, Any]:
        if self.crop is None:
            raise RuntimeError("Crop model is unavailable.")
        with self.crop_lock:
            return self.crop.can_grow_crop(features, crop_name)

    def what_if(self, features: dict[str, Any], changes: dict[str, dict[str, float]]) -> dict[str, Any]:
        if self.crop is None:
            raise RuntimeError("Crop model is unavailable.")
        with self.crop_lock:
            return self.crop.what_if_analysis(features, changes)

    def predict_risks(self, features: dict[str, Any]) -> dict[str, Any]:
        if len(self.risks) != 3:
            raise RuntimeError("Weather-risk models are unavailable.")
        frame = pd.DataFrame([features])[RISK_FEATURES]
        outputs = {
            "drought": str(self.risks["drought"].predict(frame)[0]),
            "excessive_rainfall": str(self.risks["rainfall"].predict(frame)[0]),
            "extreme_cold": str(self.risks["extreme_cold"].predict(frame)[0]),
        }
        levels = {"Low": 0, "Medium": 1, "High": 2}
        outputs["overall"] = max(outputs.values(), key=lambda value: levels.get(value, -1))
        return outputs

    def predict_disease(self, content: bytes) -> dict[str, Any]:
        if self.disease is None:
            raise RuntimeError("Disease model is unavailable.")
        try:
            image = Image.open(io.BytesIO(content)).convert("RGB").resize((224, 224))
        except (UnidentifiedImageError, OSError) as exc:
            raise ValueError("The uploaded file is not a valid image.") from exc
        batch = np.expand_dims(np.asarray(image, dtype=np.float32), axis=0)
        with self.disease_lock:
            probabilities = self.disease.predict(batch, verbose=0)[0]
        order = np.argsort(probabilities)[::-1][:3]
        predicted_class = self.class_names[int(order[0])]
        crop, detail = predicted_class.split("_", 1)
        healthy = detail == "Healthy"
        response = self.disease_responses.get(predicted_class, {})
        return {
            "predicted_class": predicted_class,
            "crop": crop,
            "status": "Healthy" if healthy else "Diseased",
            "disease": None if healthy else detail.replace("_", " "),
            "confidence": float(probabilities[order[0]]),
            "message": response.get("message"),
            "advice": response.get("advice"),
            "top_predictions": [
                {"class_name": self.class_names[int(index)], "probability": float(probabilities[index])}
                for index in order
            ],
            "disclaimer": "Image-model decision support only; seek local agricultural advice before treatment.",
        }

    def predict_price(self, values: dict[str, Any]) -> dict[str, Any]:
        if self.price is None:
            raise RuntimeError("Crop price model is unavailable.")
        with self.price_lock:
            predicted = self.price(values["latitude"], values["longitude"], values["crop"])
        return {
            "crop": values["crop"],
            "predicted_price": predicted,
            "unit": "₹/Quintal",
            "model_version": "V7",
        }


class WeatherService:
    def __init__(self, models: ModelRegistry):
        self.models = models

    async def fetch(self, latitude: float, longitude: float) -> dict[str, Any]:
        params = {
            "latitude": latitude, "longitude": longitude,
            "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,surface_pressure,weather_code",
            "daily": "weather_code,temperature_2m_max,temperature_2m_min,temperature_2m_mean,precipitation_sum,shortwave_radiation_sum,wind_speed_10m_max",
            "past_days": 30, "forecast_days": 7, "timezone": "auto", "wind_speed_unit": "ms",
        }
        async with httpx.AsyncClient(timeout=25) as client:
            response = await client.get(WEATHER_URL, params=params)
            response.raise_for_status()
            data = response.json()
            wind_50m, wind_source = await self._wind_50m(client, latitude, longitude, data["current"]["wind_speed_10m"])
        return self._prepare(data, latitude, longitude, wind_50m, wind_source)

    async def _wind_50m(self, client: httpx.AsyncClient, latitude: float, longitude: float, wind_10m: float):
        try:
            response = await client.get(CMA_URL, params={
                "latitude": latitude, "longitude": longitude, "hourly": "wind_speed_50m",
                "forecast_days": 2, "timezone": "auto", "wind_speed_unit": "ms",
            })
            response.raise_for_status()
            data = response.json()["hourly"]
            target = datetime.now().replace(minute=0, second=0, microsecond=0).isoformat(timespec="minutes")
            index = min(range(len(data["time"])), key=lambda i: abs(datetime.fromisoformat(data["time"][i]).timestamp() - datetime.fromisoformat(target).timestamp()))
            return float(data["wind_speed_50m"][index]), "Open-Meteo CMA"
        except Exception:
            return float(wind_10m) * math.pow(50 / 10, 0.143), "power-law estimate from 10 m wind"

    def _prepare(self, data: dict[str, Any], latitude: float, longitude: float, wind_50m: float, wind_source: str):
        current, daily = data["current"], data["daily"]
        today = current["time"][:10]
        today_index = daily["time"].index(today) if today in daily["time"] else 30
        start_30 = max(0, today_index - 29)
        start_7 = max(0, today_index - 6)
        rain_30 = [float(value or 0) for value in daily["precipitation_sum"][start_30:today_index + 1]]
        rain_7 = [float(value or 0) for value in daily["precipitation_sum"][start_7:today_index + 1]]
        rainy_30 = sum(value > 0.1 for value in rain_30)
        rainy_7 = sum(value > 0.1 for value in rain_7)
        wind_10m = float(current["wind_speed_10m"])
        wind_2m = wind_10m * math.pow(2 / 10, 0.143)
        risk_features = {
            "Temperature_Avg_C": float(daily["temperature_2m_mean"][today_index]),
            "Temperature_Min_C": float(daily["temperature_2m_min"][today_index]),
            "Temperature_Max_C": float(daily["temperature_2m_max"][today_index]),
            "Rainfall_mm": float(daily["precipitation_sum"][today_index] or 0),
            "Humidity_Percent": float(current["relative_humidity_2m"]),
            "Wind_Speed_kmph": wind_10m * 3.6,
            "Rainy_Days_7": rainy_7, "Dry_Days_7": len(rain_7) - rainy_7,
            "Rainy_Days_30": rainy_30, "Dry_Days_30": len(rain_30) - rainy_30,
            "Rainfall_7_Day_mm": sum(rain_7), "Rainfall_30_Day_mm": sum(rain_30),
        }
        crop_features = {
            "temperature": float(current["temperature_2m"]),
            "humidity": float(current["relative_humidity_2m"]),
            "rainfall": sum(rain_30),
            "wind_speed_2m_ms": wind_2m,
            "wind_speed_50m_ms": wind_50m,
            "surface_pressure_kpa": float(current["surface_pressure"]) / 10,
            "solar_radiation_mj_m2_day": float(daily["shortwave_radiation_sum"][today_index] or 0),
            "elevation_m": float(data.get("elevation") or 0),
            "latitude": latitude, "longitude": longitude,
        }
        forecast = [
            {
                "date": daily["time"][i], "temperature_min": daily["temperature_2m_min"][i],
                "temperature_max": daily["temperature_2m_max"][i], "rainfall": daily["precipitation_sum"][i],
                "wind_speed_10m_ms": daily["wind_speed_10m_max"][i], "weather_code": daily["weather_code"][i],
            }
            for i in range(today_index, min(today_index + 7, len(daily["time"])))
        ]
        return {
            "source": "Open-Meteo", "observed_at": current["time"],
            "location": {"latitude": latitude, "longitude": longitude, "elevation_m": crop_features["elevation_m"], "timezone": data.get("timezone")},
            "current": {
                "temperature_c": crop_features["temperature"], "humidity_percent": crop_features["humidity"],
                "precipitation_mm": float(current["precipitation"] or 0), "rainfall_today_mm": risk_features["Rainfall_mm"],
                "rainfall_30_day_mm": risk_features["Rainfall_30_Day_mm"], "wind_speed_2m_ms": wind_2m,
                "wind_speed_10m_ms": wind_10m, "wind_speed_50m_ms": wind_50m, "wind_50m_source": wind_source,
                "surface_pressure_kpa": crop_features["surface_pressure_kpa"],
                "solar_radiation_mj_m2_day": crop_features["solar_radiation_mj_m2_day"], "weather_code": current["weather_code"],
            },
            "forecast": forecast, "risk_features": risk_features,
            "risks": self.models.predict_risks(risk_features), "model_performance": self.models.risk_performance,
            "crop_features": crop_features,
        }


def combined_features(store: Store, farm_id: int, soil: dict[str, float]) -> dict[str, Any]:
    weather = store.latest_weather(farm_id)
    if not weather:
        raise LookupError("No weather record exists for this farm. Fetch weather first.")
    return soil | weather["crop_features"]
