# UrbanFlow AI — Metropolitan Traffic Intelligence & Routing Platform

> **An end-to-end Spatial-Temporal Graph Neural Network (ST-GNN) platform and real-time GIS digital twin for Bengaluru urban mobility, point-to-point trip optimization, historical traffic exploration, and cloud deployment on Supabase + Vercel (Frontend) + Render (Backend).**

---

## Key Capabilities

### 1. Overview Command Deck
- **Citywide 8-Corridor Live Health Matrix:** Batch ST-GNN `+15m` speed, volume, and congestion forecast across all 8 trained Bengaluru nodes (`HEB`, `IND`, `KOR`, `WHI`, `BEL`, `HSR`, `JAY`, `KRP`) with a **Clear / Rain Stress** toggle and 1-click corridor focus.
- **KPI Telemetry Strip:** Live average speed, congestion load, active sensor probe rate, and forecast surge aligned to the selected horizon (`15m` / `30m` / `60m`).
- **24-Hour Velocity & Delay Dynamics:** Interactive SVG curve with filter modes (`both`, `speed`, `congestion`) and hover inspection.
- **Global Search & `Ctrl+K` Command Palette:** Instant jumping across all **8 corridors** and **40 sub-locations** (`48` trained Bengaluru spots), plus global places.

### 2. Live GIS Map & Point-to-Point Trip Planner
- **Clean Origin (A) → Destination (B) Navigation:** Stale route clearing on input clear/backspace, request-sequence race protection, swap control, human-readable duration formatting (e.g., `9h 06m`), and accurate dynamic route badges (`Fastest Route`, `Shortest Distance`, `Lowest Delay`, `Alternative Arterial`).
- **Toggleable 8 Trained Corridor Pins:** Green ST-GNN map markers with 1-click **Set Origin A** / **Set Dest B** actions.
- **Optimal Departure Time Advisor:** Compares `Now`, `+15m`, `+30m`, and `+60m` ETA windows and highlights the fastest departure slot.
- **Saved Favorite Routes & Share Summary:** Bookmark frequent trips to `localStorage` and copy formatted route summaries with one click.
- **Retina GIS Basemaps:** OpenStreetMap and Esri Satellite HD (Zoom 2–22 with `maxNativeZoom` upscaling).

### 3. AI Studio, Analytics & Diagnostics
- **Multi-Horizon Forecasting:** `+15m`, `+30m`, and `+60m` speed, volume, and congestion predictions with prescriptive signal-pacing guidance.
- **Historical Traffic Observations Explorer:** Paginated (20 rows/page), sortable, filterable (Corridor, Weather, Incidents Only), CSV-exportable table backed by **Supabase PostgreSQL** (with mtime-cached local CSV fallback).
- **Model Evaluation & Per-Corridor Accuracy Table:** Live held-out test metrics across all 8 corridors vs. Random Forest and Ridge Linear baselines.
- **ST-GNN What-If Scenario Simulator:** Adjust corridor node, speed, 15-min volume, weather severity, incident flag, and horizon to test live PyTorch CPU inference.
- **System Diagnostics Modal:** Click the header status pill (`Supabase Live` / `ST-GNN Live` / `Local Mode`) to inspect API connectivity, model weights, routing engine, and Supabase table row counts.

---

## Trained Bengaluru Network (48 Spots)

| Code | Corridor | Sub-Locations |
| :--- | :--- | :---: |
| `HEB` | Hebbal | 5 |
| `IND` | Indiranagar | 5 |
| `KOR` | Koramangala | 5 |
| `WHI` | Whitefield | 5 |
| `BEL` | Bellandur | 5 |
| `HSR` | HSR Layout | 5 |
| `JAY` | Jayanagar | 5 |
| `KRP` | KR Puram | 5 |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8 (split vendor/leaflet/icons chunks), Tailwind CSS, Lucide Icons |
| **GIS & Routing** | Leaflet 1.9, OpenStreetMap (Nominatim + OSRM) default; optional Google / TomTom APIs |
| **Backend API** | FastAPI, Uvicorn, Pydantic, Python |
| **ML Engine** | PyTorch ST-GNN (2-layer GRU + Spatial Diffusion Graph Convolution, 8 nodes) |
| **Database** | Supabase PostgreSQL (`supabase/schema.sql`, PostgREST HTTP client) with local CSV fallback |
| **Deployment** | Frontend on Vercel (`vercel.json`), Backend Web Service on Render (`render.yaml` — `urbanflow-backend`) |

---

## Quick Start (Local)

### 1. Backend
```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
python run.py
```

### 2. Frontend
```bash
# Root directory:
npm install
npm run dev
```
Open `http://localhost:8080`.

### 3. Production Build & Automated Tests
```bash
npm test
npm run build

# Backend tests:
python -m unittest discover -s backend/tests -v

# Dry-run Supabase seed verification (no credentials required):
python backend/seed_supabase.py --dry-run
```

---

## Supabase Database, Render Backend & Vercel Frontend Deployment

For step-by-step instructions covering:
- Running `supabase/schema.sql` and seeding `17,536` observations + `8` corridors + `40` sub-locations with `backend/seed_supabase.py`
- Environment variables (`VITE_API_BASE_URL` for Vercel; `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGINS`, `CORS_ORIGIN_REGEX`, optional `GOOGLE_MAPS_API_KEY` / `TOMTOM_API_KEY` for Render)
- Deploying the FastAPI backend via `render.yaml` on Render and the Vite frontend via `vercel.json` on Vercel

See [DEPLOYMENT.md](DEPLOYMENT.md).

---

## License

MIT License — see [LICENSE](LICENSE).
