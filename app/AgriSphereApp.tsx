"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, ArrowRight, BarChart3, BrainCircuit, Camera, Check, ChevronRight,
  CircleAlert, CloudRain, Droplets, FlaskConical, Gauge, Globe2, ImagePlus, IndianRupee,
  Leaf, LocateFixed, MapPin, Menu, Moon, RefreshCw, Sparkles, Sprout, Sun,
  ThermometerSun, Trash2, Upload, UserRound, Wind, X,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import {
  canGrowCrop, demoMode, detectDisease, getWeather, predictCrop, predictPrice, saveFarmLocation,
  whatIfAnalysis, type BoundaryPoint, type DiseaseResult, type PredictionResult,
  type PriceResult, type SoilInput, type WeatherResult,
} from "./lib/api";
import { usePageLanguage, type Language } from "./lib/i18n";

const FarmMap = dynamic(() => import("./components/FarmMap"), { ssr: false });
const EMPTY_LOCATION = { latitude: Number.NaN, longitude: Number.NaN };

const navItems = [
  ["/", "Home"], ["/recommend", "Crop Recommendation"],
  ["/disease", "Disease Detection"], ["/weather", "Weather"], ["/dashboard", "Dashboard"], ["/team", "Team"], ["/about", "About"],
];

const friendlyNames: Record<string, string> = {
  N: "Soil nitrogen", P: "Soil phosphorus", K: "Soil potassium", ph: "Soil pH",
  rainfall_temp_ratio: "Rainfall relative to temperature", humidity_rainfall: "Combined humidity and rainfall",
  elevation_temperature: "Combined elevation and temperature", elevation_m: "Farm elevation",
  rainfall: "Recent rainfall", humidity: "Humidity", temperature: "Temperature",
  npk_total: "Total soil nutrients", npk_balance: "N-P-K balance", vpd_proxy_kpa: "Atmospheric dryness",
};

const soilFields = [
  ["N", "Nitrogen", "kg/ha", 0, 200, "Value from your soil test"],
  ["P", "Phosphorus", "kg/ha", 0, 150, "Value from your soil test"],
  ["K", "Potassium", "kg/ha", 0, 250, "Value from your soil test"],
  ["ph", "Soil pH", "pH", 0, 14, "Acidity or alkalinity from your soil test"],
] as const;

const soilTypes: Record<string, SoilInput> = {
  "Alluvial": { N: 230, P: 60, K: 250, ph: 7.2 },
  "Black": { N: 300, P: 25, K: 400, ph: 7.8 },
  "Red & Yellow": { N: 200, P: 20, K: 250, ph: 6.2 },
  "Laterite": { N: 210, P: 15, K: 120, ph: 5.5 },
  "Arid/Desert": { N: 100, P: 20, K: 150, ph: 8.0 },
  "Forest & Mountain": { N: 250, P: 30, K: 200, ph: 6.0 },
  "Saline & Alkaline": { N: 150, P: 25, K: 300, ph: 8.5 },
  "Peaty & Marshy": { N: 400, P: 40, K: 150, ph: 5.5 },
};

function Brand() {
  return <Link className="brand" to="/" aria-label="AgriSphere home"><span className="brand-mark"><Leaf size={19} /><span /></span><span>Agri<span>Sphere</span></span></Link>;
}

function Navbar({ dark, language, onLanguage, onTheme }: { dark: boolean; language: Language; onLanguage: (language: Language) => void; onTheme: () => void }) {
  const [open, setOpen] = useState(false);
  return <header className="navbar"><div className="nav-inner"><Brand />
    <nav className={open ? "nav-links open" : "nav-links"} aria-label="Main navigation">
      {navItems.map(([to, label]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => isActive ? "active" : ""}>{label}</NavLink>)}
    </nav>
    <div className="nav-actions"><select className="language-selector" value={language} onChange={(event) => onLanguage(event.target.value as Language)} aria-label={language === "hi" ? "भाषा चुनें" : "Select language"} data-no-translate><option value="en">English</option><option value="hi">हिंदी</option></select><button className="icon-button" onClick={onTheme} aria-label={dark ? "Use light mode" : "Use dark mode"}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><Link className="button button-small desktop-cta" to="/recommend">Get recommendation <ArrowRight size={16} /></Link><button className="icon-button mobile-menu" onClick={() => setOpen(!open)} aria-label="Open menu">{open ? <X /> : <Menu />}</button></div>
  </div></header>;
}

function DemoBanner() {
  return demoMode ? <div className="demo-banner"><CircleAlert size={15} /> Development demo mode is enabled. Production should use the FastAPI backend.</div> : null;
}

function Shell({ children, dark, language, onLanguage, onTheme }: { children: React.ReactNode; dark: boolean; language: Language; onLanguage: (language: Language) => void; onTheme: () => void }) {
  return <><Navbar dark={dark} language={language} onLanguage={onLanguage} onTheme={onTheme} /><DemoBanner /><main>{children}</main><Footer /></>;
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return <div className="section-title"><span>{eyebrow}</span><h2>{title}</h2>{text && <p>{text}</p>}</div>;
}

function HomePage() {
  return <>
    <section className="hero"><img src="/agrisphere-hero.png" alt="Aerial view of cultivated fields at sunrise" /><div className="hero-overlay" /><div className="hero-content page-shell">
      <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }}><div className="eyebrow-light"><Sparkles size={15} /> AI-powered agricultural intelligence</div><h1>Grow Smarter.<br />Decide Better.<br /><em>Farm with AI.</em></h1><p>AgriSphere connects your farm location to live weather, combines it with your soil test, and runs the team&apos;s trained crop model.</p><div className="hero-actions"><Link className="button button-bright" to="/recommend">Get crop recommendation <ArrowRight size={18} /></Link><Link className="button button-ghost" to="/disease"><Camera size={18} /> Detect crop disease</Link></div></motion.div>
      <motion.div className="hero-intel" initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .25 }}><div className="intel-head"><span><BrainCircuit size={18} /> AgriSphere Intelligence</span><i>MODELS CONNECTED</i></div><div className="intel-orbit"><div><Leaf /><b>Soil</b></div><div><CloudRain /><b>Weather</b></div><div><MapPin /><b>Location</b></div><span><Sparkles /><strong>AI</strong></span></div><div className="intel-foot"><span>Real model output</span><span>•</span><span>Farmer-friendly SHAP</span></div></motion.div>
    </div></section>
    <section className="primary-actions section-pad page-shell"><SectionTitle eyebrow="Start here" title="Choose your workflow" text="Crop recommendation and disease detection are independent tools with different inputs." /><div className="action-grid">
      <motion.article whileHover={{ y: -6 }} className="action-card crop-action"><div className="action-number">01</div><div className="action-icon"><Sprout /></div><h3>Find the Right Crop</h3><p>Select the farm, retrieve weather automatically, then enter only N, P, K and pH from your soil test.</p><div className="action-flow"><span>Farm location</span><ChevronRight /><span>Weather + soil</span><ChevronRight /><span>Crop result</span></div><Link className="button" to="/recommend">Start recommendation <ArrowRight size={17} /></Link></motion.article>
      <motion.article whileHover={{ y: -6 }} className="action-card disease-action"><div className="action-number">02</div><div className="action-icon"><Camera /></div><h3>Check Crop Health</h3><p>Upload a crop image directly to Member 2&apos;s MobileNetV2 model. No location, weather or soil setup is required.</p><div className="action-flow"><span>Upload photo</span><ChevronRight /><span>MobileNetV2</span><ChevronRight /><span>Advice</span></div><Link className="button button-earth" to="/disease">Upload crop image <ArrowRight size={17} /></Link></motion.article>
    </div></section>
    <section className="how section-pad"><div className="page-shell"><SectionTitle eyebrow="Responsibility preserved" title="One connected crop decision path" /><div className="steps-row">{[["01", "Member 4", "Farm coordinates + boundary"], ["02", "Member 3", "Open-Meteo + risk models"], ["03", "Farmer", "N, P, K and pH"], ["04", "Member 1", "Crop model + SHAP"]].map(([n, t, d], i) => <div className="process-step" key={n}><span>{n}</span><div><h3>{t}</h3><p>{d}</p></div>{i < 3 && <ArrowRight className="process-arrow" />}</div>)}</div></div></section>
  </>;
}

function WeatherSummary({ weather, showAccuracy = false }: { weather: WeatherResult; showAccuracy?: boolean }) {
  const [accuracyOpen, setAccuracyOpen] = useState(false);
  const c = weather.current;
  const metrics = [[ThermometerSun, "Temperature", `${c.temperature_c.toFixed(1)}°C`], [Droplets, "Humidity", `${c.humidity_percent.toFixed(0)}%`], [CloudRain, "30-day rainfall", `${c.rainfall_30_day_mm.toFixed(1)} mm`], [Wind, "Wind at 2 m", `${c.wind_speed_2m_ms.toFixed(2)} m/s`], [Gauge, "Pressure", `${c.surface_pressure_kpa.toFixed(1)} kPa`], [Sun, "Solar radiation", `${c.solar_radiation_mj_m2_day.toFixed(1)} MJ/m²/day`]] as const;
  return <><div className="weather-metrics">{metrics.map(([Icon, label, value]) => <div key={label}><Icon /><span><small>{label}</small><b>{value}</b></span></div>)}</div><div className="risk-strip"><b>Member 3 risk assessment</b><span>Drought: <strong data-level={weather.risks.drought}>{weather.risks.drought}</strong></span><span>Heavy rainfall: <strong data-level={weather.risks.excessive_rainfall}>{weather.risks.excessive_rainfall}</strong></span><span>Extreme cold: <strong data-level={weather.risks.extreme_cold}>{weather.risks.extreme_cold}</strong></span><span>Overall Risk: <strong data-level={weather.risks.overall}>{weather.risks.overall}</strong></span>{showAccuracy && <button className="button button-small button-secondary" onClick={() => setAccuracyOpen(!accuracyOpen)}>Model Accuracy</button>}</div>{showAccuracy && accuracyOpen && <div className="tool-result"><b>Member 3 model accuracy</b>{weather.model_performance.models.map((model) => <span key={model.name}>{model.name}: {model.accuracy_percent.toFixed(2)}%</span>)}<span>{weather.model_performance.evaluation}</span></div>}</>;
}

function SoilField({ field, value, onChange }: { field: typeof soilFields[number]; value: string; onChange: (value: string) => void }) {
  const [, label, unit, min, max, help] = field;
  const number = Number(value);
  const invalid = value !== "" && (!Number.isFinite(number) || number < min || number > max);
  return <label className={invalid ? "field invalid" : "field"}><span className="field-head"><b>{label}</b><small>{help}</small></span><span className="input-wrap"><input type="number" value={value} min={min} max={max} step="any" onChange={(event) => onChange(event.target.value)} placeholder="Required" aria-invalid={invalid} /><i>{unit}</i></span>{invalid && <em>Enter a value between {min} and {max}.</em>}</label>;
}

function RecommendationPage() {
  const [step, setStep] = useState(0);
  const [location, setLocation] = useState(EMPTY_LOCATION);
  const [boundary, setBoundary] = useState<BoundaryPoint[]>([]);
  const [area, setArea] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [farmId, setFarmId] = useState<number | null>(null);
  const [weather, setWeather] = useState<WeatherResult | null>(null);
  const [soil, setSoil] = useState<Record<keyof SoilInput, string>>({ N: "", P: "", K: "", ph: "" });
  const [soilInputMode, setSoilInputMode] = useState<"manual" | "type">("manual");
  const [soilType, setSoilType] = useState("");
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cropChoice, setCropChoice] = useState("rice");
  const [canGrow, setCanGrow] = useState<any>(null);
  const [whatIf, setWhatIf] = useState<any>(null);
  const selected = Number.isFinite(location.latitude) && Number.isFinite(location.longitude);
  const soilReady = soilInputMode === "type" ? Boolean(soilTypes[soilType]) : soilFields.every(([key, , , min, max]) => soil[key] !== "" && Number(soil[key]) >= min && Number(soil[key]) <= max);
  const soilValues = () => soilInputMode === "type" ? soilTypes[soilType] : Object.fromEntries(Object.entries(soil).map(([key, value]) => [key, Number(value)])) as SoilInput;

  const useLocation = () => navigator.geolocation?.getCurrentPosition(
    ({ coords }) => { setLocation({ latitude: Number(coords.latitude.toFixed(6)), longitude: Number(coords.longitude.toFixed(6)) }); setError(""); },
    () => setError("Location permission was denied or unavailable. Select the farm manually on the map."),
  );
  const confirmFarm = async () => {
    if (!selected && boundary.length < 3) return setError("Select the farm on the map, enter coordinates, or use GPS first.");
    if (boundary.length > 0 && boundary.length < 3) return setError("Add at least three boundary points or clear the unfinished boundary.");
    setLoading(true); setError("");
    const actual = location;
    try {
      const response = await saveFarmLocation({ ...actual, boundary, area_square_meters: area, area_hectares: area / 10000 });
      setLocation(actual); setFarmId(response.farm.id); setWeather(response.weather); setStep(1);
      localStorage.setItem("agrisphere-farm", JSON.stringify(response.farm));
      localStorage.setItem("agrisphere-weather", JSON.stringify(response.weather));
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save this farm and retrieve weather."); }
    finally { setLoading(false); }
  };
  const submit = async () => {
    if (!farmId || !soilReady) return;
    setLoading(true); setError(""); setResult(null);
    try { const output = await predictCrop(farmId, soilValues()); setResult(output); setCropChoice(output.recommended_crop); setStep(3); localStorage.setItem("agrisphere-prediction", JSON.stringify(output)); }
    catch (err) { setError(err instanceof Error ? err.message : "Crop prediction failed."); }
    finally { setLoading(false); }
  };
  const checkCrop = async () => {
    if (!farmId) return;
    setLoading(true); setError("");
    try { setCanGrow(await canGrowCrop(farmId, soilValues(), cropChoice)); }
    catch (err) { setError(err instanceof Error ? err.message : "Suitability check failed."); }
    finally { setLoading(false); }
  };
  const runWhatIf = async () => {
    if (!farmId) return;
    setLoading(true); setError("");
    try { setWhatIf(await whatIfAnalysis(farmId, soilValues(), { rainfall: { percent: 20 } })); }
    catch (err) { setError(err instanceof Error ? err.message : "What-if analysis failed."); }
    finally { setLoading(false); }
  };

  const steps = ["Farm location", "Weather", "Soil", "Recommendation"];
  return <div className="page-shell inner-page"><div className="page-heading"><div><span>Crop Recommendation</span><h1>Find the right crop for your farm</h1><p>Location → Member 3 weather → farmer soil test → Member 1 crop model.</p></div><div className="heading-icon"><Sprout /></div></div>
    <div className="stepper workflow-stepper" aria-label="Recommendation progress">{steps.map((name, index) => <button key={name} className={index === step ? "active" : index < step ? "done" : ""} onClick={() => index < step && setStep(index)}><span>{index < step ? <Check /> : index + 1}</span><b>{name}</b></button>)}</div>
    {step === 0 && <section className="form-card location-stage"><div className="form-title"><span><MapPin /></span><div><small>Step 1 of 4</small><h2>Select the actual farm location</h2><p>Your device location is only a starting point. Click the farm on the Google satellite map or draw its boundary.</p></div></div><div className="location-tools"><button className="button button-secondary" onClick={useLocation}><LocateFixed /> Use my current location</button><button className={drawing ? "button" : "button button-secondary"} onClick={() => setDrawing(!drawing)}>{drawing ? <><Check /> Finish drawing</> : <><MapPin /> Draw boundary</>}</button><button className="button button-secondary" disabled={!boundary.length} onClick={() => { setBoundary([]); setArea(0); }}><Trash2 /> Clear boundary</button></div><div className="fields-grid compact-fields"><label className="field"><span className="field-head"><b>Latitude</b><small>Farm&apos;s north/south coordinate</small></span><span className="input-wrap"><input type="number" value={Number.isFinite(location.latitude) ? location.latitude : ""} placeholder="—" min={-90} max={90} step="any" onChange={(e) => setLocation({ ...location, latitude: e.target.value === "" ? Number.NaN : Number(e.target.value) })} /><i>°</i></span></label><label className="field"><span className="field-head"><b>Longitude</b><small>Farm&apos;s east/west coordinate</small></span><span className="input-wrap"><input type="number" value={Number.isFinite(location.longitude) ? location.longitude : ""} placeholder="—" min={-180} max={180} step="any" onChange={(e) => setLocation({ ...location, longitude: e.target.value === "" ? Number.NaN : Number(e.target.value) })} /><i>°</i></span></label></div><FarmMap {...location} boundary={boundary} drawingBoundary={drawing} onBoundaryChange={(points, areaSquareMeters) => { setBoundary(points); setArea(areaSquareMeters); if (points.length) setLocation({ latitude: points.reduce((sum, point) => sum + point.latitude, 0) / points.length, longitude: points.reduce((sum, point) => sum + point.longitude, 0) / points.length }); }} onSelect={(latitude, longitude) => setLocation({ latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)) })} />
      <div className="boundary-summary"><span><b>{selected ? "✓ Farm location selected" : "Click the map to select your farm"}</b><small>{selected ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}` : "—, —"}</small></span><span><b>{boundary.length >= 3 ? `${boundary.length} boundary points` : "Boundary optional"}</b><small>{area ? `${area.toFixed(0)} m² · ${(area / 10000).toFixed(3)} ha` : "Draw at least 3 points to calculate area"}</small></span></div>{error && <div className="error-box"><CircleAlert />{error}</div>}<div className="form-actions"><span /><button className="button" disabled={loading || (!selected && boundary.length < 3)} onClick={confirmFarm}>{loading ? <><RefreshCw className="spin" /> Fetching farm weather…</> : <>Confirm farm & get weather <ArrowRight /></>}</button></div></section>}
    {step === 1 && weather && <section className="form-card"><div className="form-title"><span><CloudRain /></span><div><small>Step 2 of 4</small><h2>Weather for your selected farm</h2><p>{location.latitude.toFixed(6)}, {location.longitude.toFixed(6)} · elevation {weather.location.elevation_m.toFixed(0)} m</p></div></div><WeatherSummary weather={weather} /><div className="form-actions"><button className="button button-secondary" onClick={() => setStep(0)}>Change farm</button><button className="button" onClick={() => setStep(2)}>Enter soil test <ArrowRight /></button></div></section>}
    {step === 2 && <section className="form-card"><div className="form-title"><span><FlaskConical /></span><div><small>Step 3 of 4</small><h2>Enter soil information</h2><p>Enter your soil test values or select a soil type. Weather and location are already supplied by Member 3.</p></div></div><div className="inline-control" role="radiogroup" aria-label="How would you like to provide soil data?"><label><input type="radio" name="soil-input-mode" checked={soilInputMode === "manual"} onChange={() => setSoilInputMode("manual")} /> Enter Soil Values Manually</label><label><input type="radio" name="soil-input-mode" checked={soilInputMode === "type"} onChange={() => setSoilInputMode("type")} /> Select Soil Type</label></div>{soilInputMode === "manual" ? <><div className="fields-grid">{soilFields.map((field) => <SoilField key={field[0]} field={field} value={soil[field[0]]} onChange={(value) => setSoil({ ...soil, [field[0]]: value })} />)}</div><div className="source-note"><CircleAlert /> Missing soil measurements are never silently guessed. Use a recent soil test.</div></> : <label className="field"><span className="field-head"><b>Select Soil Type</b></span><div className="inline-control"><select value={soilType} onChange={(event) => setSoilType(event.target.value)}><option value="">Select soil type</option>{Object.keys(soilTypes).map((name) => <option key={name} value={name}>{name}</option>)}</select></div></label>}{error && <div className="error-box"><CircleAlert />{error}</div>}<div className="form-actions"><button className="button button-secondary" onClick={() => setStep(1)}>Back to weather</button><button className="button" disabled={!soilReady || loading} onClick={submit}>{loading ? <><RefreshCw className="spin" /> Running Member 1 model…</> : <>Get crop recommendation <Sparkles /></>}</button></div></section>}
    {step === 3 && result && <ResultSection result={result} location={location} cropChoice={cropChoice} setCropChoice={setCropChoice} canGrow={canGrow} whatIf={whatIf} loading={loading} onCanGrow={checkCrop} onWhatIf={runWhatIf} onReset={() => { setResult(null); setStep(2); }} />}
    {step === 3 && error && <div className="error-box"><CircleAlert />{error}</div>}
  </div>;
}

function ResultSection({ result, location, cropChoice, setCropChoice, canGrow, whatIf, loading, onCanGrow, onWhatIf, onReset }: any) {
  const [priceOpen, setPriceOpen] = useState(false);
  return <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="result-section"><div className="result-hero"><div><span className="pill"><Sparkles /> Actual Member 1 result</span><h2>{result.recommended_crop}</h2><p>{result.confidence.message}</p></div><div className="score-ring" style={{ "--score": `${result.probability * 100 * 3.6}deg` } as React.CSSProperties}><span><b>{(result.probability * 100).toFixed(1)}%</b><small>model score</small></span></div></div><div className="result-grid"><div className="panel"><div className="panel-head"><div><small>Actual ranked probabilities</small><h3>Top five crops</h3></div><BarChart3 /></div><div className="prob-list">{result.top_crops.map((crop: any) => <div key={crop.crop}><span><b>{crop.rank}</b><strong>{crop.crop}</strong><em>{(crop.probability * 100).toFixed(2)}%</em></span><i><u style={{ width: `${Math.max(crop.probability * 100, 1)}%` }} /></i></div>)}</div></div><ShapPreview result={result} /></div><div className="decision-tools"><div className="panel"><h3>Can I grow this crop?</h3><p>Check the selected crop against the same model ranking.</p><div className="inline-control"><select value={cropChoice} onChange={(e) => setCropChoice(e.target.value)}>{result.top_crops.map((crop: any) => <option key={crop.crop} value={crop.crop}>{crop.crop}</option>)}</select><button className="button button-small" disabled={loading} onClick={onCanGrow}>Check crop</button></div>{canGrow && <div className="tool-result"><b>{canGrow.crop}: {canGrow.recommendation.replaceAll("_", " ")}</b><span>Rank {canGrow.rank} · {(canGrow.suitability_probability * 100).toFixed(2)}%</span></div>}</div><div className="panel"><h3>What if rainfall increases 20%?</h3><p>Run Member 1&apos;s existing what-if function; this is not a forecast.</p><button className="button button-secondary" disabled={loading} onClick={onWhatIf}>Run what-if</button>{whatIf && <div className="tool-result"><b>{whatIf.original.recommended_crop} → {whatIf.modified.recommended_crop}</b><span>{(whatIf.original.probability * 100).toFixed(1)}% → {(whatIf.modified.probability * 100).toFixed(1)}%</span></div>}</div></div>{priceOpen && <PricePrediction crop={result.recommended_crop} location={location} />}<div className="result-actions"><button className="button button-secondary" onClick={onReset}><RefreshCw /> Change soil values</button><button className="button" onClick={() => setPriceOpen(true)} disabled={priceOpen}><IndianRupee /> Predict Crop Price</button><Link className="button" to="/dashboard">View dashboard <ArrowRight /></Link></div></motion.section>;
}

function PricePrediction({ crop, location }: { crop: string; location: { latitude: number; longitude: number } }) {
  const [output, setOutput] = useState<PriceResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(""); setOutput(null);
    predictPrice({ crop, latitude: location.latitude, longitude: location.longitude })
      .then((result) => active && setOutput(result))
      .catch((err) => active && setError(err instanceof Error ? err.message : "Crop price prediction failed."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [crop, location.latitude, location.longitude, attempt]);
  return <div className="panel price-prediction"><div className="panel-head"><div><small>Member 4 crop price model</small><h3>Predict future price for {crop}</h3></div><IndianRupee /></div>{loading && <div className="loading-panel"><RefreshCw className="spin" /> Running price model…</div>}{error && <><div className="error-box"><CircleAlert />{error}</div><div className="form-actions"><span /><button className="button" onClick={() => setAttempt((value) => value + 1)}><IndianRupee /> Predict future price</button></div></>}{output && <div className="tool-result"><b>{output.crop}: ₹{output.predicted_price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/Quintal</b></div>}</div>;
}

function ShapPreview({ result }: { result: PredictionResult }) {
  const factors = [...result.explanation.positive_factors.slice(0, 5), ...result.explanation.negative_factors.slice(0, 3)];
  const max = Math.max(...factors.map((factor) => Math.abs(factor.shap_contribution)), .0001);
  return <div className="panel shap-card"><div className="panel-head"><div><small>Actual SHAP explanation</small><h3>Why {result.recommended_crop}?</h3></div><BrainCircuit /></div><p className="shap-intro">These explain the model&apos;s decision—not guaranteed crop growth.</p><div className="shap-list">{factors.map((factor) => { const positive = factor.shap_contribution > 0; return <div key={factor.feature}><span><b>{friendlyNames[factor.feature] || factor.feature.replaceAll("_", " ")}</b><em className={positive ? "positive" : "negative"}>{positive ? "+" : ""}{factor.shap_contribution.toFixed(4)}</em></span><p>{factor.friendly_explanation || factor.explanation}</p><i className={positive ? "positive" : "negative"}><u style={{ width: `${Math.abs(factor.shap_contribution) / max * 100}%` }} /></i></div>; })}</div><small className="disclaimer">{result.explanation.disclaimer}</small></div>;
}

function DiseasePage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState<DiseaseResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!file) { setPreview(""); return; } const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  const choose = (selected?: File) => { setError(""); setResult(null); if (!selected) return; if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) return setError("Please choose a JPG, PNG or WebP image."); if (selected.size > 10 * 1024 * 1024) return setError("Image size must be below 10 MB."); setFile(selected); };
  const analyze = async () => { if (!file) return; setLoading(true); setError(""); try { const output = await detectDisease(file); setResult(output); localStorage.setItem("agrisphere-disease", JSON.stringify(output)); } catch (err) { setError(err instanceof Error ? err.message : "We couldn't analyze this image."); } finally { setLoading(false); } };
  return <div className="page-shell inner-page disease-page"><div className="page-heading"><div><span>Independent Disease Workflow</span><h1>Check your crop&apos;s health</h1><p>Upload one crop image directly to Member 2&apos;s MobileNetV2 model. Location, weather and soil are not required.</p></div><div className="heading-icon earth"><Camera /></div></div><div className="disease-layout"><section className="upload-card">{!preview ? <div className="drop-zone" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files[0]); }} onClick={() => inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}><span><ImagePlus /></span><h2>Upload a clear crop image</h2><p>Drag and drop, or choose a photo from your device.</p><button className="button button-earth" type="button"><Upload /> Choose image</button><small>JPG, PNG or WebP · Maximum 10 MB</small></div> : <div className="image-preview"><img src={preview} alt="Selected crop for disease analysis" /><div className="preview-actions"><div><b>{file?.name}</b><small>{file && (file.size / 1024 / 1024).toFixed(2)} MB</small></div><button className="icon-button" onClick={() => { setFile(null); setResult(null); }} aria-label="Remove image"><X /></button></div></div>}<input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={(e) => choose(e.target.files?.[0])} />{error && <div className="error-box"><CircleAlert />{error}</div>}{file && <button className="button button-earth analyze-button" onClick={analyze} disabled={loading}>{loading ? <><RefreshCw className="spin" /> Running MobileNetV2…</> : <><BrainCircuit /> Analyze disease</>}</button>}</section><aside className="disease-guide"><span className="pill earth"><Activity /> Member 2 model connected</span><h2>Photo checklist</h2>{["Use natural, even lighting", "Focus on one affected leaf", "Keep the leaf large in the frame", "Avoid blur, shadows and filters"].map((item) => <p key={item}><Check />{item}</p>)}</aside></div>{result && <motion.section className="panel disease-result" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}><div className="panel-head"><div><small>Actual MobileNetV2 output</small><h2>{result.status === "Healthy" ? `${result.crop} appears healthy` : `${result.crop}: ${result.disease}`}</h2></div><strong>{(result.confidence * 100).toFixed(1)}%</strong></div><div className="disease-result-grid"><div><small>Predicted class</small><b>{result.predicted_class.replaceAll("_", " ")}</b></div><div><small>Status</small><b>{result.status}</b></div></div>{result.message && <p>{result.message}</p>}{result.advice && <div className="advice-box"><Check /><div><b>Available guidance</b><p>{result.advice}</p></div></div>}<small className="disclaimer">{result.disclaimer}</small></motion.section>}</div>;
}

function WeatherChart({ weather }: { weather: WeatherResult }) {
  const data = weather.forecast.map((day) => ({ day: new Date(`${day.date}T00:00:00`).toLocaleDateString("en", { weekday: "short" }), temperature: day.temperature_max, rainfall: day.rainfall }));
  return <div className="panel chart-panel"><div className="panel-head"><div><small>Open-Meteo forecast</small><h3>Seven-day farm forecast</h3></div><CloudRain /></div><ResponsiveContainer width="100%" height={250}><AreaChart data={data}><defs><linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d49545" stopOpacity={.45} /><stop offset="100%" stopColor="#d49545" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="4 4" vertical={false} stroke="var(--line)" /><XAxis dataKey="day" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Area type="monotone" dataKey="temperature" stroke="#d49545" strokeWidth={3} fill="url(#tempFill)" /></AreaChart></ResponsiveContainer></div>;
}

function WeatherPage() {
  const [weather, setWeather] = useState<WeatherResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => { const farm = JSON.parse(localStorage.getItem("agrisphere-farm") || "null"); if (!farm) { setError("Select and confirm a farm location first."); setLoading(false); return; } getWeather(farm.latitude, farm.longitude, farm.id).then((result) => { setWeather(result); localStorage.setItem("agrisphere-weather", JSON.stringify(result)); }).catch((err) => setError(err.message)).finally(() => setLoading(false)); }, []);
  return <div className="page-shell inner-page"><div className="page-heading"><div><span>Member 3 Weather System</span><h1>Weather data for your selected farm</h1></div><div className="heading-icon amber"><CloudRain /></div></div>{loading && <div className="loading-panel"><RefreshCw className="spin" /> Fetching current farm weather…</div>}{error && <div className="error-box"><CircleAlert />{error} <Link to="/farm-location">Select farm location</Link></div>}{weather && <><WeatherSummary weather={weather} showAccuracy /><div className="weather-grid"><WeatherChart weather={weather} /><div className="panel chart-panel"><div className="panel-head"><div><small>Live forecast</small><h3>Rainfall by day</h3></div><Droplets /></div><ResponsiveContainer width="100%" height={250}><BarChart data={weather.forecast.map((day) => ({ day: new Date(`${day.date}T00:00:00`).toLocaleDateString("en", { weekday: "short" }), rainfall: day.rainfall }))}><CartesianGrid strokeDasharray="4 4" vertical={false} stroke="var(--line)" /><XAxis dataKey="day" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="rainfall" radius={[6, 6, 0, 0]} fill="#2f7d58" /></BarChart></ResponsiveContainer></div></div></>}</div>;
}

function DashboardPage() {
  const [data, setData] = useState<{ farm: any; weather: WeatherResult | null; prediction: PredictionResult | null }>({ farm: null, weather: null, prediction: null });
  useEffect(() => setData({ farm: JSON.parse(localStorage.getItem("agrisphere-farm") || "null"), weather: JSON.parse(localStorage.getItem("agrisphere-weather") || "null"), prediction: JSON.parse(localStorage.getItem("agrisphere-prediction") || "null") }), []);
  const cards = data.farm ? [[MapPin, "Farm location", `${data.farm.latitude.toFixed(4)}, ${data.farm.longitude.toFixed(4)}`, "Confirmed coordinates"], [ThermometerSun, "Temperature", data.weather ? `${data.weather.current.temperature_c.toFixed(1)}°C` : "—", "Open-Meteo"], [Droplets, "Humidity", data.weather ? `${data.weather.current.humidity_percent.toFixed(0)}%` : "—", "Open-Meteo"], [CloudRain, "30-day rainfall", data.weather ? `${data.weather.current.rainfall_30_day_mm.toFixed(1)} mm` : "—", "Member 3 feature"], [Sprout, "Recommended crop", data.prediction?.recommended_crop || "—", "Member 1 output"], [Gauge, "Model score", data.prediction ? `${(data.prediction.probability * 100).toFixed(1)}%` : "—", data.prediction?.confidence.level || "No prediction yet"]] : [];
  return <div className="page-shell inner-page"><div className="page-heading"><div><span>Farm overview</span><h1>Your AgriSphere dashboard</h1><p>Only confirmed farm data and actual API/model results appear here.</p></div></div>{!data.farm ? <div className="empty-state"><MapPin /><h2>No farm selected yet</h2><Link className="button" to="/farm-location">Select farm location</Link></div> : <><div className="metric-grid">{cards.map(([Icon, label, value, note]) => <motion.article whileHover={{ y: -4 }} className="metric-card" key={String(label)}><span><Icon /></span><small>{String(label)}</small><strong>{String(value)}</strong><p>{String(note)}</p></motion.article>)}</div>{data.prediction && <div className="panel dashboard-recommend"><span className="pill"><Sparkles /> Latest actual result</span><h2>{data.prediction.recommended_crop} is the strongest model match.</h2><p>{data.prediction.confidence.message}</p><Link to="/recommend">Run another recommendation <ArrowRight /></Link></div>}</>}</div>;
}

function InsightsPage() {
  const importance = [{ name: "Humidity", value: 100 }, { name: "Potassium", value: 86 }, { name: "Rainfall", value: 81 }, { name: "Phosphorus", value: 69 }, { name: "Nitrogen", value: 64 }, { name: "NPK total", value: 58 }];
  return <div className="page-shell inner-page"><div className="page-heading"><div><span>Model Intelligence</span><h1>Understand the model, not just its answer</h1><p>Global model patterns and local SHAP factors explain model behavior—not agricultural causation.</p></div><div className="heading-icon"><BrainCircuit /></div></div><div className="insight-grid"><div className="panel chart-panel"><div className="panel-head"><div><small>Delivered feature report</small><h3>Leading model drivers</h3></div><BarChart3 /></div><ResponsiveContainer width="100%" height={300}><BarChart layout="vertical" data={importance} margin={{ left: 20 }}><CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="var(--line)" /><XAxis type="number" hide /><YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={90} /><Tooltip /><Bar dataKey="value" radius={[0, 7, 7, 0]}>{importance.map((_, i) => <Cell key={i} fill={i === 0 ? "#2f7d58" : "#91b6a0"} />)}</Bar></BarChart></ResponsiveContainer></div><div className="panel model-card"><span className="pill"><Activity /> Validated Member 1 model</span><h2>Random Forest</h2><div className="model-metrics"><div><strong>99.08%</strong><small>Unseen-location accuracy</small></div><div><strong>99.25%</strong><small>Macro F1</small></div><div><strong>0.0824</strong><small>Log loss</small></div><div><strong>433</strong><small>Holdout samples</small></div></div><p>The dataset contains only 20 repeated city locations, so external farm validation remains necessary.</p></div></div></div>;
}

function AboutPage() {
  return <div className="page-shell inner-page about-page"><div className="about-hero"><span className="pill"><Leaf /> Intelligence for Every Acre</span><h1>Four member systems, connected without mixing responsibilities.</h1><p>AgriSphere connects farm location, weather, crop recommendation and independent disease detection through one FastAPI integration layer.</p></div><div className="team-grid">{[["01", "Crop recommendation", "The tuned Random Forest, probability ranking and SHAP."], ["02", "Disease detection", "Independent MobileNetV2 image classification and supplied advice."], ["03", "Weather and risk", "Open-Meteo plus drought, rainfall and cold risk models."], ["04", "Location and integration", "Map, GPS, boundary, persistence, FastAPI and frontend."]].map(([n, t, d]) => <article key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></article>)}</div><div className="responsibility"><CircleAlert /><p><b>Responsible-use note:</b> AgriSphere provides model-based decision support. It does not guarantee crop success, replace soil testing or substitute for qualified local agronomic advice.</p></div><Link className="button" to="/insights">View model insights <ArrowRight /></Link></div>;
}

function TeamCard({ designation, name, photo }: { designation: string; name: string; photo?: string }) {
  return <motion.article className="team-profile-card" whileHover={{ y: -4 }}>{photo ? <div className="team-profile-photo"><img src={photo} alt={`${name}, ${designation}`} /></div> : <div className="team-profile-photo anonymous-profile" role="img" aria-label="Anonymous profile picture"><UserRound /></div>}<span>{designation}</span><h2>{name}</h2></motion.article>;
}

function TeamPage() {
  return <div className="page-shell inner-page team-page"><div className="page-heading"><div><span>AgriSphere Team</span><h1>Meet the team</h1></div><div className="heading-icon"><UserRound /></div></div><section className="team-hierarchy" aria-label="AgriSphere team hierarchy"><div className="team-level mentor-level"><TeamCard designation="Mentor" name="Danish Sir" /></div><div className="team-connector team-split" aria-hidden="true"><span /></div><div className="team-level"><TeamCard designation="Member 1" name="Mudassir Ansari" photo="/team/mudassir-ansari.png" /><TeamCard designation="Member 2" name="Atharva Samble" photo="/team/atharva-samble.jpeg" /></div><div className="team-connector team-merge" aria-hidden="true"><span /></div><div className="team-connector team-split" aria-hidden="true"><span /></div><div className="team-level"><TeamCard designation="Member 3" name="Umar Ansari" photo="/team/umar-ansari.jpeg" /><TeamCard designation="Member 4" name="Rayyan Ansari" photo="/team/rayyan-ansari.jpeg" /></div></section></div>;
}

function Footer() {
  return <footer><div className="page-shell footer-grid"><div><Brand /><p>Connected agricultural intelligence with real model outputs.</p></div><div><b>Crop workflow</b><Link to="/farm-location">Farm location</Link><Link to="/weather">Weather</Link><Link to="/recommend">Recommendation</Link></div><div><b>Health workflow</b><Link to="/disease">Disease detection</Link><Link to="/dashboard">Dashboard</Link><Link to="/about">About</Link></div><div><b>Important</b><p>Decision support only. Combine outputs with soil tests and local agronomic guidance.</p></div></div><div className="footer-bottom page-shell"><span>© 2026 AgriSphere</span><span>Member systems integrated through FastAPI</span></div></footer>;
}

export default function AgriSphereApp() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  usePageLanguage(language);
  useEffect(() => { setMounted(true); const saved = localStorage.getItem("agrisphere-theme"); const enabled = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; setDark(enabled); document.documentElement.dataset.theme = enabled ? "dark" : "light"; }, []);
  const toggleTheme = () => setDark((current) => { const next = !current; document.documentElement.dataset.theme = next ? "dark" : "light"; localStorage.setItem("agrisphere-theme", next ? "dark" : "light"); return next; });
  if (!mounted) return <div className="app-loading" aria-label="Loading AgriSphere"><Leaf /><span /></div>;
  return <BrowserRouter><Shell dark={dark} language={language} onLanguage={setLanguage} onTheme={toggleTheme}><Routes><Route path="/" element={<HomePage />} /><Route path="/farm-location" element={<Navigate to="/recommend" replace />} /><Route path="/recommend" element={<RecommendationPage />} /><Route path="/disease" element={<DiseasePage />} /><Route path="/weather" element={<WeatherPage />} /><Route path="/insights" element={<InsightsPage />} /><Route path="/dashboard" element={<DashboardPage />} /><Route path="/team" element={<TeamPage />} /><Route path="/about" element={<AboutPage />} /><Route path="*" element={<HomePage />} /></Routes></Shell></BrowserRouter>;
}
