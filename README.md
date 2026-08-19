# AgriSphere Frontend

Production-oriented React frontend for the AgriSphere agriculture intelligence platform.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Demo mode is enabled by default and clearly labels captured model output and sample weather data. Set `VITE_USE_DEMO_MODE=false` and `VITE_API_BASE_URL` when the FastAPI backend is available.

See `API_CONTRACT.md` for the expected backend endpoints and response shapes.
