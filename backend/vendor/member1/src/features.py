from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest


TARGET = "label"
RAW_FEATURES = [
    "N", "P", "K", "temperature", "humidity", "ph", "rainfall",
    "wind_speed_2m_ms", "wind_speed_50m_ms", "surface_pressure_kpa",
    "solar_radiation_mj_m2_day", "elevation_m", "latitude", "longitude",
]
METADATA = ["weather_source_year", "weather_source_day", "location_name"]
CORE_FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
LOCATION_FEATURES = ["elevation_m", "latitude", "longitude"]

PHYSICAL_RANGES = {
    "N": (0, None), "P": (0, None), "K": (0, None),
    "temperature": (-30, 60), "humidity": (0, 100), "ph": (0, 14),
    "rainfall": (0, None), "wind_speed_2m_ms": (0, None),
    "wind_speed_50m_ms": (0, None), "surface_pressure_kpa": (50, 110),
    "solar_radiation_mj_m2_day": (0, 50), "elevation_m": (-500, 9000),
    "latitude": (-90, 90), "longitude": (-180, 180),
}

ENGINEERED_DESCRIPTIONS = {
    "npk_total": "Total of the three supplied N, P and K measurements.",
    "n_to_p": "Nitrogen relative to phosphorus; captures nutrient proportion.",
    "n_to_k": "Nitrogen relative to potassium; captures nutrient proportion.",
    "p_to_k": "Phosphorus relative to potassium; captures nutrient proportion.",
    "npk_balance": "Smallest divided by largest N/P/K value; 1 means balanced.",
    "temp_humidity": "Temperature-humidity interaction representing combined atmospheric conditions.",
    "temp_rainfall": "Temperature-rainfall interaction representing combined heat and water conditions.",
    "humidity_rainfall": "Humidity-rainfall interaction representing atmospheric and supplied water.",
    "rainfall_temp_ratio": "Rainfall relative to temperature, a simple water-versus-heat indicator.",
    "wind_speed_difference": "Difference between 50 m and 2 m wind speeds, a wind-shear proxy.",
    "wind_speed_ratio": "50 m wind relative to 2 m wind, another wind-profile indicator.",
    "solar_temperature": "Solar-radiation and temperature interaction.",
    "elevation_temperature": "Elevation and temperature interaction, capturing terrain-climate coupling.",
    "vpd_proxy_kpa": "Vapor-pressure-deficit proxy derived from temperature and relative humidity.",
}


@dataclass
class CleaningResult:
    data: pd.DataFrame
    log: pd.DataFrame


def clean_dataframe(df: pd.DataFrame) -> CleaningResult:
    """Apply only defensible cleaning; do not remove statistical outliers."""
    required = set(RAW_FEATURES + [TARGET])
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"Dataset is missing required columns: {sorted(missing)}")

    cleaned = df.copy()
    records: list[dict] = []

    original_labels = cleaned[TARGET].astype(str)
    cleaned[TARGET] = original_labels.str.strip().str.lower()
    changed = original_labels.ne(cleaned[TARGET])
    for idx in cleaned.index[changed]:
        records.append({
            "row": int(idx) + 2,
            "column": TARGET,
            "action": "normalized_label",
            "old_value": original_labels.loc[idx],
            "new_value": cleaned.loc[idx, TARGET],
            "reason": "Trimmed whitespace and normalized crop label case.",
        })

    duplicate_mask = cleaned.duplicated(keep="first")
    for idx in cleaned.index[duplicate_mask]:
        records.append({
            "row": int(idx) + 2,
            "column": "*",
            "action": "removed_exact_duplicate",
            "old_value": "exact duplicate row",
            "new_value": "",
            "reason": "Exact duplicate adds no independent information.",
        })
    cleaned = cleaned.loc[~duplicate_mask].copy()

    for column, (lower, upper) in PHYSICAL_RANGES.items():
        values = pd.to_numeric(cleaned[column], errors="coerce")
        invalid = values.isna() & cleaned[column].notna()
        if lower is not None:
            invalid |= values < lower
        if upper is not None:
            invalid |= values > upper
        for idx in cleaned.index[invalid]:
            records.append({
                "row": int(idx) + 2,
                "column": column,
                "action": "set_invalid_to_missing",
                "old_value": cleaned.loc[idx, column],
                "new_value": "",
                "reason": f"Outside broad physical range {lower} to {upper}; imputed inside training pipeline.",
            })
        cleaned[column] = values.mask(invalid)

    log_columns = ["row", "column", "action", "old_value", "new_value", "reason"]
    return CleaningResult(cleaned.reset_index(drop=True), pd.DataFrame(records, columns=log_columns))


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Create deterministic row-wise features; no fitted statistics or target data."""
    result = df.copy()
    eps = 1e-6
    nutrients = result[["N", "P", "K"]]
    result["npk_total"] = nutrients.sum(axis=1, min_count=3)
    result["n_to_p"] = result["N"] / (result["P"] + eps)
    result["n_to_k"] = result["N"] / (result["K"] + eps)
    result["p_to_k"] = result["P"] / (result["K"] + eps)
    result["npk_balance"] = nutrients.min(axis=1) / (nutrients.max(axis=1) + eps)
    result["temp_humidity"] = result["temperature"] * result["humidity"]
    result["temp_rainfall"] = result["temperature"] * result["rainfall"]
    result["humidity_rainfall"] = result["humidity"] * result["rainfall"]
    result["rainfall_temp_ratio"] = result["rainfall"] / (result["temperature"] + eps)
    result["wind_speed_difference"] = result["wind_speed_50m_ms"] - result["wind_speed_2m_ms"]
    result["wind_speed_ratio"] = result["wind_speed_50m_ms"] / (result["wind_speed_2m_ms"] + eps)
    result["solar_temperature"] = result["solar_radiation_mj_m2_day"] * result["temperature"]
    result["elevation_temperature"] = result["elevation_m"] * result["temperature"]
    saturation_vapor_pressure = 0.6108 * np.exp(
        17.27 * result["temperature"] / (result["temperature"] + 237.3)
    )
    result["vpd_proxy_kpa"] = saturation_vapor_pressure * (1 - result["humidity"] / 100)
    return result


def model_feature_names(include_location: bool = True) -> list[str]:
    raw = RAW_FEATURES if include_location else [c for c in RAW_FEATURES if c not in LOCATION_FEATURES]
    engineered = list(ENGINEERED_DESCRIPTIONS)
    if not include_location:
        engineered.remove("elevation_temperature")
    return raw + engineered


def outlier_comparison(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    """Flag extremes by four methods without deleting any observation."""
    numeric = df[columns].apply(pd.to_numeric, errors="coerce")
    median_filled = numeric.fillna(numeric.median())

    q1, q3 = numeric.quantile(0.25), numeric.quantile(0.75)
    iqr = q3 - q1
    iqr_flags = ((numeric < q1 - 1.5 * iqr) | (numeric > q3 + 1.5 * iqr)).sum()

    z = (numeric - numeric.mean()) / numeric.std(ddof=0).replace(0, np.nan)
    z_flags = z.abs().gt(3).sum()

    med = numeric.median()
    mad = (numeric - med).abs().median().replace(0, np.nan)
    robust_z = 0.6745 * (numeric - med) / mad
    robust_flags = robust_z.abs().gt(3.5).sum()

    iso = IsolationForest(random_state=42, contamination="auto", n_estimators=200, n_jobs=-1)
    iso_flag = iso.fit_predict(median_filled) == -1

    rows = []
    for column in columns:
        rows.extend([
            {"method": "IQR 1.5x", "column": column, "flagged": int(iqr_flags[column])},
            {"method": "absolute z-score > 3", "column": column, "flagged": int(z_flags[column])},
            {"method": "robust z-score > 3.5", "column": column, "flagged": int(robust_flags[column])},
        ])
    rows.append({"method": "Isolation Forest", "column": "all_features", "flagged": int(iso_flag.sum())})
    return pd.DataFrame(rows)
