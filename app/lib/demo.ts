export const sampleFarm = {
  N: 90,
  P: 42,
  K: 43,
  temperature: 20.88,
  humidity: 82,
  ph: 6.5,
  rainfall: 202.94,
  wind_speed_2m_ms: 1.67,
  wind_speed_50m_ms: 4.29,
  surface_pressure_kpa: 100.1,
  solar_radiation_mj_m2_day: 13.89,
  elevation_m: 920,
  latitude: 12.9716,
  longitude: 77.5946,
};

// This is a captured response from the delivered Member 1 model for sampleFarm.
// It is never presented as live weather or as a fresh model execution.
export const samplePrediction = {
  recommended_crop: "rice",
  probability: 0.9586750266566647,
  confidence: {
    level: "moderate",
    message: "Confidence is relative to this model and is not a guarantee of crop success.",
  },
  top_crops: [
    { rank: 1, crop: "rice", probability: 0.9586750266566647 },
    { rank: 2, crop: "jute", probability: 0.005160695107398854 },
    { rank: 3, crop: "papaya", probability: 0.0021682654726059266 },
    { rank: 4, crop: "pigeonpeas", probability: 0.002108508734899251 },
    { rank: 5, crop: "maize", probability: 0.0020412932648476876 },
  ],
  explanation: {
    positive_factors: [
      { feature: "rainfall_temp_ratio", input_value: 9.7193, shap_contribution: 0.106519 },
      { feature: "humidity_rainfall", input_value: 16641.08, shap_contribution: 0.104846 },
      { feature: "N", input_value: 90, shap_contribution: 0.094885 },
      { feature: "rainfall", input_value: 202.94, shap_contribution: 0.089586 },
      { feature: "humidity", input_value: 82, shap_contribution: 0.08612 },
    ],
    negative_factors: [
      { feature: "elevation_temperature", input_value: 19209.6, shap_contribution: -0.001577 },
      { feature: "elevation_m", input_value: 920, shap_contribution: -0.000696 },
    ],
    disclaimer: "SHAP describes this model's behavior; it does not establish agricultural causation.",
  },
  demo: true,
};

export const sampleWeather = [
  { day: "Mon", temperature: 21, humidity: 82, rainfall: 18 },
  { day: "Tue", temperature: 23, humidity: 78, rainfall: 8 },
  { day: "Wed", temperature: 22, humidity: 80, rainfall: 26 },
  { day: "Thu", temperature: 24, humidity: 75, rainfall: 4 },
  { day: "Fri", temperature: 25, humidity: 72, rainfall: 0 },
  { day: "Sat", temperature: 23, humidity: 77, rainfall: 12 },
  { day: "Sun", temperature: 22, humidity: 81, rainfall: 20 },
];

