import { samplePrediction, sampleWeather } from "./demo";

export type FarmInput = Record<string, number>;
export type PredictionResult = typeof samplePrediction;

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
export const demoMode = import.meta.env.VITE_USE_DEMO_MODE !== "false" || !API_BASE_URL;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!response.ok) throw new Error("AgriSphere could not connect to the prediction service.");
  return response.json() as Promise<T>;
}

export async function predictCrop(input: FarmInput): Promise<PredictionResult> {
  if (demoMode) {
    await new Promise((resolve) => setTimeout(resolve, 850));
    return samplePrediction;
  }
  return request<PredictionResult>("/api/crop/predict", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function canGrowCrop(input: FarmInput, crop: string) {
  return request("/api/crop/can-grow", {
    method: "POST",
    body: JSON.stringify({ input_data: input, crop_name: crop }),
  });
}

export async function whatIfAnalysis(input: FarmInput, changes: object) {
  return request("/api/crop/what-if", {
    method: "POST",
    body: JSON.stringify({ input_data: input, changes }),
  });
}

export async function getWeather(latitude: number, longitude: number) {
  if (demoMode) return { current: null, history: sampleWeather, demo: true };
  return request(`/api/weather?latitude=${latitude}&longitude=${longitude}`);
}

export async function detectDisease(file: File) {
  if (demoMode) throw new Error("Disease detection will be available when the Member 2 API is connected.");
  const body = new FormData();
  body.append("image", file);
  const response = await fetch(`${API_BASE_URL}/api/disease/predict`, { method: "POST", body });
  if (!response.ok) throw new Error("We couldn't analyze this image. Please try a clearer crop photo.");
  return response.json();
}

