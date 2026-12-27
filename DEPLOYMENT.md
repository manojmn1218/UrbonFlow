# UrbanFlow AI — Supabase + Render (Backend) + Vercel (Frontend) Deployment Guide

This guide connects **Supabase PostgreSQL** to UrbanFlow AI, deploys the **FastAPI + PyTorch ST-GNN backend** on **Render**, and deploys the **React/Vite frontend** on **Vercel**.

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

## Part 2: Deploy Backend on Render (`urbanflow-backend` Only)

1. Push this repository to GitHub (confirm `.env` and `backend/.env` remain untracked via `.gitignore`).
2. In the [Render Dashboard](https://dashboard.render.com), click **New → Blueprint** and select your GitHub repository (`manojmn1218/UrbonFlow`).
   Render reads [`render.yaml`](render.yaml) and deploys **only** the backend service:
   - **`urbanflow-backend`** (Python Web Service, Free Tier, `rootDir: backend`, CPU-only PyTorch, `PYTHON_VERSION=3.12.7`, single worker Uvicorn on `$PORT`, health check `/api/health`)
3. *(If you previously created a Render Blueprint that included `urbanflow-frontend`)*: syncing the updated Blueprint removes the old `urbanflow-frontend` static site while preserving `urbanflow-backend`, or you can manually open **only** `urbanflow-frontend` → **Settings → Delete Static Site** in Render Dashboard.
4. Set secret environment variables under `urbanflow-backend` → **Environment**:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CORS_ORIGINS` — `http://localhost:8080,http://localhost:5173,https://urbonflow.vercel.app` (plus any custom domain)
   - `CORS_ORIGIN_REGEX` — scoped to `^https://urbonflow(?:-[a-zA-Z0-9-]+)?\.vercel\.app$` so only your UrbanFlow Vercel production and preview deployments are allowed
   - *(Optional)* `GOOGLE_MAPS_API_KEY`, `TOMTOM_API_KEY`
5. Note your deployed Render backend URL (e.g. `https://urbanflow-backend.onrender.com`).

---

## Part 3: Deploy Frontend on Vercel

1. Go to [https://vercel.com/new](https://vercel.com/new) and import your GitHub repository (`manojmn1218/UrbonFlow`).
2. Vercel auto-detects [`vercel.json`](vercel.json):
   - **Framework Preset:** `Vite`
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **SPA Routing:** Rewrites `/(.*)` → `/index.html` cleanly
3. Under **Environment Variables**, add for **Production** (and **Preview** if desired):
   - `VITE_API_BASE_URL` = `https://urbanflow-backend.onrender.com` *(your real Render backend URL — **NO trailing `/` and NO `/api`**)*
   - *(Optional)* `VITE_SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - *(Optional)* `VITE_SUPABASE_ANON_KEY` = `<your-anon-key>`
4. Click **Deploy**. Once live, if you attach a custom domain to Vercel, add that exact `https://yourdomain.com` origin to `CORS_ORIGINS` on `urbanflow-backend` in Render.

---

## Part 4: Verify Live Deployment

1. Open `https://<your-backend>.onrender.com/api/health`:
   - Confirm `"status": "ok"`, `"model_ready": true`, and `"supabase": { "connected": true }`.
2. Open `https://<your-backend>.onrender.com/api/db/status`:
   - Confirm row counts match (`8` corridors, `40` sub-locations, `17536` observations).
3. Open `https://<your-app>.vercel.app/`:
   - Confirm the header pill shows **Supabase Live** or **ST-GNN Live** (not **Local Mode**).
   - Switch between **Dark**, **Mixed**, and **Bright** themes, test searching Bengaluru sub-locations, and calculate routes (A → B) in **Live GIS Map**.

> **Note on Render Free Tier:** Free web services spin down after 15 minutes of inactivity. The first request after sleeping can take ~30–50 seconds while the server wakes up and loads the 362 KB PyTorch ST-GNN weights. Retraining via `/api/model/train` is disabled in production to protect Free Tier memory limits.
