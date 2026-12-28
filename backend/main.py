from collections import deque
import csv
from datetime import datetime
import os
from pathlib import Path
import threading
import time
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Path as FastApiPath, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

load_dotenv(Path(__file__).resolve().parent / ".env")
from pydantic import BaseModel, Field
from typing import Optional, List
import requests
import traffic_data
import tomtom_service
try:
    import google_service
    import ml_service
    import supabase_service
    import train_model
except ImportError:
    from backend import google_service, ml_service, supabase_service, train_model

_is_prod = os.getenv("ENVIRONMENT", "development").lower() == "production"


def _is_production() -> bool:
    return os.getenv("ENVIRONMENT", "development").lower() == "production"


app = FastAPI(
    title="UrbanFlow AI - Smart City Traffic Prediction Engine",
    version="1.1.0",
    description="Backend API powering metropolitan traffic telemetry, ST-GNN inference, Supabase persistence, and spatial congestion analytics.",
    docs_url=None if _is_prod else "/docs",
    redoc_url=None if _is_prod else "/redoc",
    openapi_url=None if _is_prod else "/openapi.json",
)

_RATE_LOCK = threading.Lock()
_RATE_BUCKETS: dict[str, deque[float]] = {}
_RATE_WINDOW_SEC = 60.0
_MAX_RATE_CLIENTS = 2000


def _extract_client_ip(request: Request) -> str:
    xff = request.headers.get("x-forwarded-for", "")
    if xff:
        first_ip = xff.split(",")[0].strip()
        if first_ip:
            return first_ip[:64]
    if request.client and request.client.host:
        return request.client.host[:64]
    return "unknown"


def _rate_limit_for_path(path: str) -> Optional[int]:
    if os.getenv("RATE_LIMIT_ENABLED", "true").lower() != "true":
        return None
    if path in ("/", "/api/health"):
        return None
    if path.startswith("/api/routes/calculate") or path.startswith("/api/location/"):
        return max(1, int(os.getenv("RATE_LIMIT_EXTERNAL_PER_MIN", "60")))
    if path.startswith("/api/map/tile/"):
        return max(1, int(os.getenv("RATE_LIMIT_TILE_PER_MIN", "240")))
    if path.startswith("/api/"):
        return max(1, int(os.getenv("RATE_LIMIT_API_PER_MIN", "180")))
    return None


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next):
    path = request.url.path
    # Block oversized payloads or excessively long query strings to protect API & upstream quotas
    raw_cl = request.headers.get("content-length")
    if raw_cl:
        try:
            if int(raw_cl) > 16384:
                return JSONResponse(status_code=413, content={"detail": "Payload too large"})
        except ValueError:
            return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header"})

    if len(request.url.query) > 512:
        return JSONResponse(status_code=400, content={"detail": "Query string exceeds safety limit"})

    limit = None if request.method == "OPTIONS" else _rate_limit_for_path(path)
    if limit is not None:
        now = time.monotonic()
        bucket_key = f"{_extract_client_ip(request)}:{path.split('/')[2] if path.count('/') >= 2 else 'root'}"
        with _RATE_LOCK:
            if len(_RATE_BUCKETS) > _MAX_RATE_CLIENTS:
                cutoff = now - _RATE_WINDOW_SEC
                stale = [k for k, dq in _RATE_BUCKETS.items() if not dq or dq[-1] < cutoff]
                for k in stale:
                    _RATE_BUCKETS.pop(k, None)
            dq = _RATE_BUCKETS.setdefault(bucket_key, deque())
            cutoff = now - _RATE_WINDOW_SEC
            while dq and dq[0] < cutoff:
                dq.popleft()
            if len(dq) >= limit:
                retry_after = max(1, int(round(_RATE_WINDOW_SEC - (now - dq[0]))))
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded. Please retry shortly."},
                    headers={"Retry-After": str(retry_after)},
                )
            dq.append(now)

    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    response.headers.setdefault("X-Permitted-Cross-Domain-Policies", "none")
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
    if _is_production():
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    if path.startswith(("/api/settings/", "/api/health", "/api/db/")):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    return response


# Configurable CORS for local dev (Vite :5173/:8080) and UrbanFlow Vercel origins (added last so headers apply to errors too)
_raw_cors = os.getenv("CORS_ORIGINS", "*").strip()
_cors_origins = [o.strip().rstrip("/") for o in _raw_cors.split(",") if o.strip()] or ["*"]
if _is_prod:
    _cors_origins = [o for o in _cors_origins if o != "*"] or ["https://urbonflow.vercel.app"]
_raw_cors_regex = os.getenv("CORS_ORIGIN_REGEX", "").strip()
_cors_origin_regex = _raw_cors_regex or (
    r"^https://urbonflow(?:-[a-zA-Z0-9-]+)?\.vercel\.app$" if "*" not in _cors_origins else None
)
_allow_creds = "*" not in _cors_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_origin_regex=_cors_origin_regex,
    allow_credentials=_allow_creds,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Accept", "Content-Type", "Origin"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    print(f"Unhandled API error on {request.url.path}: {type(exc).__name__}")
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


class PredictionRequest(BaseModel):
    sensor_id: str = Field(..., min_length=1, max_length=32, pattern=r"^[A-Za-z0-9_-]+$")
    horizon: str = Field("15m", pattern=r"^(15m|30m|60m)$")


class TomTomKeyRequest(BaseModel):
    api_key: str = Field(..., min_length=1, max_length=256)


class GoogleKeyRequest(BaseModel):
    api_key: str = Field(..., min_length=1, max_length=256)


@app.get("/")
def root():
    if _is_production():
        return {
            "service": "UrbanFlow AI Backend",
            "status": "online",
            "version": "1.1.0",
        }
    endpoints = {
        "docs": "/docs",
        "health": "/api/health",
        "db_status": "/api/db/status",
        "corridors": "/api/corridors",
        "corridors_snapshot": "/api/corridors/snapshot",
        "observations": "/api/observations",
        "kpi": "/api/kpi",
        "zones": "/api/zones",
        "sensors": "/api/sensors",
        "routes": "/api/routes",
        "trends": "/api/analytics/trend",
        "hotspots": "/api/analytics/hotspots",
        "model_metrics": "/api/model/metrics",
        "area_predict": "/api/model/area-predict",
        "predict": "/api/predict",
        "location_search": "/api/location/search",
        "location_traffic": "/api/location/traffic",
        "calculate_routes": "/api/routes/calculate",
        "settings_tomtom": "/api/settings/tomtom",
        "settings_google": "/api/settings/google",
    }
    return {
        "service": "UrbanFlow AI Backend",
        "status": "online",
        "version": "1.1.0",
        "endpoints": endpoints,
    }


@app.get("/api/health")
def health_check():
    """Render health check endpoint reporting model and storage availability safely."""
    supa = supabase_service.health_check()
    if _is_production():
        return {
            "status": "ok",
            "model_ready": ml_service.is_model_ready(),
            "supabase": {
                "connected": bool(supa.get("connected")),
                "mode": supa.get("mode", "local_fallback"),
            },
            "routing_default": "OpenStreetMap (Nominatim + OSRM) + ST-GNN",
        }
    return {
        "status": "ok",
        "environment": os.getenv("ENVIRONMENT", "development"),
        "model_ready": ml_service.is_model_ready(),
        "supabase": supa,
        "google_maps_configured": bool(google_service.get_google_api_key()),
        "tomtom_configured": bool(tomtom_service.get_api_key()),
        "routing_default": "OpenStreetMap (Nominatim + OSRM) + ST-GNN",
    }


@app.get("/api/db/status")
def get_database_status():
    """Inspect Supabase connection status and table row counts without leaking secrets or error details."""
    st = supabase_service.get_status()
    if _is_production():
        return {
            "connected": bool(st.get("connected")),
            "mode": st.get("mode", "local_fallback"),
            "tables": st.get("tables", {}),
        }
    return st


def _local_corridors_payload():
    place_by_code = {p["code"]: p for p in tomtom_service.TRAINED_CORRIDOR_PLACES}
    subs_by_code = {}
    for sub in tomtom_service.TRAINED_SUB_LOCATION_PLACES:
        subs_by_code.setdefault(sub["code"], []).append({
            "name": sub["name"],
            "short_name": sub["name"].split(",")[0].strip(),
            "landmark": sub["address"].split(",")[0].strip(),
            "address": sub["address"],
            "lat": sub["lat"],
            "lon": sub["lon"],
            "source": sub["source"],
        })

    items = []
    for code, meta in train_model.AREA_META.items():
        place = place_by_code.get(code, {})
        items.append({
            "code": code,
            "name": meta["name"],
            "full_name": place.get("name", f"{meta['name']}, Bengaluru"),
            "address": place.get("address", ""),
            "lat": meta["lat"],
            "lon": meta["lon"],
            "free_flow_speed": meta["free_flow_speed"],
            "avg_vol_15m": meta.get("avg_vol_15m", 800.0),
            "source": place.get("source", "ST-GNN Trained Node"),
            "sub_locations": subs_by_code.get(code, []),
        })
    return items


@app.get("/api/corridors")
def get_corridors():
    """Return all 8 trained Bengaluru corridors and 40 sub-locations (Supabase with local fallback)."""
    remote = supabase_service.fetch_corridors_with_sub_locations()
    if remote:
        return {"source": "supabase", "count": len(remote), "corridors": remote}
    local = _local_corridors_payload()
    return {"source": "local_fallback", "count": len(local), "corridors": local}


_CSV_CACHE = {"mtime": None, "rows": []}


def _load_local_observations_cached():
    csv_path = train_model.UNIFIED_DATA_PATH
    if not csv_path.exists():
        return []
    mtime = csv_path.stat().st_mtime
    if _CSV_CACHE["mtime"] == mtime and _CSV_CACHE["rows"]:
        return _CSV_CACHE["rows"]

    rows = []
    with open(csv_path, "r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for r in reader:
            rows.append({
                "timestamp": r["timestamp"],
                "slot_key": r["slot_key"],
                "area": r["area"],
                "volume_15m": float(r["volume_15m"]),
                "speed_kmph": float(r["speed_kmph"]),
                "target_volume_next_15m": float(r["target_volume_next_15m"]),
                "target_speed_next_15m": float(r["target_speed_next_15m"]),
                "weather_sev": float(r["weather_sev"]),
                "incident_flag": float(r["incident_flag"]),
                "has_explicit_next": float(r["has_explicit_next"]),
                "data_status": r["data_status"],
                "source_group": r["source_group"],
            })
    # Newest first to match Supabase ordering
    rows.reverse()
    _CSV_CACHE["mtime"] = mtime
    _CSV_CACHE["rows"] = rows
    return rows


@app.get("/api/observations")
def get_observations(
    area: Optional[str] = Query(None, max_length=16, description="Optional corridor code filter (HEB..KRP)"),
    weather: Optional[str] = Query(None, max_length=24, description="Optional filter: clear, cloudy, light_rain, heavy_rain"),
    incident_only: bool = Query(False, description="When true, return only incident rows"),
    limit: int = Query(50, ge=1, le=200, description="Max rows to return"),
    offset: int = Query(0, ge=0, le=25000, description="Pagination offset"),
):
    """Return historical traffic observations from Supabase (or cached local CSV fallback)."""
    remote = supabase_service.fetch_observations(
        area=area,
        limit=limit,
        offset=offset,
        weather=weather,
        incident_only=incident_only,
    )
    if remote is not None and remote.get("total") is not None:
        return remote

    all_rows = _load_local_observations_cached()
    if not all_rows:
        return {"source": "local_fallback", "total": 0, "limit": limit, "offset": offset, "rows": []}

    area_filter = area.upper() if (area and area.upper() != "ALL") else None
    weather_map = {"clear": 0.0, "cloudy": 0.25, "light_rain": 0.6, "heavy_rain": 1.0}
    w_filter = weather_map.get(weather.lower()) if (weather and weather.lower() != "all") else None

    if not area_filter and w_filter is None and not incident_only:
        matched = all_rows
    else:
        matched = [
            r for r in all_rows
            if (not area_filter or r["area"] == area_filter)
            and (w_filter is None or abs(r["weather_sev"] - w_filter) < 0.05)
            and (not incident_only or r["incident_flag"] >= 0.5)
        ]

    total = len(matched)
    page = matched[offset: offset + limit]
    return {
        "source": "local_csv",
        "total": total,
        "limit": limit,
        "offset": offset,
        "rows": page,
    }


@app.get("/api/corridors/snapshot")
def get_corridors_snapshot(
    weather_sev: float = Query(0.0, ge=0.0, le=1.0, description="Weather severity 0.0 (Clear) to 1.0 (Heavy Rain)"),
    incident_flag: float = Query(0.0, ge=0.0, le=1.0, description="Incident flag 0.0 or 1.0"),
):
    """Run fast ST-GNN snapshot predictions for all 8 trained Bengaluru corridors."""
    snapshots = []
    for code, meta in train_model.AREA_META.items():
        pred = ml_service.predict_traffic(
            area=code,
            horizon="15m",
            weather_sev=weather_sev,
            incident_flag=incident_flag,
        )
        if pred:
            cong = pred["predicted_congestion"]
            status = "Critical" if cong >= 70 else ("Heavy" if cong >= 48 else ("Moderate" if cong >= 28 else "Optimal"))
            snapshots.append({
                "code": code,
                "name": meta["name"],
                "lat": meta["lat"],
                "lon": meta["lon"],
                "free_flow_speed": meta["free_flow_speed"],
                "predicted_speed_15m": pred["predicted_speed"],
                "predicted_volume_15m": pred["predicted_volume_15m"],
                "congestion_pct": cong,
                "status": status,
                "speed_change": pred["speed_change"],
                "confidence": pred["confidence"],
                "latency_ms": pred["inference_latency_ms"],
                "all_horizons": pred["all_horizons"],
            })
    return {
        "count": len(snapshots),
        "weather_sev": weather_sev,
        "incident_flag": incident_flag,
        "corridors": snapshots,
    }


@app.get("/api/kpi")
def get_kpi_metrics():
    return traffic_data.KPI_METRICS


@app.get("/api/zones")
def get_zones():
    return traffic_data.METRO_ZONES


@app.get("/api/sensors")
def get_sensors(zone_id: Optional[str] = Query(None, max_length=32, description="Filter by zone ID (e.g. downtown, harbor)")):
    if zone_id and zone_id != "all":
        return [s for s in traffic_data.SENSORS if s.get("zoneId") == zone_id]
    return traffic_data.SENSORS


@app.get("/api/sensors/{sensor_id}")
def get_sensor_detail(
    sensor_id: str = FastApiPath(..., min_length=1, max_length=32, pattern=r"^[A-Za-z0-9_-]+$"),
):
    sensor = next((s for s in traffic_data.SENSORS if s["id"].lower() == sensor_id.lower()), None)
    if not sensor:
        raise HTTPException(status_code=404, detail=f"Sensor '{sensor_id}' not found")
    return sensor


@app.get("/api/routes")
def get_traffic_routes():
    return traffic_data.TRAFFIC_ROUTES


@app.get("/api/analytics/trend")
def get_hourly_traffic_trend():
    return traffic_data.HOURLY_TRAFFIC_TREND


@app.get("/api/analytics/peak-hours")
def get_peak_hours():
    return traffic_data.PEAK_HOURS_DISTRIBUTION


@app.get("/api/analytics/hotspots")
def get_congestion_hotspots():
    return traffic_data.CONGESTION_HOTSPOTS


_EDA_CACHE = {"mtime": None, "summary": None, "hourly": {}}


def _compute_eda_cache():
    rows = _load_local_observations_cached()
    mtime = _CSV_CACHE["mtime"]
    if _EDA_CACHE["mtime"] == mtime and _EDA_CACHE["summary"] is not None:
        return _EDA_CACHE

    if not rows:
        return {"mtime": mtime, "summary": {"total_rows": 0, "weather_breakdown": [], "corridors": [], "weekday_vs_weekend": {}}, "hourly": {}}

    weather_buckets = {
        "Clear": {"spd": 0.0, "vol": 0.0, "n": 0},
        "Cloudy": {"spd": 0.0, "vol": 0.0, "n": 0},
        "Light Rain": {"spd": 0.0, "vol": 0.0, "n": 0},
        "Heavy Rain": {"spd": 0.0, "vol": 0.0, "n": 0},
    }
    day_buckets = {
        "weekday": {"spd": 0.0, "vol": 0.0, "n": 0},
        "weekend": {"spd": 0.0, "vol": 0.0, "n": 0},
    }
    corridor_buckets = {}
    hourly_all = {h: {"spd": 0.0, "vol": 0.0, "n": 0} for h in range(24)}
    hourly_area = {}
    total_incidents = 0

    for r in rows:
        sev = r["weather_sev"]
        if sev >= 0.9:
            wk = "Heavy Rain"
        elif sev >= 0.4:
            wk = "Light Rain"
        elif sev >= 0.1:
            wk = "Cloudy"
        else:
            wk = "Clear"
        wb = weather_buckets[wk]
        wb["spd"] += r["speed_kmph"]
        wb["vol"] += r["volume_15m"]
        wb["n"] += 1

        if r["incident_flag"] >= 0.5:
            total_incidents += 1

        ts_str = r["timestamp"].strip().replace("T", " ")[:19]
        try:
            dt = datetime.strptime(ts_str, "%Y-%m-%d %H:%M:%S")
            hour = dt.hour
            is_wknd = dt.weekday() >= 5
        except ValueError:
            hour = 12
            is_wknd = False

        dk = "weekend" if is_wknd else "weekday"
        day_buckets[dk]["spd"] += r["speed_kmph"]
        day_buckets[dk]["vol"] += r["volume_15m"]
        day_buckets[dk]["n"] += 1

        area = r["area"]
        cb = corridor_buckets.setdefault(area, {"spd": 0.0, "vol": 0.0, "n": 0, "inc": 0, "hr_spd": {}})
        cb["spd"] += r["speed_kmph"]
        cb["vol"] += r["volume_15m"]
        cb["n"] += 1
        if r["incident_flag"] >= 0.5:
            cb["inc"] += 1
        hs = cb["hr_spd"].setdefault(hour, [0.0, 0])
        hs[0] += r["speed_kmph"]
        hs[1] += 1

        ha = hourly_all[hour]
        ha["spd"] += r["speed_kmph"]
        ha["vol"] += r["volume_15m"]
        ha["n"] += 1

        ah = hourly_area.setdefault(area, {h: {"spd": 0.0, "vol": 0.0, "n": 0} for h in range(24)})
        ab = ah[hour]
        ab["spd"] += r["speed_kmph"]
        ab["vol"] += r["volume_15m"]
        ab["n"] += 1

    clear_avg = (weather_buckets["Clear"]["spd"] / weather_buckets["Clear"]["n"]) if weather_buckets["Clear"]["n"] else 0.0
    weather_out = []
    for label, b in weather_buckets.items():
        if b["n"] == 0:
            continue
        avg_spd = b["spd"] / b["n"]
        drop_pct = ((avg_spd - clear_avg) / clear_avg * 100.0) if clear_avg > 0 else 0.0
        weather_out.append({
            "condition": label,
            "count": b["n"],
            "avg_speed_kmph": round(avg_spd, 2),
            "avg_volume_15m": round(b["vol"] / b["n"], 1),
            "speed_delta_pct": round(drop_pct, 1),
        })

    corridors_out = []
    for code, b in sorted(corridor_buckets.items()):
        meta = train_model.AREA_META.get(code, {})
        slowest_hr = min(b["hr_spd"].items(), key=lambda kv: kv[1][0] / kv[1][1])[0] if b["hr_spd"] else 18
        corridors_out.append({
            "code": code,
            "name": meta.get("name", code),
            "rows": b["n"],
            "avg_speed_kmph": round(b["spd"] / b["n"], 2),
            "avg_volume_15m": round(b["vol"] / b["n"], 1),
            "incidents": b["inc"],
            "incident_rate_pct": round(b["inc"] / b["n"] * 100.0, 2),
            "peak_congestion_hour": f"{slowest_hr:02d}:00",
        })

    hourly_profiles = {
        "ALL": [
            {
                "hour": f"{h:02d}:00",
                "avg_speed_kmph": round(v["spd"] / v["n"], 1),
                "avg_volume_15m": round(v["vol"] / v["n"], 1),
                "samples": v["n"],
            }
            for h, v in sorted(hourly_all.items())
            if v["n"] > 0
        ]
    }
    for code, hm in hourly_area.items():
        hourly_profiles[code] = [
            {
                "hour": f"{h:02d}:00",
                "avg_speed_kmph": round(v["spd"] / v["n"], 1),
                "avg_volume_15m": round(v["vol"] / v["n"], 1),
                "samples": v["n"],
            }
            for h, v in sorted(hm.items())
            if v["n"] > 0
        ]

    summary = {
        "total_rows": len(rows),
        "total_incidents": total_incidents,
        "incident_rate_pct": round(total_incidents / len(rows) * 100.0, 2),
        "weather_breakdown": weather_out,
        "weekday_vs_weekend": {
            k: {
                "samples": v["n"],
                "avg_speed_kmph": round(v["spd"] / v["n"], 2) if v["n"] else 0.0,
                "avg_volume_15m": round(v["vol"] / v["n"], 1) if v["n"] else 0.0,
            }
            for k, v in day_buckets.items()
        },
        "corridors": corridors_out,
    }
    _EDA_CACHE["mtime"] = mtime
    _EDA_CACHE["summary"] = summary
    _EDA_CACHE["hourly"] = hourly_profiles
    return _EDA_CACHE


@app.get("/api/analytics/dataset-summary")
def get_dataset_summary():
    """Return real empirical EDA statistics computed from the unified 8-corridor dataset."""
    return _compute_eda_cache()["summary"]


@app.get("/api/analytics/hourly-profile")
def get_hourly_profile(area: str = Query("ALL", max_length=16, description="ALL or corridor code (HEB..KRP)")):
    """Return real 24-hour empirical average speed & volume curve for ALL or one corridor."""
    cache = _compute_eda_cache()
    key = area.upper() if area else "ALL"
    if key not in cache["hourly"]:
        raise HTTPException(status_code=404, detail=f"Unknown corridor code '{area}'. Use ALL or one of {sorted(train_model.AREA_META.keys())}.")
    return {
        "area": key,
        "profile": cache["hourly"][key],
    }


@app.get("/api/model/metrics")
def get_model_metrics():
    payload = ml_service.get_model_metrics_payload()
    if payload:
        dataset = dict(payload.get("dataset") or {})
        dataset.pop("source_file", None)
        dataset.pop("unified_file", None)
        return {
            **payload.get("ui_metrics", {}),
            "model_name": payload.get("model_name"),
            "trained_at": payload.get("trained_at"),
            "training_duration_sec": payload.get("training_duration_sec"),
            "dataset": dataset,
            "architecture": payload.get("architecture"),
            "evaluation": payload.get("evaluation"),
            "baselines": payload.get("baselines"),
            "training_history": payload.get("training_history"),
            "sample_trajectory": payload.get("sample_trajectory"),
        }
    return traffic_data.MODEL_METRICS


@app.get("/api/model/actual-vs-predicted")
def get_actual_vs_predicted():
    payload = ml_service.get_model_metrics_payload()
    if payload and payload.get("sample_trajectory"):
        return payload["sample_trajectory"]
    return traffic_data.ACTUAL_VS_PREDICTED_DATA


@app.get("/api/model/horizon-accuracy")
def get_horizon_accuracy():
    payload = ml_service.get_model_metrics_payload()
    if payload:
        spd = payload["evaluation"]["speed"]
        return [
            {
                "horizon": "15 Minutes (Direct Test)",
                "mae": f"{spd['mae']:.2f} km/h",
                "rmse": f"{spd['rmse']:.2f} km/h",
                "accuracy": f"{max(0.0, 100.0 - spd['mape_pct']):.1f}%",
                "confidence": "Verified Test Split",
            },
            {
                "horizon": "Volume Forecast (15m)",
                "mae": f"{payload['evaluation']['volume']['mae']:.1f} veh",
                "rmse": f"{payload['evaluation']['volume']['rmse']:.1f} veh",
                "accuracy": f"{max(0.0, 100.0 - payload['evaluation']['volume']['mape_pct']):.1f}%",
                "confidence": "Verified Test Split",
            },
        ]
    return traffic_data.HORIZON_ACCURACY


@app.post("/api/model/train")
def retrain_stgnn_model():
    """
    Re-run the PyTorch ST-GNN training pipeline on the 8-corridor Bengaluru dataset
    (HEB, IND, KOR, WHI, BEL, HSR, JAY, KRP) and reload updated weights into live inference.
    """
    if (
        os.getenv("ENVIRONMENT", "development").lower() == "production"
        and os.getenv("ALLOW_PROD_RETRAIN", "false").lower() != "true"
    ):
        raise HTTPException(
            status_code=403,
            detail="On-demand retraining is disabled in production to protect Render Free Tier memory limits. Run python backend/train_model.py locally and deploy updated weights.",
        )
    payload = train_model.train_and_evaluate()
    ml_service.invalidate_cache()
    ml_service.is_model_ready()
    return {
        "status": "trained",
        "model_name": payload.get("model_name"),
        "trained_at": payload.get("trained_at"),
        "training_duration_sec": payload.get("training_duration_sec"),
        "dataset": payload.get("dataset"),
        "architecture": payload.get("architecture"),
        "evaluation": payload.get("evaluation"),
        **payload.get("ui_metrics", {}),
        "sample_trajectory": payload.get("sample_trajectory"),
        "baselines": payload.get("baselines"),
    }


@app.get("/api/model/area-predict")
def predict_area_direct(
    area: str = Query("IND", max_length=16, description="Area code: HEB, IND, KOR, WHI, BEL, HSR, JAY, KRP"),
    volume_15m: Optional[float] = Query(None, ge=0.0, le=20000.0, description="Current 15-min vehicle volume"),
    speed_kmph: Optional[float] = Query(None, ge=0.0, le=200.0, description="Current corridor speed in km/h"),
    horizon: str = Query("15m", pattern=r"^(15m|30m|60m)$", description="Forecast window: 15m, 30m, 60m"),
    weather_sev: float = Query(0.0, ge=0.0, le=1.0, description="Weather severity 0.0 (Clear) to 1.0 (Heavy Rain)"),
    incident_flag: float = Query(0.0, ge=0.0, le=1.0, description="Incident flag 0.0 or 1.0"),
    timestamp: Optional[str] = Query(None, max_length=32, description="Optional timestamp YYYY-MM-DD HH:MM:SS"),
):
    result = ml_service.predict_traffic(
        area=area,
        volume_15m=volume_15m,
        speed_kmph=speed_kmph,
        horizon=horizon,
        weather_sev=weather_sev,
        incident_flag=incident_flag,
        timestamp_str=timestamp,
    )
    if not result:
        raise HTTPException(status_code=503, detail="Trained ST-GNN model weights not loaded")
    return result


@app.get("/api/predict")
def predict_traffic_get(
    sensor_id: str = Query("SN-402", min_length=1, max_length=32, pattern=r"^[A-Za-z0-9_-]+$", description="Sensor ID (e.g. SN-402, SN-118)"),
    horizon: str = Query("15m", pattern=r"^(15m|30m|60m)$", description="Forecast window: 15m, 30m, 60m")
):
    return compute_prediction(sensor_id, horizon)


@app.post("/api/predict")
def predict_traffic_post(req: PredictionRequest):
    return compute_prediction(req.sensor_id, req.horizon)


def compute_prediction(sensor_id: str, horizon: str):
    sensor = next((s for s in traffic_data.SENSORS if s["id"].lower() == sensor_id.lower()), None)
    if not sensor:
        raise HTTPException(status_code=404, detail=f"Sensor '{sensor_id}' not found")

    horizon_key = horizon if horizon in ["15m", "30m", "60m"] else "15m"
    area_map = {"downtown": "KOR", "tech_park": "WHI", "airport": "HEB", "harbor": "IND"}
    mapped_area = area_map.get(sensor.get("zoneId", ""), "IND")

    ml_pred = ml_service.predict_traffic(
        area=mapped_area,
        volume_15m=sensor.get("flowRate"),
        speed_kmph=sensor.get("speed"),
        horizon=horizon_key,
    )
    if ml_pred:
        pred_cong = ml_pred["predicted_congestion"]
        risk = "Critical Congestion" if pred_cong >= 75 else ("Heavy Flow" if pred_cong >= 50 else "Optimal Flow")
        pred_static = sensor["predictions"].get(horizon_key, sensor["predictions"]["15m"])
        return {
            "sensor_id": sensor["id"],
            "sensor_name": sensor["name"],
            "current_speed": sensor["speed"],
            "current_congestion": sensor["congestion"],
            "horizon": horizon_key,
            "predicted_speed": ml_pred["predicted_speed"],
            "predicted_congestion": pred_cong,
            "predicted_volume_15m": ml_pred["predicted_volume_15m"],
            "speed_change": ml_pred["speed_change"],
            "confidence": ml_pred["confidence"],
            "risk_level": risk,
            "prescriptive_action": pred_static["action"],
            "influences": sensor["influences"],
            "model_engine": ml_pred["model_engine"],
            "matched_area_code": ml_pred["matched_area_code"],
            "inference_latency_ms": ml_pred["inference_latency_ms"],
        }

    pred = sensor["predictions"].get(horizon_key, sensor["predictions"]["15m"])

    return {
        "sensor_id": sensor["id"],
        "sensor_name": sensor["name"],
        "current_speed": sensor["speed"],
        "current_congestion": sensor["congestion"],
        "horizon": horizon_key,
        "predicted_speed": pred["speed"],
        "predicted_congestion": pred["congestion"],
        "speed_change": pred["change"],
        "confidence": pred["confidence"],
        "risk_level": pred["risk"],
        "prescriptive_action": pred["action"],
        "influences": sensor["influences"],
    }


# ==========================================
# TOMTOM REAL-TIME LOCATION & TRAFFIC FLOW
# ==========================================

@app.get("/api/location/search")
def search_locations_endpoint(query: str = Query(..., min_length=1, max_length=120, description="Location search query")):
    """
    Search real-world locations globally using TomTom Places API (with OpenStreetMap fallback).
    """
    return tomtom_service.search_locations(query)


@app.get("/api/location/traffic")
def get_location_traffic_endpoint(
    lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude of chosen location"),
    lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude of chosen location"),
    name: str = Query("Selected Location", max_length=120, description="Display label for location"),
    horizon: str = Query("15m", pattern=r"^(15m|30m|60m)$", description="Forecast horizon: 15m, 30m, 60m")
):
    """
    Fetch real-time traffic speeds, delays, congestion %, and AI forecasting using TomTom Flow API.
    """
    return tomtom_service.get_traffic_flow(lat=lat, lon=lon, location_name=name, horizon=horizon)


@app.get("/api/routes/calculate")
def calculate_routes_endpoint(
    origin_lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude of Origin Point A"),
    origin_lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude of Origin Point A"),
    dest_lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude of Destination Point B"),
    dest_lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude of Destination Point B"),
    origin_name: str = Query("Origin Point", max_length=120, description="Label of origin"),
    dest_name: str = Query("Destination Point", max_length=120, description="Label of destination")
):
    """
    Calculate and compare travel routes from Point A to Point B with live traffic,
    alternative paths, distances, travel times, and map polylines.
    """
    return tomtom_service.calculate_routes(
        origin_lat=origin_lat,
        origin_lon=origin_lon,
        dest_lat=dest_lat,
        dest_lon=dest_lon,
        origin_name=origin_name,
        dest_name=dest_name
    )


@app.get("/api/settings/tomtom")
def get_tomtom_settings():
    """
    Check if a TomTom API key is active (disabled in production to hide provider config).
    """
    if _is_production():
        raise HTTPException(status_code=403, detail="Settings inspection is disabled in production.")
    key = tomtom_service.get_api_key()
    return {
        "configured": bool(key),
        "masked_key": "Configured" if key else "",
    }


@app.post("/api/settings/tomtom")
def save_tomtom_key(req: TomTomKeyRequest):
    """
    Save or update TomTom API Key dynamically in backend environment (development only).
    """
    if _is_production():
        raise HTTPException(
            status_code=403,
            detail="Updating API keys via HTTP is disabled in production.",
        )
    try:
        return tomtom_service.set_api_key(req.api_key)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid API key format")


@app.get("/api/settings/google")
def get_google_settings():
    """
    Check if a Google Location / Maps API key is configured (disabled in production to hide provider config).
    """
    if _is_production():
        raise HTTPException(status_code=403, detail="Settings inspection is disabled in production.")
    key = google_service.get_google_api_key()
    return {
        "configured": bool(key),
        "masked_key": "Configured" if key else "",
    }


@app.post("/api/settings/google")
def save_google_key(req: GoogleKeyRequest):
    """
    Save or update Google Maps & Location API Key dynamically in backend environment (development only).
    """
    if _is_production():
        raise HTTPException(
            status_code=403,
            detail="Updating API keys via HTTP is disabled in production.",
        )
    try:
        return google_service.set_google_api_key(req.api_key)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid API key format")


@app.get("/api/map/tile/{z}/{x}/{y}.png")
def get_map_tile(
    z: int = FastApiPath(..., ge=0, le=22),
    x: int = FastApiPath(..., ge=0),
    y: int = FastApiPath(..., ge=0),
):
    """
    Proxy high-definition TomTom map tiles with strict tile-coordinate bounds checking.
    """
    max_coord = 1 << z
    if x >= max_coord or y >= max_coord:
        raise HTTPException(status_code=400, detail="Tile coordinates out of range")
    key = tomtom_service.get_active_api_key()
    if key and z <= 18:
        try:
            url = f"https://api.tomtom.com/map/1/tile/basic/main/{z}/{x}/{y}.png?key={key}"
            res = requests.get(url, timeout=3, allow_redirects=False)
            if res.status_code in (401, 403):
                tomtom_service.mark_key_denied(key)
            elif res.status_code == 200 and len(res.content) > 500:
                return Response(content=res.content, media_type="image/png")
        except Exception as e:
            print(f"TomTom tile proxy error: {type(e).__name__}")

    # High-detail fallback to OpenStreetMap (supports up to zoom 19 globally)
    if z <= 19:
        try:
            osm_url = f"https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            res = requests.get(osm_url, headers={"User-Agent": "UrbanFlow-TrafficEngine/1.0"}, timeout=4, allow_redirects=False)
            if res.status_code == 200 and len(res.content) > 500:
                return Response(content=res.content, media_type="image/png")
        except Exception:
            pass

    # Fallback to Esri World Street Map (capped at zoom 17 to prevent blank 2521-byte tiles)
    safe_z = min(z, 17)
    safe_factor = 2 ** (z - safe_z)
    safe_x = x // safe_factor
    safe_y = y // safe_factor
    esri_url = f"https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{safe_z}/{safe_y}/{safe_x}"
    try:
        res = requests.get(esri_url, timeout=4, allow_redirects=False)
        if res.status_code == 200:
            return Response(content=res.content, media_type="image/png")
    except Exception:
        pass

    raise HTTPException(status_code=404, detail="Tile not found")

