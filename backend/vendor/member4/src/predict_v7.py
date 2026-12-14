from pathlib import Path

import pandas as pd
from catboost import CatBoostRegressor


BASE = Path(__file__).resolve().parent.parent
MODEL_FILE = BASE / "models" / "v7" / "price_model_v7.cbm"

model = CatBoostRegressor()
model.load_model(str(MODEL_FILE))


def predict_v7(latitude, longitude, crop):
    latitude = float(latitude)
    longitude = float(longitude)

    if not -90 <= latitude <= 90:
        raise ValueError("Invalid latitude")
    if not -180 <= longitude <= 180:
        raise ValueError("Invalid longitude")
    if not crop or not str(crop).strip():
        raise ValueError("Crop is required")

    input_data = pd.DataFrame([{
        "Latitude": latitude,
        "Longitude": longitude,
        "Crop": str(crop).strip(),
    }])
    return round(max(0, float(model.predict(input_data)[0])), 2)
