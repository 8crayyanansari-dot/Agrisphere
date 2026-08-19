"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, ArrowRight, BarChart3, BrainCircuit, Camera, Check, ChevronRight,
  CircleAlert, CloudRain, Compass, Droplets, FlaskConical, Gauge, Globe2,
  ImagePlus, Leaf, LocateFixed, MapPin, Menu, Moon, Mountain, Navigation,
  RefreshCw, Search, Sparkles, Sprout, Sun, ThermometerSun, Upload, Wind, X,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { demoMode, detectDisease, predictCrop, type FarmInput, type PredictionResult } from "./lib/api";
import { sampleFarm, samplePrediction, sampleWeather } from "./lib/demo";

const FarmMap = dynamic(() => import("./components/FarmMap"), { ssr: false });

const navItems = [
  ["/", "Home"], ["/recommend", "Crop Recommendation"], ["/disease", "Disease Detection"],
  ["/weather", "Weather"], ["/insights", "Insights"], ["/dashboard", "Dashboard"], ["/about", "About"],
];

const friendlyNames: Record<string, string> = {
  N: "Soil nitrogen", P: "Soil phosphorus", K: "Soil potassium", ph: "Soil pH",
  rainfall_temp_ratio: "Rainfall relative to temperature",
  humidity_rainfall: "Combined humidity and rainfall",
  elevation_temperature: "Combined elevation and temperature",
  elevation_m: "Farm elevation", rainfall: "Rainfall", humidity: "Humidity",
};

const fieldGroups = [
  {
    title: "Soil profile", kicker: "Step 1 of 3", icon: FlaskConical,
    description: "Enter recent soil-test values. AgriSphere never guesses unavailable soil measurements.",
    fields: [
      ["N", "Nitrogen", "kg/ha", 0, 200, "Amount of nitrogen available in the soil"],
      ["P", "Phosphorus", "kg/ha", 0, 150, "Plant-available phosphorus"],
      ["K", "Potassium", "kg/ha", 0, 250, "Plant-available potassium"],
      ["ph", "Soil pH", "pH", 0, 14, "Acidity or alkalinity of the soil"],
    ],
  },
  {
    title: "Weather conditions", kicker: "Step 2 of 3", icon: CloudRain,
    description: "Use verified recent or seasonal conditions for the farm—not a distant city average.",
    fields: [
      ["temperature", "Temperature", "°C", -30, 60, "Average temperature"],
      ["humidity", "Humidity", "%", 0, 100, "Relative humidity"],
      ["rainfall", "Rainfall", "mm", 0, 500, "Rainfall for the model period"],
      ["wind_speed_2m_ms", "Wind at 2 m", "m/s", 0, 40, "Near-surface wind speed"],
      ["wind_speed_50m_ms", "Wind at 50 m", "m/s", 0, 80, "Higher-level wind speed"],
      ["surface_pressure_kpa", "Surface pressure", "kPa", 50, 110, "Atmospheric pressure at surface"],
      ["solar_radiation_mj_m2_day", "Solar radiation", "MJ/m²/day", 0, 50, "Daily solar energy"],
    ],
  },
  {
    title: "Farm location", kicker: "Step 3 of 3", icon: MapPin,
    description: "Choose the farm on the map, use GPS, or enter coordinates manually.",
    fields: [
      ["latitude", "Latitude", "°", -90, 90, "North/south coordinate"],
      ["longitude", "Longitude", "°", -180, 180, "East/west coordinate"],
      ["elevation_m", "Elevation", "m", -500, 9000, "Farm height above sea level"],
    ],
  },
] as const;

function Brand() {
  return <Link className="brand" to="/" aria-label="AgriSphere home"><span className="brand-mark"><Leaf size={19} /><span /></span><span>Agri<span>Sphere</span></span></Link>;
}

function Navbar({ dark, onTheme }: { dark: boolean; onTheme: () => void }) {
  const [open, setOpen] = useState(false);
  return <header className="navbar">
    <div className="nav-inner">
      <Brand />
      <nav className={open ? "nav-links open" : "nav-links"} aria-label="Main navigation">
        {navItems.map(([to, label]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => isActive ? "active" : ""}>{label}</NavLink>)}
      </nav>
      <div className="nav-actions">
        <button className="icon-button" onClick={onTheme} aria-label={dark ? "Use light mode" : "Use dark mode"}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        <Link className="button button-small desktop-cta" to="/recommend">Get recommendation <ArrowRight size={16} /></Link>
        <button className="icon-button mobile-menu" onClick={() => setOpen(!open)} aria-label="Open menu">{open ? <X /> : <Menu />}</button>
      </div>
    </div>
  </header>;
}

function DemoBanner() {
  if (!demoMode) return null;
  return <div className="demo-banner"><CircleAlert size={15} /> Demo mode: crop results are a captured output from the delivered model; weather is sample data and disease diagnosis is disabled.</div>;
}

function Shell({ children, dark, onTheme }: { children: React.ReactNode; dark: boolean; onTheme: () => void }) {
  return <><Navbar dark={dark} onTheme={onTheme} /><DemoBanner /><main>{children}</main><Footer /></>;
}

function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return <div className="section-title"><span>{eyebrow}</span><h2>{title}</h2>{text && <p>{text}</p>}</div>;
}

function HomePage() {
  return <>
    <section className="hero">
      <img src="/agrisphere-hero.png" alt="Aerial view of cultivated fields at sunrise with a subtle agricultural data grid" />
      <div className="hero-overlay" />
      <div className="hero-content page-shell">
        <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }}>
          <div className="eyebrow-light"><Sparkles size={15} /> AI-powered agricultural intelligence</div>
          <h1>Grow Smarter.<br />Decide Better.<br /><em>Farm with AI.</em></h1>
          <p>AgriSphere combines soil, weather, location and machine learning to help you make smarter crop decisions.</p>
          <div className="hero-actions">
            <Link className="button button-bright" to="/recommend">Get crop recommendation <ArrowRight size={18} /></Link>
            <Link className="button button-ghost" to="/disease"><Camera size={18} /> Detect crop disease</Link>
          </div>
        </motion.div>
        <motion.div className="hero-intel" initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .25 }}>
          <div className="intel-head"><span><BrainCircuit size={18} /> AgriSphere Intelligence</span><i>MODEL READY</i></div>
          <div className="intel-orbit"><div><Leaf /><b>Soil</b></div><div><CloudRain /><b>Weather</b></div><div><MapPin /><b>Location</b></div><span><Sparkles /><strong>AI</strong></span></div>
          <div className="intel-foot"><span>Explainable predictions</span><span>•</span><span>Top 5 crops</span></div>
        </motion.div>
      </div>
    </section>

    <section className="primary-actions section-pad page-shell">
      <SectionTitle eyebrow="Start here" title="What can AgriSphere do for you?" text="Choose one of the two core AI tools. Each path is designed to give farmers a clear answer—not a confusing dashboard." />
      <div className="action-grid">
        <motion.article whileHover={{ y: -6 }} className="action-card crop-action">
          <div className="action-number">01</div><div className="action-icon"><Sprout /></div>
          <h3>Find the Right Crop</h3><p>Select your farm location and let AgriSphere analyze soil, weather and environmental conditions to recommend suitable crops.</p>
          <div className="action-flow"><span>Select location</span><ChevronRight /><span>AI recommendation</span><ChevronRight /><span>Why this crop?</span></div>
          <Link className="button" to="/recommend">Select farm location <ArrowRight size={17} /></Link>
        </motion.article>
        <motion.article whileHover={{ y: -6 }} className="action-card disease-action">
          <div className="action-number">02</div><div className="action-icon"><Camera /></div>
          <h3>Check Crop Health</h3><p>Upload a clear crop photo and connect it to AgriSphere&apos;s disease model for possible disease detection.</p>
          <div className="action-flow"><span>Upload photo</span><ChevronRight /><span>AI analysis</span><ChevronRight /><span>Health result</span></div>
          <Link className="button button-earth" to="/disease">Upload crop image <ArrowRight size={17} /></Link>
        </motion.article>
      </div>
    </section>

    <section className="how section-pad">
      <div className="page-shell"><SectionTitle eyebrow="Simple by design" title="From farm conditions to a clear decision" />
        <div className="steps-row">{[
          ["01", "Enter farm conditions", "Soil, weather and location"], ["02", "AI crop prediction", "Top five model matches"],
          ["03", "Understand why", "SHAP factors in plain language"], ["04", "Explore changes", "Test better-informed scenarios"],
        ].map(([n, t, d], i) => <div className="process-step" key={n}><span>{n}</span><div><h3>{t}</h3><p>{d}</p></div>{i < 3 && <ArrowRight className="process-arrow" />}</div>)}</div>
      </div>
    </section>

    <section className="feature-band section-pad page-shell">
      <div className="feature-copy"><span className="pill">Explainable AI</span><h2>A recommendation you can understand.</h2><p>AgriSphere does not stop at a crop name. It shows which measurements moved the model toward or away from a recommendation, while clearly separating model behavior from agricultural causation.</p><Link to="/insights">Explore model insights <ArrowRight size={16} /></Link></div>
      <ShapPreview result={samplePrediction} compact />
    </section>
  </>;
}

function NumberField({ field, input, onChange }: { field: readonly [string, string, string, number, number, string]; input: FarmInput; onChange: (key: string, value: number) => void }) {
  const [key, label, unit, min, max, help] = field;
  const value = input[key];
  const invalid = Number.isNaN(value) || value < min || value > max;
  return <label className={invalid ? "field invalid" : "field"}>
    <span className="field-head"><b>{label}</b><small>{help}</small></span>
    <span className="input-wrap"><input type="number" value={value} min={min} max={max} step="any" onChange={(e) => onChange(key, Number(e.target.value))} aria-invalid={invalid} /><i>{unit}</i></span>
    {invalid && <em>Enter a value between {min} and {max}.</em>}
  </label>;
}

function RecommendationPage() {
  const [step, setStep] = useState(0);
  const [input, setInput] = useState<FarmInput>({ ...sampleFarm });
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const group = fieldGroups[step];
  const update = (key: string, value: number) => setInput((current) => ({ ...current, [key]: value }));
  const groupValid = group.fields.every(([key, , , min, max]) => Number.isFinite(input[key]) && input[key] >= min && input[key] <= max);
  const useLocation = () => navigator.geolocation?.getCurrentPosition(
    ({ coords }) => setInput((current) => ({ ...current, latitude: Number(coords.latitude.toFixed(6)), longitude: Number(coords.longitude.toFixed(6)), elevation_m: coords.altitude ?? current.elevation_m })),
    () => setError("Location access was unavailable. Select the farm on the map or enter coordinates."),
  );
  const submit = async () => {
    setError(""); setLoading(true); setResult(null);
    try { setResult(await predictCrop(input)); } catch (err) { setError(err instanceof Error ? err.message : "Unable to generate recommendation."); }
    finally { setLoading(false); }
  };

  return <div className="page-shell inner-page">
    <div className="page-heading"><div><span>Crop Recommendation</span><h1>Find the right crop for your farm</h1><p>Complete three short steps. Available data can come from an API later; unavailable soil values must be entered from a soil test.</p></div><div className="heading-icon"><Sprout /></div></div>
    <div className="stepper" aria-label="Recommendation form progress">{fieldGroups.map((item, index) => <button key={item.title} className={index === step ? "active" : index < step ? "done" : ""} onClick={() => setStep(index)}><span>{index < step ? <Check /> : index + 1}</span><b>{item.title}</b></button>)}</div>

    <div className="recommend-layout">
      <motion.section key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="form-card">
        <div className="form-title"><span><group.icon /></span><div><small>{group.kicker}</small><h2>{group.title}</h2><p>{group.description}</p></div></div>
        {step === 2 && <div className="location-tools"><button className="button button-secondary" onClick={useLocation}><LocateFixed size={17} /> Use my location</button><span><Search size={15} /> Location search will connect to the environmental API.</span></div>}
        <div className="fields-grid">{group.fields.map((field) => <NumberField key={field[0]} field={field} input={input} onChange={update} />)}</div>
        {step === 2 && <FarmMap latitude={input.latitude} longitude={input.longitude} onSelect={(lat, lng) => setInput((current) => ({ ...current, latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) }))} />}
        {error && <div className="error-box"><CircleAlert />{error}</div>}
        <div className="form-actions"><button className="button button-secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>{step < 2 ? <button className="button" disabled={!groupValid} onClick={() => setStep(step + 1)}>Continue <ArrowRight /></button> : <button className="button" disabled={!groupValid || loading} onClick={submit}>{loading ? <><RefreshCw className="spin" /> Analyzing conditions…</> : <>Generate recommendation <Sparkles /></>}</button>}</div>
      </motion.section>
      <aside className="input-summary"><span className="summary-kicker">Farm profile</span><h3>Current conditions</h3>{[
        [Leaf, "Soil", `N ${input.N} · P ${input.P} · K ${input.K} · pH ${input.ph}`],
        [ThermometerSun, "Weather", `${input.temperature}°C · ${input.humidity}% humidity`],
        [CloudRain, "Water", `${input.rainfall} mm rainfall`],
        [MapPin, "Location", `${input.latitude.toFixed(3)}, ${input.longitude.toFixed(3)}`],
      ].map(([Icon, label, value]) => <div className="summary-row" key={String(label)}><span><Icon /></span><div><small>{String(label)}</small><b>{String(value)}</b></div></div>)}<div className="source-note"><CircleAlert /> Soil values shown are farmer-provided sample inputs—not inferred from coordinates.</div></aside>
    </div>

    <AnimatePresence>{result && <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="result-section">
      <div className="result-hero"><div><span className="pill"><Sparkles /> Model recommendation</span><h2>{result.recommended_crop}</h2><p>{result.confidence.message}</p></div><div className="score-ring" style={{ "--score": `${result.probability * 100 * 3.6}deg` } as React.CSSProperties}><span><b>{(result.probability * 100).toFixed(1)}%</b><small>model score</small></span></div></div>
      {result.demo && <div className="result-demo">Captured model output for the default sample farm. Connect the API before treating edited inputs as a new prediction.</div>}
      <div className="result-grid"><div className="panel"><div className="panel-head"><div><small>Ranked output</small><h3>Top crop matches</h3></div><BarChart3 /></div><div className="prob-list">{result.top_crops.map((crop) => <div key={crop.crop}><span><b>{crop.rank}</b><strong>{crop.crop}</strong><em>{(crop.probability * 100).toFixed(2)}%</em></span><i><u style={{ width: `${Math.max(crop.probability * 100, 1)}%` }} /></i></div>)}</div></div><ShapPreview result={result} /></div>
      <div className="result-actions"><button className="button button-secondary" onClick={() => { setResult(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}><RefreshCw /> Try other conditions</button><button className="button" onClick={() => navigate("/insights")}>Explore model insights <ArrowRight /></button></div>
    </motion.section>}</AnimatePresence>
  </div>;
}

function ShapPreview({ result, compact = false }: { result: PredictionResult; compact?: boolean }) {
  const factors = [...result.explanation.positive_factors.slice(0, compact ? 3 : 5), ...result.explanation.negative_factors.slice(0, compact ? 2 : 5)];
  const max = Math.max(...factors.map((factor) => Math.abs(factor.shap_contribution)));
  return <div className={compact ? "shap-card compact" : "panel shap-card"}><div className="panel-head"><div><small>SHAP explainability</small><h3>Why {result.recommended_crop}?</h3></div><BrainCircuit /></div><p className="shap-intro">These conditions changed the model&apos;s preference for this crop.</p><div className="shap-list">{factors.map((factor) => { const positive = factor.shap_contribution > 0; return <div key={factor.feature}><span><b>{friendlyNames[factor.feature] || factor.feature.replaceAll("_", " ")}</b><em className={positive ? "positive" : "negative"}>{positive ? "+" : ""}{factor.shap_contribution.toFixed(4)}</em></span><i className={positive ? "positive" : "negative"}><u style={{ width: `${Math.abs(factor.shap_contribution) / max * 100}%` }} /></i></div>; })}</div><small className="disclaimer">{result.explanation.disclaimer}</small></div>;
}

function DiseasePage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!file) return setPreview(""); const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  const choose = (selected?: File) => { setError(""); if (!selected) return; if (!selected.type.startsWith("image/")) return setError("Please choose a JPG, PNG or WebP image."); if (selected.size > 10 * 1024 * 1024) return setError("Image size must be below 10 MB."); setFile(selected); };
  const analyze = async () => { if (!file) return; setLoading(true); setError(""); try { await detectDisease(file); } catch (err) { setError(err instanceof Error ? err.message : "We couldn't analyze this image."); } finally { setLoading(false); } };
  return <div className="page-shell inner-page disease-page"><div className="page-heading"><div><span>Disease Detection</span><h1>Check your crop&apos;s health</h1><p>Upload a clear photo of one affected leaf. Your image stays in the browser until you choose Analyze.</p></div><div className="heading-icon earth"><Camera /></div></div>
    <div className="disease-layout"><section className="upload-card">
      {!preview ? <div className="drop-zone" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files[0]); }} onClick={() => inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}><span><ImagePlus /></span><h2>Upload a clear crop image</h2><p>Drag and drop, or choose a photo from your device.</p><button className="button button-earth"><Upload /> Choose image</button><small>JPG, PNG or WebP · Maximum 10 MB</small></div> : <div className="image-preview"><img src={preview} alt="Selected crop for disease analysis" /><div className="preview-actions"><div><b>{file?.name}</b><small>{file && (file.size / 1024 / 1024).toFixed(2)} MB</small></div><button className="icon-button" onClick={() => setFile(null)} aria-label="Remove image"><X /></button></div></div>}
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={(e) => choose(e.target.files?.[0])} />
      {error && <div className="error-box"><CircleAlert />{error}</div>}
      {file && <button className="button button-earth analyze-button" onClick={analyze} disabled={loading}>{loading ? <><RefreshCw className="spin" /> Analyzing crop…</> : <><BrainCircuit /> Analyze disease</>}</button>}
    </section><aside className="disease-guide"><span className="pill earth"><Camera /> Better photo, better analysis</span><h2>Photo checklist</h2>{["Use natural, even lighting", "Focus on one affected leaf", "Keep the leaf large in the frame", "Avoid blur, shadows and filters"].map((item) => <p key={item}><Check />{item}</p>)}<div className="backend-status"><span><Activity /></span><div><b>Disease model not connected</b><p>The upload workflow is ready. Member 2 must provide the CNN model endpoint before AgriSphere can return a diagnosis.</p></div></div></aside></div>
  </div>;
}

function DashboardPage() {
  const cards = [
    [MapPin, "Current location", "12.972, 77.595", "Sample farm"], [ThermometerSun, "Temperature", "20.9°C", "Sample input"],
    [Droplets, "Humidity", "82%", "Sample input"], [CloudRain, "Rainfall", "202.9 mm", "Sample input"],
    [FlaskConical, "Soil condition", "pH 6.5", "Farmer-provided"], [Sprout, "Recommended crop", "Rice", "Captured model output"],
    [Gauge, "Model confidence", "Moderate", "95.9% model score"],
  ];
  return <div className="page-shell inner-page"><div className="page-heading"><div><span>Farm overview</span><h1>Good morning, Farmer <span aria-hidden>👋</span></h1><p>A decision-focused view of the current sample farm. No trends are shown because no time-series backend is connected.</p></div></div><div className="metric-grid">{cards.map(([Icon, label, value, note]) => <motion.article whileHover={{ y: -4 }} className="metric-card" key={String(label)}><span><Icon /></span><small>{String(label)}</small><strong>{String(value)}</strong><p>{String(note)}</p></motion.article>)}</div><div className="dashboard-grid"><div className="panel dashboard-recommend"><span className="pill"><Sparkles /> AI insight</span><h2>Rice is the strongest model match for this sample profile.</h2><p>Rainfall relative to temperature, the combined humidity–rainfall signal and nitrogen were the largest positive SHAP contributors.</p><Link to="/recommend">View full explanation <ArrowRight /></Link></div><WeatherChart /></div></div>;
}

function WeatherChart() {
  return <div className="panel chart-panel"><div className="panel-head"><div><small>Demonstration data</small><h3>Seven-day weather preview</h3></div><CloudRain /></div><ResponsiveContainer width="100%" height={250}><AreaChart data={sampleWeather}><defs><linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d49545" stopOpacity={.45} /><stop offset="100%" stopColor="#d49545" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="4 4" vertical={false} stroke="var(--line)" /><XAxis dataKey="day" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip /><Area type="monotone" dataKey="temperature" stroke="#d49545" strokeWidth={3} fill="url(#tempFill)" /></AreaChart></ResponsiveContainer><small className="disclaimer">Sample visualization only—not a live forecast.</small></div>;
}

function WeatherPage() {
  return <div className="page-shell inner-page"><div className="page-heading"><div><span>Environmental Intelligence</span><h1>Weather context for better decisions</h1><p>This screen is API-ready. Until a verified provider is connected, all charts are explicitly labelled as demonstration data.</p></div><div className="heading-icon amber"><CloudRain /></div></div><div className="weather-metrics">{[[ThermometerSun,"Temperature","20.9°C"],[Droplets,"Humidity","82%"],[CloudRain,"Rainfall","202.9 mm"],[Wind,"Wind at 2 m","1.67 m/s"],[Gauge,"Pressure","100.1 kPa"],[Sun,"Solar radiation","13.89 MJ/m²/day"]].map(([Icon,l,v])=><div key={String(l)}><Icon/><span><small>{String(l)}</small><b>{String(v)}</b></span></div>)}</div><div className="weather-grid"><WeatherChart /><div className="panel chart-panel"><div className="panel-head"><div><small>Demonstration data</small><h3>Rainfall and humidity</h3></div><Droplets /></div><ResponsiveContainer width="100%" height={250}><BarChart data={sampleWeather}><CartesianGrid strokeDasharray="4 4" vertical={false} stroke="var(--line)"/><XAxis dataKey="day" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Bar dataKey="rainfall" radius={[6,6,0,0]} fill="#2f7d58"/><Bar dataKey="humidity" radius={[6,6,0,0]} fill="#91b6a0"/></BarChart></ResponsiveContainer><small className="disclaimer">Sample visualization only—not a live observation.</small></div></div></div>;
}

function InsightsPage() {
  const importance = [{name:"Humidity",value:100},{name:"Potassium",value:86},{name:"Rainfall",value:81},{name:"Phosphorus",value:69},{name:"Nitrogen",value:64},{name:"NPK total",value:58}];
  return <div className="page-shell inner-page"><div className="page-heading"><div><span>Model Intelligence</span><h1>Understand the model, not just its answer</h1><p>Global patterns from the trained model and local SHAP factors serve different purposes. Neither proves agricultural causation.</p></div><div className="heading-icon"><BrainCircuit /></div></div><div className="insight-grid"><div className="panel chart-panel"><div className="panel-head"><div><small>Global model behavior</small><h3>Leading model drivers</h3></div><BarChart3 /></div><ResponsiveContainer width="100%" height={300}><BarChart layout="vertical" data={importance} margin={{left:20}}><CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="var(--line)"/><XAxis type="number" hide/><YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={90}/><Tooltip/><Bar dataKey="value" radius={[0,7,7,0]}>{importance.map((_,i)=><Cell key={i} fill={i===0?"#2f7d58":"#91b6a0"}/>)}</Bar></BarChart></ResponsiveContainer><small className="disclaimer">Relative display based on the delivered feature-importance report.</small></div><div className="panel model-card"><span className="pill"><Activity /> Validated model</span><h2>Random Forest</h2><div className="model-metrics"><div><strong>99.08%</strong><small>Unseen-location accuracy</small></div><div><strong>99.25%</strong><small>Macro F1</small></div><div><strong>0.0824</strong><small>Log loss</small></div><div><strong>433</strong><small>Holdout samples</small></div></div><p>The holdout used four locations not present in training. The dataset still contains only 20 repeated city locations, so external farm validation remains necessary.</p></div></div><section className="ai-flow"><SectionTitle eyebrow="Explainability" title="How the AI reaches a recommendation"/><div>{[[Leaf,"Your conditions"],[Globe2,"Soil + weather + location"],[BrainCircuit,"Machine-learning model"],[BarChart3,"SHAP explanation"],[Sprout,"Crop recommendation"]].map(([Icon,label],i)=><div key={String(label)}><span><Icon/></span><b>{String(label)}</b>{i<4&&<ArrowRight/>}</div>)}</div></section></div>;
}

function AboutPage() {
  return <div className="page-shell inner-page about-page"><div className="about-hero"><span className="pill"><Leaf /> Intelligence for Every Acre</span><h1>Built to make agricultural AI understandable.</h1><p>AgriSphere is a modular agriculture intelligence platform connecting crop recommendation, disease detection, weather risk and conversational guidance.</p></div><div className="team-grid">{[["01","Crop recommendation","Soil, weather and location-based model predictions with SHAP."],["02","Disease detection","Image classification workflow prepared for the Member 2 model."],["03","Weather and risk","Environmental intelligence and crop-specific risk outputs."],["04","AI and integration","FastAPI, database, maps, weather APIs and bilingual explanations."]].map(([n,t,d])=><article key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></article>)}</div><div className="responsibility"><CircleAlert/><p><b>Responsible-use note:</b> AgriSphere provides model-based decision support. It does not guarantee crop success, replace soil testing or substitute for qualified local agronomic advice.</p></div></div>;
}

function Footer() {
  return <footer><div className="page-shell footer-grid"><div><Brand /><p>AI-powered crop decisions with explanations farmers can understand.</p></div><div><b>Product</b><Link to="/recommend">Crop recommendation</Link><Link to="/disease">Disease detection</Link><Link to="/weather">Weather</Link></div><div><b>Learn</b><Link to="/insights">Model insights</Link><Link to="/about">About AgriSphere</Link><Link to="/dashboard">Dashboard</Link></div><div><b>Important</b><p>Decision support only. Always combine model output with soil tests and local agronomic guidance.</p></div></div><div className="footer-bottom page-shell"><span>© 2026 AgriSphere</span><span>Original product design · No third-party agricultural branding</span></div></footer>;
}

export default function AgriSphereApp() {
  const [mounted, setMounted] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => { setMounted(true); const saved = localStorage.getItem("agrisphere-theme"); const enabled = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches; setDark(enabled); document.documentElement.dataset.theme = enabled ? "dark" : "light"; }, []);
  const toggleTheme = () => setDark((current) => { const next = !current; document.documentElement.dataset.theme = next ? "dark" : "light"; localStorage.setItem("agrisphere-theme", next ? "dark" : "light"); return next; });
  if (!mounted) return <div className="app-loading" aria-label="Loading AgriSphere"><Leaf /><span /></div>;
  return <BrowserRouter><Shell dark={dark} onTheme={toggleTheme}><Routes><Route path="/" element={<HomePage />} /><Route path="/recommend" element={<RecommendationPage />} /><Route path="/disease" element={<DiseasePage />} /><Route path="/weather" element={<WeatherPage />} /><Route path="/insights" element={<InsightsPage />} /><Route path="/dashboard" element={<DashboardPage />} /><Route path="/about" element={<AboutPage />} /><Route path="*" element={<HomePage />} /></Routes></Shell></BrowserRouter>;
}
