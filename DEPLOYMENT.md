# UrbanFlow AI — Supabase & Render Deployment Guide

This guide connects **Supabase PostgreSQL** to UrbanFlow AI and deploys **both the FastAPI backend and React/Vite frontend** on the **Render Free Tier**.

> The app works seamlessly with **zero external keys** using OpenStreetMap (Nominatim + OSRM), local ST-GNN weights (`backend/models/stgnn_model.pt`), and automatic fallback to local CSV data until Supabase credentials are provided.

---

## Part 1: Set Up Supabase Database

1. Go to [https://supabase.com](https://supabase.com) and create a new project (choose **Singapore** or your nearest region).
2. In your Supabase Dashboard, open **SQL Editor → New Query**.
3. Copy and run the full contents of [`supabase/schema.sql`](supabase/schema.sql).
   This creates:
   - `public.corridors` — 8 Bengaluru ST-GNN graph nodes (`HEB`, `IND`, `KOR`, `WHI`, `BEL`, `HSR`, `JAY`, `KRP`)
   - `public.sub_locations` — 40 selectable real Bengaluru landmarks
   - `public.traffic_observations` — 17,536 historical traffic records
   - Read-only **Row Level Security (RLS)** policies for public dashboard reads; writes require `service_role`.
4. Go to **Project Settings → API** and copy:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **`anon` / `public` key**
   - **`service_role` key** (keep secret — backend & seed script only!)
5. Add them to `backend/.env`:
   ```env
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_ANON_KEY=<your-anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
   ```
6. Run the idempotent seed script once from the repo root:
   ```powershell
   python backend/seed_supabase.py
   ```
   Verify all counts printed at the end:
   - `corridors`: `8`
   - `sub_locations`: `40`
   - `traffic_observations`: `17536`

---

## Part 2: Deploy Both Backend & Frontend on Render (Free Tier)

### Option A — One-Click Blueprint (`render.yaml`)
1. Push this repository to GitHub (confirm `backend/.env` is untracked via `.gitignore`).
2. In the [Render Dashboard](https://dashboard.render.com), click **New → Blueprint**.
3. Select your GitHub repository (`manojmn1218/UrbonFlow`). Render reads [`render.yaml`](render.yaml) and prepares both services:
   - **`urbanflow-backend`** (Python Web Service, Free Tier, `rootDir: backend`, CPU-only PyTorch, `PYTHON_VERSION=3.12.7`, single worker Uvicorn on `$PORT`, health check `/api/health`)
   - **`urbanflow-frontend`** (Static Site, Free Tier, `npm ci && npm run build`, publishes `dist/`, SPA rewrite `/* -> /index.html`)
4. Fill in the secret env vars when prompted (or afterwards under **Environment**):
   - **Backend (`urbanflow-backend`)**:
     - `SUPABASE_URL`
     - `SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `CORS_ORIGINS` — exact frontend URL (e.g. `https://urbanflow-frontend.onrender.com`)
     - *(Optional)* `GOOGLE_MAPS_API_KEY`, `TOMTOM_API_KEY`
   - **Frontend (`urbanflow-frontend`)**:
     - `VITE_API_BASE_URL` — exact backend URL with **no trailing slash or `/api`** (e.g. `https://urbanflow-backend.onrender.com`)
     - *(Optional)* `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
5. Click **Apply**. Once deployed, if Render assigned a slightly different URL suffix to either service:
   - Update `CORS_ORIGINS` on `urbanflow-backend` to match the real frontend URL.
   - Update `VITE_API_BASE_URL` on `urbanflow-frontend` to match the real backend URL and trigger a manual rebuild.

---

## Part 3: Verify Deployment

1. Open `https://<your-backend>.onrender.com/api/health`:
   - Confirm `"status": "ok"`, `"model_ready": true`, and `"supabase": { "connected": true }`.
2. Open `https://<your-backend>.onrender.com/api/db/status`:
   - Confirm row counts match (`8` corridors, `40` sub-locations, `17536` observations).
3. Open `https://<your-frontend>.onrender.com/`:
   - Confirm the header pill shows **Backend Live** / **Supabase Connected** (or **Local Fallback** before seeding).
   - Test searching sub-locations, calculating routes (A → B), and switching tabs.

> **Note on Render Free Tier:** Free web services spin down after 15 minutes of inactivity. The first request after sleeping can take ~30–50 seconds while the server wakes up and loads the 362 KB PyTorch ST-GNN weights. Retraining via `/api/model/train` is best done locally due to Free Tier's 512 MB RAM and ephemeral filesystem.
