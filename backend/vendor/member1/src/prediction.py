from __future__ import annotations

from dataclasses import dataclass
from math import log
from typing import Any

import numpy as np
import pandas as pd

from .features import RAW_FEATURES, engineer_features


def _normalise_shap(values: Any, n_samples: int, n_features: int, n_classes: int) -> np.ndarray:
    """Return SHAP values as [sample, feature, class] across SHAP versions."""
    if isinstance(values, list):
        return np.stack(values, axis=-1)
    arr = np.asarray(values)
    if arr.ndim == 2:
        return arr[:, :, None]
    if arr.shape == (n_samples, n_features, n_classes):
        return arr
    if arr.shape == (n_classes, n_samples, n_features):
        return np.moveaxis(arr, 0, -1)
    raise ValueError(f"Unexpected SHAP shape: {arr.shape}")


@dataclass
class CropRecommendationEngine:
    model: Any
    probability_model: Any
    label_encoder: Any
    feature_names: list[str]
    confidence_thresholds: dict[str, float]
    metadata: dict[str, Any]

    def _frame(self, input_data: dict[str, Any] | pd.DataFrame) -> pd.DataFrame:
        frame = input_data.copy() if isinstance(input_data, pd.DataFrame) else pd.DataFrame([input_data])
        missing = [column for column in RAW_FEATURES if column not in frame.columns]
        if missing:
            raise ValueError(f"Missing required input fields: {missing}")
        frame = engineer_features(frame)
        return frame[self.feature_names]

    def _probabilities(self, input_data: dict[str, Any] | pd.DataFrame) -> np.ndarray:
        return self.probability_model.predict_proba(self._frame(input_data))

    def _confidence(self, probabilities: np.ndarray) -> dict[str, Any]:
        ordered = np.sort(probabilities)[::-1]
        margin = float(ordered[0] - ordered[1])
        nonzero = probabilities[probabilities > 0]
        entropy = float(-(nonzero * np.log(nonzero)).sum() / log(len(probabilities)))
        if (
            margin <= self.confidence_thresholds["margin_q25"]
            or entropy >= self.confidence_thresholds["entropy_q75"]
        ):
            level = "low"
        elif (
            margin >= self.confidence_thresholds["margin_q75"]
            and entropy <= self.confidence_thresholds["entropy_q25"]
        ):
            level = "high"
        else:
            level = "moderate"
        message = (
            "Model confidence is low; collect additional soil/weather information and seek local agronomic advice."
            if level == "low" else "Confidence is relative to this model and is not a guarantee of crop success."
        )
        return {"level": level, "top1_top2_margin": margin, "normalized_entropy": entropy, "message": message}

    def predict_top_crops(self, input_data: dict[str, Any], top_n: int = 5) -> list[dict[str, Any]]:
        probabilities = self._probabilities(input_data)[0]
        order = np.argsort(probabilities)[::-1][:top_n]
        classes = self.label_encoder.inverse_transform(order)
        return [
            {"rank": rank, "crop": str(crop), "probability": float(probabilities[index])}
            for rank, (index, crop) in enumerate(zip(order, classes), start=1)
        ]

    def predict_crop(self, input_data: dict[str, Any]) -> dict[str, Any]:
        probabilities = self._probabilities(input_data)[0]
        top = self.predict_top_crops(input_data, top_n=5)
        return {
            "recommended_crop": top[0]["crop"],
            "probability": top[0]["probability"],
            "top_crops": top,
            "confidence": self._confidence(probabilities),
            "disclaimer": "Decision support only: model probability is not real-world agricultural certainty.",
        }

    def _class_contributions(self, input_data: dict[str, Any], class_index: int) -> list[dict[str, Any]]:
        import shap

        frame = self._frame(input_data)
        transformed = self.model.named_steps["imputer"].transform(frame)
        estimator = self.model.named_steps["model"]
        explainer = shap.TreeExplainer(estimator)
        raw = explainer.shap_values(transformed)
        values = _normalise_shap(
            raw,
            n_samples=len(frame),
            n_features=len(self.feature_names),
            n_classes=len(self.label_encoder.classes_),
        )[0, :, class_index]
        row = frame.iloc[0]
        return [
            {
                "feature": feature,
                "input_value": None if pd.isna(row[feature]) else float(row[feature]),
                "shap_contribution": float(value),
                "direction": "supports" if value > 0 else "opposes" if value < 0 else "neutral",
            }
            for feature, value in zip(self.feature_names, values)
        ]

    def explain_crop_recommendation(self, input_data: dict[str, Any], crop_name: str) -> dict[str, Any]:
        crop = crop_name.strip().lower()
        classes = self.label_encoder.classes_.tolist()
        if crop not in classes:
            raise ValueError(f"Unknown crop '{crop_name}'. Available crops: {classes}")
        class_index = classes.index(crop)
        probabilities = self._probabilities(input_data)[0]
        contributions = self._class_contributions(input_data, class_index)
        positives = sorted(
            (item for item in contributions if item["shap_contribution"] > 0),
            key=lambda item: item["shap_contribution"], reverse=True,
        )[:5]
        negatives = sorted(
            (item for item in contributions if item["shap_contribution"] < 0),
            key=lambda item: item["shap_contribution"],
        )[:5]
        for item in positives + negatives:
            displayed_value = "missing (training-median imputed)" if item["input_value"] is None else f"{item['input_value']:.3g}"
            item["explanation"] = (
                f"{item['feature'].replace('_', ' ')}={displayed_value} "
                f"{item['direction']} {crop} by {abs(item['shap_contribution']):.4f} model-output units."
            )
        return {
            "crop": crop,
            "probability": float(probabilities[class_index]),
            "positive_factors": positives,
            "negative_factors": negatives,
            "disclaimer": "SHAP describes this model's behavior; it does not establish agricultural causation.",
        }

    def explain_prediction(self, input_data: dict[str, Any]) -> dict[str, Any]:
        prediction = self.predict_crop(input_data)
        return prediction | {
            "explanation": self.explain_crop_recommendation(input_data, prediction["recommended_crop"])
        }

    def can_grow_crop(self, input_data: dict[str, Any], crop_name: str) -> dict[str, Any]:
        crop = crop_name.strip().lower()
        ranking = self.predict_top_crops(input_data, top_n=len(self.label_encoder.classes_))
        selected = next((item for item in ranking if item["crop"] == crop), None)
        if selected is None:
            raise ValueError(f"Unknown crop '{crop_name}'.")
        if selected["rank"] == 1:
            recommendation = "top_model_recommendation"
        elif selected["rank"] <= 5:
            recommendation = "top_five_model_alternative"
        else:
            recommendation = "not_in_top_five_model_recommendations"
        probabilities = self._probabilities(input_data)[0]
        return {
            "crop": crop,
            "suitability_probability": selected["probability"],
            "rank": selected["rank"],
            "recommendation": recommendation,
            "confidence": self._confidence(probabilities),
            "explanation": self.explain_crop_recommendation(input_data, crop),
            "disclaimer": "This is model-based decision support, not proof that the crop will succeed.",
        }

    def what_if_analysis(
        self,
        input_data: dict[str, Any],
        changes: dict[str, dict[str, float]] | None = None,
    ) -> dict[str, Any]:
        changes = changes or {"rainfall": {"percent": 20.0}, "N": {"percent": 10.0}}
        modified = dict(input_data)
        applied = {}
        for feature, change in changes.items():
            if feature not in modified:
                raise ValueError(f"Cannot change missing field '{feature}'.")
            original = float(modified[feature])
            if "percent" in change:
                new_value = original * (1 + float(change["percent"]) / 100)
            elif "absolute" in change:
                new_value = original + float(change["absolute"])
            else:
                raise ValueError("Each change needs 'percent' or 'absolute'.")
            modified[feature] = new_value
            applied[feature] = {"original": original, "modified": new_value}

        original_result = self.predict_crop(input_data)
        modified_result = self.predict_crop(modified)
        original_probs = {x["crop"]: x["probability"] for x in original_result["top_crops"]}
        modified_probs = {x["crop"]: x["probability"] for x in modified_result["top_crops"]}
        crops = sorted(set(original_probs) | set(modified_probs))
        return {
            "changes": applied,
            "original": original_result,
            "modified": modified_result,
            "top_probability_changes": {
                crop: modified_probs.get(crop, 0.0) - original_probs.get(crop, 0.0)
                for crop in crops
            },
        }

    def sensitivity_analysis(self, input_data: dict[str, Any]) -> list[dict[str, Any]]:
        scenarios = [
            ("rainfall_minus_10pct", {"rainfall": {"percent": -10}}),
            ("rainfall_plus_10pct", {"rainfall": {"percent": 10}}),
            ("temperature_minus_2c", {"temperature": {"absolute": -2}}),
            ("temperature_plus_2c", {"temperature": {"absolute": 2}}),
            ("humidity_minus_5pct", {"humidity": {"absolute": -5}}),
            ("humidity_plus_5pct", {"humidity": {"absolute": 5}}),
        ]
        for nutrient in ("N", "P", "K"):
            scenarios.extend([
                (f"{nutrient}_minus_10pct", {nutrient: {"percent": -10}}),
                (f"{nutrient}_plus_10pct", {nutrient: {"percent": 10}}),
            ])
        base = self.predict_crop(input_data)
        rows = []
        for name, changes in scenarios:
            result = self.what_if_analysis(input_data, changes)["modified"]
            rows.append({
                "scenario": name,
                "base_crop": base["recommended_crop"],
                "scenario_crop": result["recommended_crop"],
                "crop_changed": base["recommended_crop"] != result["recommended_crop"],
                "base_probability": base["probability"],
                "scenario_probability": result["probability"],
            })
        return rows


def load_engine(path: str) -> CropRecommendationEngine:
    import joblib
    return joblib.load(path)
