-- =============================================================================
-- UrbanFlow AI — Supabase PostgreSQL Schema
-- Run this SQL once in your Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

-- 1. Trained Bengaluru ST-GNN Corridor Nodes (8 primary graph nodes)
CREATE TABLE IF NOT EXISTS public.corridors (
    code            TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    full_name       TEXT NOT NULL,
    address         TEXT NOT NULL,
    lat             DOUBLE PRECISION NOT NULL,
    lon             DOUBLE PRECISION NOT NULL,
    free_flow_speed REAL NOT NULL DEFAULT 50.0,
    avg_vol_15m     REAL NOT NULL DEFAULT 800.0,
    source          TEXT NOT NULL DEFAULT 'ST-GNN Trained Node',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Selectable Sub-Locations inside each trained corridor (40 real landmarks)
CREATE TABLE IF NOT EXISTS public.sub_locations (
    id              BIGSERIAL PRIMARY KEY,
    corridor_code   TEXT NOT NULL REFERENCES public.corridors(code) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    short_name      TEXT NOT NULL,
    landmark        TEXT NOT NULL,
    address         TEXT NOT NULL,
    lat             DOUBLE PRECISION NOT NULL,
    lon             DOUBLE PRECISION NOT NULL,
    source          TEXT NOT NULL DEFAULT 'ST-GNN Trained Node',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT sub_locations_corridor_name_unique UNIQUE (corridor_code, name)
);

CREATE INDEX IF NOT EXISTS idx_sub_locations_corridor
    ON public.sub_locations (corridor_code);

-- 3. Historical Traffic Observations (17,536 unified 8-corridor records)
CREATE TABLE IF NOT EXISTS public.traffic_observations (
    id                      BIGSERIAL PRIMARY KEY,
    timestamp               TIMESTAMPTZ NOT NULL,
    slot_key                TEXT NOT NULL,
    area                    TEXT NOT NULL REFERENCES public.corridors(code) ON DELETE RESTRICT,
    volume_15m              REAL NOT NULL,
    speed_kmph              REAL NOT NULL,
    target_volume_next_15m  REAL NOT NULL,
    target_speed_next_15m   REAL NOT NULL,
    weather_sev             REAL NOT NULL DEFAULT 0.0,
    incident_flag           REAL NOT NULL DEFAULT 0.0,
    has_explicit_next       REAL NOT NULL DEFAULT 0.0,
    data_status             TEXT NOT NULL DEFAULT 'SYNTHETIC',
    source_group            TEXT NOT NULL DEFAULT 'core_4',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT traffic_obs_unique_entry UNIQUE (timestamp, area, source_group)
);

CREATE INDEX IF NOT EXISTS idx_traffic_obs_area_ts
    ON public.traffic_observations (area, timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_traffic_obs_slot_key
    ON public.traffic_observations (slot_key);

CREATE INDEX IF NOT EXISTS idx_traffic_obs_weather
    ON public.traffic_observations (weather_sev);

CREATE INDEX IF NOT EXISTS idx_traffic_obs_incidents
    ON public.traffic_observations (incident_flag)
    WHERE incident_flag >= 0.5;

-- =============================================================================
-- Row Level Security (RLS)
-- Read-only public access for dashboard display; writes require service_role key
-- =============================================================================
ALTER TABLE public.corridors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sub_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.traffic_observations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read on corridors" ON public.corridors;
CREATE POLICY "Allow public read on corridors"
    ON public.corridors FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Allow public read on sub_locations" ON public.sub_locations;
CREATE POLICY "Allow public read on sub_locations"
    ON public.sub_locations FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Allow public read on traffic_observations" ON public.traffic_observations;
CREATE POLICY "Allow public read on traffic_observations"
    ON public.traffic_observations FOR SELECT
    USING (true);

-- Optional quick verification view for row counts
CREATE OR REPLACE VIEW public.urbanflow_summary AS
SELECT
    (SELECT COUNT(*) FROM public.corridors) AS corridor_count,
    (SELECT COUNT(*) FROM public.sub_locations) AS sub_location_count,
    (SELECT COUNT(*) FROM public.traffic_observations) AS observation_count;

GRANT SELECT ON public.urbanflow_summary TO anon, authenticated;
