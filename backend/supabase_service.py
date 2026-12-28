"""
UrbanFlow AI - Lightweight Supabase PostgREST Service
Uses requests directly (no heavy SDK overhead on Render 512MB Free Tier).
Gracefully falls back to local CSV/model metadata when env vars are not set.
"""

import os
import time
from typing import Any, Dict, List, Optional
import requests
from dotenv import load_dotenv

ENV_PATH = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(ENV_PATH)

_HEALTH_CACHE: Dict[str, Any] = {
    "ts": 0.0,
    "connected": False,
    "error": None,
}
_HEALTH_TTL_SEC = 30.0


def get_supabase_url() -> str:
    url = os.getenv("SUPABASE_URL", "").strip().strip('"').strip("'").rstrip("/")
    if not url:
        return ""
    if os.getenv("ENVIRONMENT", "development").lower() == "production" and not url.startswith("https://"):
        return ""
    return url


def get_anon_key() -> str:
    return os.getenv("SUPABASE_ANON_KEY", "").strip().strip('"').strip("'")


def get_service_role_key() -> str:
    return os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip().strip('"').strip("'")


def get_read_key() -> str:
    return get_service_role_key() or get_anon_key()


def is_configured() -> bool:
    return bool(get_supabase_url() and get_read_key())


def is_write_configured() -> bool:
    key = get_service_role_key()
    return bool(get_supabase_url() and key and not key.startswith("sb_publishable_"))


def _headers(api_key: str, extra: Optional[Dict[str, str]] = None) -> Dict[str, str]:
    headers = {
        "apikey": api_key,
        "Accept": "application/json",
        "Content-Type": "application/json",
    }
    # Legacy Supabase JWT keys use Authorization: Bearer; new sb_publishable_/sb_secret_ keys use apikey only.
    if api_key.count(".") == 2:
        headers["Authorization"] = f"Bearer {api_key}"
    if extra:
        headers.update(extra)
    return headers


def health_check(force: bool = False) -> Dict[str, Any]:
    """Verify Supabase connectivity with a short TTL cache."""
    if not is_configured():
        return {
            "configured": False,
            "connected": False,
            "mode": "local_fallback",
            "message": "Database not configured; using local fallback.",
        }

    now = time.time()
    if not force and (now - _HEALTH_CACHE["ts"]) < _HEALTH_TTL_SEC:
        return {
            "configured": True,
            "connected": _HEALTH_CACHE["connected"],
            "mode": "supabase" if _HEALTH_CACHE["connected"] else "local_fallback",
            "error": _HEALTH_CACHE["error"],
        }

    url = f"{get_supabase_url()}/rest/v1/corridors"
    try:
        res = requests.get(
            url,
            params={"select": "code", "limit": 1},
            headers=_headers(get_read_key()),
            timeout=4,
            allow_redirects=False,
        )
        connected = res.status_code == 200
        err = None if connected else f"HTTP {res.status_code}"
    except Exception as exc:
        connected = False
        err = type(exc).__name__

    _HEALTH_CACHE["ts"] = now
    _HEALTH_CACHE["connected"] = connected
    _HEALTH_CACHE["error"] = err

    is_prod = os.getenv("ENVIRONMENT", "development").lower() == "production"
    out = {
        "configured": True,
        "connected": connected,
        "mode": "supabase" if connected else "local_fallback",
    }
    if not is_prod:
        out["error"] = err
    return out


def _count_table(table: str) -> Optional[int]:
    if not is_configured():
        return None
    url = f"{get_supabase_url()}/rest/v1/{table}"
    try:
        res = requests.head(
            url,
            params={"select": "*"},
            headers=_headers(get_read_key(), {"Prefer": "count=exact"}),
            timeout=5,
            allow_redirects=False,
        )
        if res.status_code in (200, 206):
            content_range = res.headers.get("Content-Range", "")
            if "/" in content_range:
                total = content_range.split("/")[-1]
                return int(total) if total.isdigit() else None
    except Exception:
        return None
    return None


def get_status() -> Dict[str, Any]:
    """Return Supabase status and table row counts when connected."""
    hc = health_check(force=True)
    if not hc.get("connected"):
        return {
            **hc,
            "tables": {
                "corridors": None,
                "sub_locations": None,
                "traffic_observations": None,
            },
        }

    return {
        **hc,
        "tables": {
            "corridors": _count_table("corridors"),
            "sub_locations": _count_table("sub_locations"),
            "traffic_observations": _count_table("traffic_observations"),
        },
    }


def fetch_corridors_with_sub_locations() -> Optional[List[Dict[str, Any]]]:
    """Fetch 8 corridors and nested 40 sub-locations from Supabase."""
    if not is_configured():
        return None

    url = f"{get_supabase_url()}/rest/v1/corridors"
    try:
        res = requests.get(
            url,
            params={
                "select": "code,name,full_name,address,lat,lon,free_flow_speed,avg_vol_15m,source,sub_locations(name,short_name,landmark,address,lat,lon,source)",
                "order": "code.asc",
            },
            headers=_headers(get_read_key()),
            timeout=5,
            allow_redirects=False,
        )
        if res.status_code == 200:
            data = res.json()
            if isinstance(data, list) and len(data) > 0:
                return data
    except Exception as exc:
        print(f"Supabase corridors fetch error: {type(exc).__name__}")
    return None


def fetch_observations(
    area: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
    weather: Optional[str] = None,
    incident_only: bool = False,
) -> Optional[Dict[str, Any]]:
    """Fetch paginated, filterable historical traffic observations from Supabase."""
    if not is_configured():
        return None

    safe_limit = max(1, min(limit, 500))
    safe_offset = max(0, offset)
    params: Dict[str, Any] = {
        "select": "timestamp,slot_key,area,volume_15m,speed_kmph,target_volume_next_15m,target_speed_next_15m,weather_sev,incident_flag,has_explicit_next,data_status,source_group",
        "order": "timestamp.desc",
        "limit": safe_limit,
        "offset": safe_offset,
    }
    if area and area.upper() != "ALL":
        params["area"] = f"eq.{area.upper()}"

    if weather and weather.lower() != "all":
        w = weather.lower()
        if w == "clear":
            params["weather_sev"] = "lt.0.1"
        elif w == "cloudy":
            params["and"] = "(weather_sev.gte.0.1,weather_sev.lt.0.4)"
        elif w == "light_rain":
            params["and"] = "(weather_sev.gte.0.4,weather_sev.lt.0.9)"
        elif w == "heavy_rain":
            params["weather_sev"] = "gte.0.9"

    if incident_only:
        params["incident_flag"] = "gte.0.5"

    url = f"{get_supabase_url()}/rest/v1/traffic_observations"
    try:
        res = requests.get(
            url,
            params=params,
            headers=_headers(get_read_key(), {"Prefer": "count=exact"}),
            timeout=6,
            allow_redirects=False,
        )
        if res.status_code in (200, 206):
            total = None
            content_range = res.headers.get("Content-Range", "")
            if "/" in content_range:
                tail = content_range.split("/")[-1]
                total = int(tail) if tail.isdigit() else None
            return {
                "source": "supabase",
                "total": total,
                "limit": safe_limit,
                "offset": safe_offset,
                "rows": res.json(),
            }
    except Exception as exc:
        print(f"Supabase observations fetch error: {type(exc).__name__}")
    return None


def upsert_rows(table: str, rows: List[Dict[str, Any]], on_conflict: Optional[str] = None) -> None:
    """Idempotent batch upsert using the Supabase service_role key."""
    if not is_write_configured():
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in backend/.env to write to Supabase."
        )
    if not rows:
        return

    url = f"{get_supabase_url()}/rest/v1/{table}"
    params = {"on_conflict": on_conflict} if on_conflict else None
    headers = _headers(
        get_service_role_key(),
        {"Prefer": "resolution=merge-duplicates,return=minimal"},
    )
    res = None
    for attempt in range(2):
        res = requests.post(url, params=params, json=rows, headers=headers, timeout=20, allow_redirects=False)
        if res.status_code in (200, 201, 204):
            return
        if res.status_code in (502, 503, 504) and attempt == 0:
            time.sleep(1.0)
            continue
        break
    raise RuntimeError(f"Supabase upsert to '{table}' failed: HTTP {res.status_code} - {res.text[:250]}")
