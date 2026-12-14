export type SoilInput = { N: number; P: number; K: number; ph: number };
export type BoundaryPoint = { latitude: number; longitude: number };
export type FarmLocation = {
  latitude: number;
  longitude: number;
  boundary?: BoundaryPoint[];
  area_square_meters?: number;
  area_hectares?: number;
};

export type WeatherResult = {
  source: string;
  observed_at: string;
  location: { latitude: number; longitude: number; elevation_m: number; timezone: string };
  current: {
    temperature_c: number;
    humidity_percent: number;
    precipitation_mm: number;
    rainfall_today_mm: number;
    rainfall_30_day_mm: number;
    wind_speed_2m_ms: number;
    wind_speed_10m_ms: number;
    wind_speed_50m_ms: number;
    wind_50m_source: string;
    surface_pressure_kpa: number;
    solar_radiation_mj_m2_day: number;
    weather_code: number;
  };
  forecast: Array<{
    date: string;
    temperature_min: number;
    temperature_max: number;
    rainfall: number;
    wind_speed_10m_ms: number;
    weather_code: number;
  }>;
  risks: { drought: string; excessive_rainfall: string; extreme_cold: string; overall: string };
  model_performance: {
    evaluation: string;
    models: Array<{ name: string; accuracy_percent: number; source: string }>;
  };
};

export type ShapFactor = {
  feature: string;
  input_value: number;
  shap_contribution: number;
  direction: string;
  explanation: string;
  friendly_explanation?: string;
};

export type PredictionResult = {
  recommended_crop: string;
  probability: number;
  confidence: { level: string; message: string };
  top_crops: Array<{ rank: number; crop: string; probability: number }>;
  explanation: {
    positive_factors: ShapFactor[];
    negative_factors: ShapFactor[];
    disclaimer: string;
  };
  disclaimer: string;
  demo?: boolean;
};

export type DiseaseResult = {
  predicted_class: string;
  crop: string;
  status: "Healthy" | "Diseased";
  disease: string | null;
  confidence: number;
  message: string | null;
  advice: string | null;
  top_predictions: Array<{ class_name: string; probability: number }>;
  disclaimer: string;
};

export type PriceInput = {
  crop: string;
  latitude: number;
  longitude: number;
};

export type PriceResult = {
  crop: string;
  predicted_price: number;
  unit: string;
  model_version: "V7";
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
export const demoMode = import.meta.env.VITE_USE_DEMO_MODE === "true";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.detail || "AgriSphere could not complete this request.");
  }
  return response.json() as Promise<T>;
}

export async function saveFarmLocation(input: FarmLocation) {
  return request<{ farm: FarmLocation & { id: number }; weather: WeatherResult }>("/api/farm/location", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function getWeather(latitude: number, longitude: number, farmId?: number) {
  const params = new URLSearchParams({ latitude: String(latitude), longitude: String(longitude) });
  if (farmId) params.set("farm_id", String(farmId));
  return request<WeatherResult>(`/api/weather?${params}`);
}

export async function predictCrop(farmId: number, soil: SoilInput): Promise<PredictionResult> {
  return request<PredictionResult>("/api/crop/predict", {
    method: "POST",
    body: JSON.stringify({ farm_id: farmId, soil }),
  });
}

export async function canGrowCrop(farmId: number, soil: SoilInput, cropName: string) {
  return request<any>("/api/crop/can-grow", {
    method: "POST",
    body: JSON.stringify({ farm_id: farmId, soil, crop_name: cropName }),
  });
}

export async function whatIfAnalysis(farmId: number, soil: SoilInput, changes: object) {
  return request<any>("/api/crop/what-if", {
    method: "POST",
    body: JSON.stringify({ farm_id: farmId, soil, changes }),
  });
}

export async function predictPrice(input: PriceInput): Promise<PriceResult> {
  return request<PriceResult>("/api/crop/price", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function detectDisease(file: File): Promise<DiseaseResult> {
  const body = new FormData();
  body.append("image", file);
  const response = await fetch(`${API_BASE_URL}/api/disease/predict`, { method: "POST", body });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.detail || "We couldn't analyze this image. Please try a clearer crop photo.");
  }
  return response.json() as Promise<DiseaseResult>;
}
