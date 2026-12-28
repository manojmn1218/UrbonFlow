import os
import math
from typing import Any, Dict
import requests
from dotenv import load_dotenv, set_key
try:
    import google_service
except ImportError:
    from backend import google_service
try:
    import ml_service
except ImportError:
    from backend import ml_service

# Load environment variables from backend/.env
ENV_PATH = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(ENV_PATH)

_DENIED_TOMTOM_KEYS = set()

def get_api_key() -> str:
    return os.getenv("TOMTOM_API_KEY", "").strip().strip('"').strip("'")

def get_active_api_key() -> str:
    key = get_api_key()
    return "" if (not key or key in _DENIED_TOMTOM_KEYS) else key

def mark_key_denied(key: str) -> None:
    if key:
        _DENIED_TOMTOM_KEYS.add(key)

def set_api_key(new_key: str):
    new_key = new_key.strip().strip('"').strip("'")
    if any(ch in new_key for ch in ("\r", "\n", "\x00")):
        raise ValueError("Invalid API key characters")
    _DENIED_TOMTOM_KEYS.clear()
    os.environ["TOMTOM_API_KEY"] = new_key
    try:
        set_key(ENV_PATH, "TOMTOM_API_KEY", new_key)
    except Exception as e:
        print(f"Warning: could not update TomTom key settings ({type(e).__name__})")
    return {"status": "success", "key_configured": bool(new_key)}

def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return max(0.2, R * c)

def generate_curved_waypoints(lat1: float, lon1: float, lat2: float, lon2: float, curvature: float, steps: int = 18):
    coords = []
    dx = lat2 - lat1
    dy = lon2 - lon1
    perp_x = -dy
    perp_y = dx
    
    for i in range(steps + 1):
        t = i / float(steps)
        # Primary arc envelope
        arc = math.sin(math.pi * t)
        # Minor road oscillation
        wiggle = math.sin(3 * math.pi * t) * 0.15
        
        offset = (arc * curvature) + (wiggle * curvature * 0.4)
        c_lat = lat1 + (dx * t) + (perp_x * offset)
        c_lon = lon1 + (dy * t) + (perp_y * offset)
        coords.append([round(c_lat, 5), round(c_lon, 5)])
    return coords

TRAINED_CORRIDOR_PLACES = [
    {
        "name": "Indiranagar, Bengaluru",
        "address": "100 Feet Rd & CMH Corridor, Bengaluru (Trained Node: IND)",
        "lat": 12.9784,
        "lon": 77.6408,
        "code": "IND",
        "source": "ST-GNN Trained Node",
    },
    {
        "name": "Koramangala, Bengaluru",
        "address": "Inner Ring Rd & Sony World, Bengaluru (Trained Node: KOR)",
        "lat": 12.9352,
        "lon": 77.6245,
        "code": "KOR",
        "source": "ST-GNN Trained Node",
    },
    {
        "name": "Whitefield, Bengaluru",
        "address": "ITPL Main Rd & Hope Farm, Bengaluru (Trained Node: WHI)",
        "lat": 12.9698,
        "lon": 77.7500,
        "code": "WHI",
        "source": "ST-GNN Trained Node",
    },
    {
        "name": "Hebbal, Bengaluru",
        "address": "Hebbal Flyover & Airport Arterial, Bengaluru (Trained Node: HEB)",
        "lat": 13.0358,
        "lon": 77.5970,
        "code": "HEB",
        "source": "ST-GNN Trained Node",
    },
    {
        "name": "Bellandur, Bengaluru",
        "address": "Outer Ring Rd & EcoSpace Junction, Bengaluru (Trained Node: BEL)",
        "lat": 12.9255,
        "lon": 77.6762,
        "code": "BEL",
        "source": "ST-GNN Trained Node",
    },
    {
        "name": "HSR Layout, Bengaluru",
        "address": "27th Main & Agara Flyover Corridor, Bengaluru (Trained Node: HSR)",
        "lat": 12.9116,
        "lon": 77.6389,
        "code": "HSR",
        "source": "ST-GNN Trained Node",
    },
    {
        "name": "Jayanagar, Bengaluru",
        "address": "4th Block & South End Circle Arterial, Bengaluru (Trained Node: JAY)",
        "lat": 12.9308,
        "lon": 77.5838,
        "code": "JAY",
        "source": "ST-GNN Trained Node",
    },
    {
        "name": "KR Puram, Bengaluru",
        "address": "Cable Bridge & Old Madras Rd Junction, Bengaluru (Trained Node: KRP)",
        "lat": 13.0031,
        "lon": 77.6950,
        "code": "KRP",
        "source": "ST-GNN Trained Node",
    },
]

TRAINED_SUB_LOCATION_PLACES = [
    {"name": "100 Feet Road, Indiranagar", "address": "100 Feet Road, Indiranagar corridor (IND)", "lat": 12.9780, "lon": 77.6382, "code": "IND", "source": "ST-GNN Trained Node"},
    {"name": "CMH Road, Indiranagar", "address": "CMH Road, Indiranagar corridor (IND)", "lat": 12.9815, "lon": 77.6425, "code": "IND", "source": "ST-GNN Trained Node"},
    {"name": "Defence Colony, Indiranagar", "address": "Defence Colony, Indiranagar corridor (IND)", "lat": 12.9752, "lon": 77.6440, "code": "IND", "source": "ST-GNN Trained Node"},
    {"name": "12th Main Road, Indiranagar", "address": "12th Main Road, Indiranagar corridor (IND)", "lat": 12.9790, "lon": 77.6360, "code": "IND", "source": "ST-GNN Trained Node"},
    {"name": "Domlur, Indiranagar", "address": "Domlur Flyover, Indiranagar corridor (IND)", "lat": 12.9610, "lon": 77.6387, "code": "IND", "source": "ST-GNN Trained Node"},
    {"name": "Inner Ring Road, Koramangala", "address": "Inner Ring Road, Koramangala corridor (KOR)", "lat": 12.9365, "lon": 77.6180, "code": "KOR", "source": "ST-GNN Trained Node"},
    {"name": "Sony World Junction, Koramangala", "address": "Sony World Junction, Koramangala corridor (KOR)", "lat": 12.9340, "lon": 77.6210, "code": "KOR", "source": "ST-GNN Trained Node"},
    {"name": "Forum Mall, Koramangala", "address": "Forum Mall, Koramangala corridor (KOR)", "lat": 12.9344, "lon": 77.6117, "code": "KOR", "source": "ST-GNN Trained Node"},
    {"name": "80 Feet Road, Koramangala", "address": "80 Feet Road, Koramangala corridor (KOR)", "lat": 12.9380, "lon": 77.6250, "code": "KOR", "source": "ST-GNN Trained Node"},
    {"name": "5th Block, Koramangala", "address": "Koramangala 5th Block, Koramangala corridor (KOR)", "lat": 12.9335, "lon": 77.6262, "code": "KOR", "source": "ST-GNN Trained Node"},
    {"name": "ITPL Main Road, Whitefield", "address": "ITPL Main Road, Whitefield corridor (WHI)", "lat": 12.9856, "lon": 77.7315, "code": "WHI", "source": "ST-GNN Trained Node"},
    {"name": "Hope Farm Junction, Whitefield", "address": "Hope Farm Junction, Whitefield corridor (WHI)", "lat": 12.9710, "lon": 77.7495, "code": "WHI", "source": "ST-GNN Trained Node"},
    {"name": "Whitefield Main Road", "address": "Whitefield Main Road, Whitefield corridor (WHI)", "lat": 12.9700, "lon": 77.7520, "code": "WHI", "source": "ST-GNN Trained Node"},
    {"name": "Palm Meadows, Whitefield", "address": "Palm Meadows, Whitefield corridor (WHI)", "lat": 12.9640, "lon": 77.7440, "code": "WHI", "source": "ST-GNN Trained Node"},
    {"name": "Varthur Road, Whitefield", "address": "Varthur Road, Whitefield corridor (WHI)", "lat": 12.9560, "lon": 77.7405, "code": "WHI", "source": "ST-GNN Trained Node"},
    {"name": "Hebbal Flyover, Bengaluru", "address": "Hebbal Flyover, Hebbal corridor (HEB)", "lat": 13.0350, "lon": 77.5950, "code": "HEB", "source": "ST-GNN Trained Node"},
    {"name": "Esteem Mall Junction, Hebbal", "address": "Esteem Mall Junction, Hebbal corridor (HEB)", "lat": 13.0310, "lon": 77.5940, "code": "HEB", "source": "ST-GNN Trained Node"},
    {"name": "Bellary Road, Hebbal", "address": "Bellary Road, Hebbal corridor (HEB)", "lat": 13.0400, "lon": 77.5990, "code": "HEB", "source": "ST-GNN Trained Node"},
    {"name": "Mekhri Circle, Bengaluru", "address": "Mekhri Circle, Hebbal corridor (HEB)", "lat": 13.0120, "lon": 77.5820, "code": "HEB", "source": "ST-GNN Trained Node"},
    {"name": "Kempegowda Airport Rd, Hebbal", "address": "Kempegowda Airport Road, Hebbal corridor (HEB)", "lat": 13.0500, "lon": 77.6020, "code": "HEB", "source": "ST-GNN Trained Node"},
    {"name": "Outer Ring Road, Bellandur", "address": "Outer Ring Road, Bellandur corridor (BEL)", "lat": 12.9280, "lon": 77.6730, "code": "BEL", "source": "ST-GNN Trained Node"},
    {"name": "EcoSpace Junction, Bellandur", "address": "EcoSpace Business Park, Bellandur corridor (BEL)", "lat": 12.9260, "lon": 77.6830, "code": "BEL", "source": "ST-GNN Trained Node"},
    {"name": "Bellandur Gate, Bengaluru", "address": "Bellandur Gate, Bellandur corridor (BEL)", "lat": 12.9240, "lon": 77.6700, "code": "BEL", "source": "ST-GNN Trained Node"},
    {"name": "Sarjapur Road Junction, Bellandur", "address": "Sarjapur Road Junction, Bellandur corridor (BEL)", "lat": 12.9170, "lon": 77.6830, "code": "BEL", "source": "ST-GNN Trained Node"},
    {"name": "Green Glen Layout, Bellandur", "address": "Green Glen Layout, Bellandur corridor (BEL)", "lat": 12.9290, "lon": 77.6780, "code": "BEL", "source": "ST-GNN Trained Node"},
    {"name": "27th Main Road, HSR Layout", "address": "27th Main Road, HSR Layout corridor (HSR)", "lat": 12.9120, "lon": 77.6350, "code": "HSR", "source": "ST-GNN Trained Node"},
    {"name": "Agara Lake, HSR Layout", "address": "Agara Lake, HSR Layout corridor (HSR)", "lat": 12.9170, "lon": 77.6380, "code": "HSR", "source": "ST-GNN Trained Node"},
    {"name": "Sector 2, HSR Layout", "address": "HSR Sector 2, HSR Layout corridor (HSR)", "lat": 12.9100, "lon": 77.6400, "code": "HSR", "source": "ST-GNN Trained Node"},
    {"name": "BDA Complex, HSR Layout", "address": "BDA Complex, HSR Layout corridor (HSR)", "lat": 12.9080, "lon": 77.6370, "code": "HSR", "source": "ST-GNN Trained Node"},
    {"name": "Parangi Palya, HSR Layout", "address": "Parangi Palya, HSR Layout corridor (HSR)", "lat": 12.9070, "lon": 77.6420, "code": "HSR", "source": "ST-GNN Trained Node"},
    {"name": "4th Block, Jayanagar", "address": "Jayanagar 4th Block, Jayanagar corridor (JAY)", "lat": 12.9290, "lon": 77.5820, "code": "JAY", "source": "ST-GNN Trained Node"},
    {"name": "South End Circle, Jayanagar", "address": "South End Circle, Jayanagar corridor (JAY)", "lat": 12.9340, "lon": 77.5850, "code": "JAY", "source": "ST-GNN Trained Node"},
    {"name": "Jayanagar Shopping Complex", "address": "Jayanagar Shopping Complex, Jayanagar corridor (JAY)", "lat": 12.9280, "lon": 77.5810, "code": "JAY", "source": "ST-GNN Trained Node"},
    {"name": "11th Main Road, Jayanagar", "address": "11th Main Road, Jayanagar corridor (JAY)", "lat": 12.9310, "lon": 77.5870, "code": "JAY", "source": "ST-GNN Trained Node"},
    {"name": "Cool Joint Circle, Jayanagar", "address": "Cool Joint Circle, Jayanagar corridor (JAY)", "lat": 12.9250, "lon": 77.5790, "code": "JAY", "source": "ST-GNN Trained Node"},
    {"name": "Tin Factory, KR Puram", "address": "Tin Factory, KR Puram corridor (KRP)", "lat": 12.9990, "lon": 77.6880, "code": "KRP", "source": "ST-GNN Trained Node"},
    {"name": "KR Puram Railway Station", "address": "KR Puram Railway Station, KR Puram corridor (KRP)", "lat": 13.0040, "lon": 77.6960, "code": "KRP", "source": "ST-GNN Trained Node"},
    {"name": "Old Madras Road, KR Puram", "address": "Old Madras Road, KR Puram corridor (KRP)", "lat": 13.0020, "lon": 77.6920, "code": "KRP", "source": "ST-GNN Trained Node"},
    {"name": "Mahadevapura, KR Puram", "address": "Mahadevapura, KR Puram corridor (KRP)", "lat": 12.9970, "lon": 77.6830, "code": "KRP", "source": "ST-GNN Trained Node"},
    {"name": "Hoodi Circle, KR Puram", "address": "Hoodi Circle, KR Puram corridor (KRP)", "lat": 12.9910, "lon": 77.7130, "code": "KRP", "source": "ST-GNN Trained Node"},
]

ALL_TRAINED_PLACES = TRAINED_CORRIDOR_PLACES + TRAINED_SUB_LOCATION_PLACES


def _format_clean_place_name(primary: str, secondary: str = "", country: str = "") -> str:
    """Builds a deduplicated location label without repeated city/state tokens."""
    raw_parts = []
    for chunk in (primary, secondary):
        for token in chunk.split(","):
            t = token.strip()
            if t and t.lower() not in [p.lower() for p in raw_parts]:
                raw_parts.append(t)
    label = ", ".join(raw_parts[:3]) if raw_parts else primary
    if country and country.lower() not in label.lower():
        label = f"{label} ({country})"
    return label


def search_locations(query: str):
    """
    Search real-world locations by text query.
    1. Matches trained Bengaluru ST-GNN corridor nodes & sub-locations when relevant.
    2. Primary: Google Location & Places API (if configured in .env).
    3. Secondary: TomTom Places Search API.
    4. Fallback: OpenStreetMap Nominatim.
    """
    query = query.strip()
    if not query:
        return ALL_TRAINED_PLACES

    q_lower = query.lower()
    trained_matches = [
        p for p in ALL_TRAINED_PLACES
        if q_lower in p["name"].lower()
        or q_lower in p["code"].lower()
        or q_lower in p["address"].lower()
        or q_lower in "bengaluru"
        or q_lower in "bangalore"
    ]

    remote_results = []

    # 1. Primary Priority: Google Location API (Places Text Search & Geocoding)
    google_results = google_service.search_locations_google(query)
    if google_results:
        remote_results = google_results
    else:
        api_key = get_active_api_key()

        # 2. Secondary: TomTom Search API
        if api_key:
            try:
                url = f"https://api.tomtom.com/search/2/search/{requests.utils.quote(query)}.json"
                params = {"key": api_key, "limit": 5, "typeahead": "true"}
                res = requests.get(url, params=params, timeout=3, allow_redirects=False)
                if res.status_code in (401, 403):
                    mark_key_denied(api_key)
                elif res.status_code == 200:
                    data = res.json()
                    for item in data.get("results", []):
                        pos = item.get("position", {})
                        addr = item.get("address", {})
                        name = item.get("poi", {}).get("name") or addr.get("freeformAddress") or query
                        city = addr.get("municipality") or addr.get("countrySubdivision") or ""
                        country = addr.get("country") or ""
                        display_name = _format_clean_place_name(name, city, country)
                        remote_results.append({
                            "name": display_name,
                            "address": addr.get("freeformAddress", name),
                            "lat": pos.get("lat"),
                            "lon": pos.get("lon"),
                            "source": "TomTom Places API"
                        })
            except Exception as e:
                print(f"TomTom search error: {type(e).__name__}")

        # 3. Fallback: OpenStreetMap Nominatim (skip remote call if local trained spots already satisfy)
        if not remote_results and len(trained_matches) < 3:
            try:
                url = f"https://nominatim.openstreetmap.org/search?q={requests.utils.quote(query)}&format=json&limit=5"
                headers = {"User-Agent": "UrbanFlow-Traffic-AI/1.0"}
                res = requests.get(url, headers=headers, timeout=3, allow_redirects=False)
                if res.status_code == 200:
                    items = res.json()
                    remote_results = [
                        {
                            "name": _format_clean_place_name(
                                item.get("display_name", "").split(",")[0],
                                item.get("display_name", "").split(",")[-1],
                            ),
                            "address": item.get("display_name", ""),
                            "lat": float(item.get("lat")),
                            "lon": float(item.get("lon")),
                            "source": "OpenStreetMap Geocoder"
                        }
                        for item in items
                    ]
            except Exception as e:
                print(f"Fallback search error: {type(e).__name__}")

    # Merge trained corridor matches first, avoiding duplicate names
    seen_names = {p["name"].lower() for p in trained_matches}
    combined = list(trained_matches)
    for item in remote_results:
        if item.get("name", "").lower() not in seen_names:
            combined.append(item)
            seen_names.add(item.get("name", "").lower())

    if combined:
        return combined[:8]

    # 4. Default fallback
    return [
        {"name": f"{query.title()} (Central)", "address": query.title(), "lat": 12.9716, "lon": 77.5946, "source": "Simulated Coordinates"}
    ]

def get_traffic_flow(lat: float, lon: float, location_name: str = "Selected Location", horizon: str = "15m"):
    """
    Fetch live TomTom Traffic Flow Segment data for given coordinates.
    Generates real-time speed, congestion percentage, and predictive AI trajectory.
    """
    api_key = get_active_api_key()
    current_speed = 42.0
    free_flow_speed = 60.0
    congestion_pct = 30
    confidence = 94.0
    is_live = False
    source = "UrbanFlow ST-GNN Simulator"

    # Call TomTom Flow API if key exists
    if api_key:
        try:
            url = f"https://api.tomtom.com/traffic/services/4/flowSegmentData/relative0/10/json"
            params = {
                "point": f"{lat},{lon}",
                "unit": "KMPH",
                "key": api_key
            }
            res = requests.get(url, params=params, timeout=3, allow_redirects=False)
            if res.status_code in (401, 403):
                mark_key_denied(api_key)
            elif res.status_code == 200:
                flow = res.json().get("flowSegmentData", {})
                current_speed = round(float(flow.get("currentSpeed", 42)), 1)
                free_flow_speed = round(float(flow.get("freeFlowSpeed", max(50, current_speed))), 1)
                confidence = round(float(flow.get("confidence", 0.95)) * 100, 1)
                
                # Calculate congestion percentage from actual speed vs free flow
                if free_flow_speed > 0:
                    delay_ratio = max(0.0, 1.0 - (current_speed / free_flow_speed))
                    congestion_pct = min(99, max(5, int(delay_ratio * 100)))
                
                is_live = True
                source = "TomTom Real-Time Traffic Flow API"
        except Exception as e:
            print(f"TomTom Flow API error: {type(e).__name__}")

    # If TomTom wasn't used, derive realistic speed based on coordinate pseudo-entropy
    if not is_live:
        seed = int((abs(lat) * 1000 + abs(lon) * 1000) % 50)
        current_speed = round(25.0 + seed * 0.8, 1)
        free_flow_speed = 65.0
        congestion_pct = min(95, max(12, int((1.0 - current_speed / free_flow_speed) * 100)))

    # Compute AI Forecasting using trained PyTorch ST-GNN model (with heuristic fallback)
    ml_pred = ml_service.predict_traffic(
        lat=lat,
        lon=lon,
        speed_kmph=current_speed,
        horizon=horizon,
    )
    if ml_pred:
        pred_speed = ml_pred["predicted_speed"]
        pred_cong = ml_pred["predicted_congestion"]
        speed_change = ml_pred["speed_change"]
        confidence = ml_pred["confidence"] if not is_live else confidence
        model_engine = ml_pred["model_engine"]
        predicted_volume_15m = ml_pred["predicted_volume_15m"]
        matched_area_code = ml_pred["matched_area_code"]
        inference_latency_ms = ml_pred["inference_latency_ms"]
        all_horizons = ml_pred["all_horizons"]
    else:
        horizon_factors = {
            "15m": {"speed_mult": 0.94 if congestion_pct > 50 else 1.02, "cong_delta": 4 if congestion_pct > 50 else -3},
            "30m": {"speed_mult": 0.88 if congestion_pct > 50 else 1.05, "cong_delta": 9 if congestion_pct > 50 else -6},
            "60m": {"speed_mult": 1.12 if congestion_pct > 50 else 0.95, "cong_delta": -12 if congestion_pct > 50 else 5},
        }
        h_data = horizon_factors.get(horizon, horizon_factors["15m"])
        pred_speed = round(current_speed * h_data["speed_mult"], 1)
        pred_cong = max(5, min(98, congestion_pct + h_data["cong_delta"]))
        speed_diff = round(pred_speed - current_speed, 1)
        speed_change = f"{'+' if speed_diff > 0 else ''}{speed_diff} km/h"
        model_engine = "Heuristic Fallback"
        predicted_volume_15m = None
        matched_area_code = None
        inference_latency_ms = None
        all_horizons = None

    # Risk level classification
    if pred_cong >= 75:
        risk = "Critical Congestion"
        action = f"Trigger adaptive signal green wave & divert traffic via nearest arterial link"
    elif pred_cong >= 50:
        risk = "Heavy Flow"
        action = f"Ramp metering adjustment to 12 veh/min & update Variable Message Signs"
    else:
        risk = "Nominal / Optimal"
        action = f"Steady corridor throughput; maintain active baseline timing"

    return {
        "location_name": location_name,
        "coordinates": {"lat": lat, "lon": lon},
        "current_speed": current_speed,
        "free_flow_speed": free_flow_speed,
        "current_congestion": congestion_pct,
        "confidence": confidence,
        "is_realtime_api": is_live,
        "data_source": source,
        "model_engine": model_engine,
        "matched_area_code": matched_area_code,
        "inference_latency_ms": inference_latency_ms,
        "horizon": horizon,
        "predicted_speed": pred_speed,
        "predicted_volume_15m": predicted_volume_15m,
        "predicted_congestion": pred_cong,
        "speed_change": speed_change,
        "all_horizons": all_horizons,
        "risk_level": risk,
        "prescriptive_action": action,
        "influences": [
            {"factor": "PyTorch ST-GNN Temporal State", "weight": 44 if is_live else 38},
            {"factor": "Spatial Corridor Adjacency (8-Node Graph)", "weight": 28},
            {"factor": "15m Volume-to-Speed Ratio", "weight": 18},
            {"factor": "Diurnal Peak & Weekday Cyclicality", "weight": 10},
        ]
    }

def _compute_stgnn_corridor_context(origin_lat: float, origin_lon: float, dest_lat: float, dest_lon: float) -> Dict[str, Any]:
    """Query trained PyTorch ST-GNN forecasts for the closest Origin & Destination Bengaluru corridors."""
    origin_pred = ml_service.predict_traffic(lat=origin_lat, lon=origin_lon, horizon="15m")
    dest_pred = ml_service.predict_traffic(lat=dest_lat, lon=dest_lon, horizon="15m")

    if origin_pred and dest_pred:
        avg_speed = round((origin_pred["predicted_speed"] + dest_pred["predicted_speed"]) / 2.0, 1)
        avg_congestion = int(round((origin_pred["predicted_congestion"] + dest_pred["predicted_congestion"]) / 2.0))
        return {
            "enabled": True,
            "model_engine": origin_pred.get("model_engine", "UrbanFlow PyTorch ST-GNN"),
            "origin_corridor": origin_pred["matched_area_code"],
            "origin_corridor_name": origin_pred["matched_area_name"],
            "origin_predicted_speed": origin_pred["predicted_speed"],
            "dest_corridor": dest_pred["matched_area_code"],
            "dest_corridor_name": dest_pred["matched_area_name"],
            "dest_predicted_speed": dest_pred["predicted_speed"],
            "predicted_avg_speed": avg_speed,
            "predicted_avg_congestion": avg_congestion,
        }

    return {
        "enabled": False,
        "model_engine": "Heuristic Speed Model",
        "origin_corridor": None,
        "origin_corridor_name": None,
        "dest_corridor": None,
        "dest_corridor_name": None,
        "predicted_avg_speed": 42.0,
        "predicted_avg_congestion": 32,
    }


assign_accurate_route_badges = google_service.assign_accurate_route_badges


def _augment_single_route(routes, origin_lat: float, origin_lon: float, dest_lat: float, dest_lon: float):
    """Augment single-route engine output with 2 realistic urban corridor alternatives."""
    if len(routes) != 1:
        return routes

    base_d = routes[0]["distance_km"]
    base_t = routes[0]["duration_min"]
    base_delay = routes[0]["delay_min"]

    routes.append({
        "id": "route_2",
        "name": "Via Central Urban Grid",
        "badge": "Alternative Route",
        "distance_km": round(max(0.4, base_d * 0.90), 1),
        "duration_min": max(3, int(round(base_t * 1.24))),
        "delay_min": base_delay + 4,
        "traffic_status": "Moderate Delays",
        "color": "#0D9488",
        "coordinates": generate_curved_waypoints(origin_lat, origin_lon, dest_lat, dest_lon, curvature=-0.12, steps=22)
    })

    routes.append({
        "id": "route_3",
        "name": "Via Outer Parkway & Ring Bypass",
        "badge": "Alternative Route",
        "distance_km": round(max(0.6, base_d * 1.30), 1),
        "duration_min": max(4, int(round(base_t * 1.12))),
        "delay_min": max(0, base_delay - 1),
        "traffic_status": "Steady Flow",
        "color": "#7C3AED",
        "coordinates": generate_curved_waypoints(origin_lat, origin_lon, dest_lat, dest_lon, curvature=0.28, steps=24)
    })
    return routes


def calculate_routes(
    origin_lat: float, origin_lon: float,
    dest_lat: float, dest_lon: float,
    origin_name: str = "Origin Point",
    dest_name: str = "Destination Point"
):
    """
    Calculate multiple route options between Origin and Destination with
    varying distances, estimated travel times, traffic delays, coordinate polylines,
    and trained ST-GNN corridor speed/congestion enrichment.
    """
    dist_direct = haversine_km(origin_lat, origin_lon, dest_lat, dest_lon)
    stgnn_ctx = _compute_stgnn_corridor_context(origin_lat, origin_lon, dest_lat, dest_lon)

    routes = []
    source = "UrbanFlow ST-GNN Route Synthesizer"

    # 1. Primary: Google Directions API with live traffic pacing (if configured in .env)
    google_routes_res = google_service.calculate_routes_google(
        origin_lat=origin_lat,
        origin_lon=origin_lon,
        dest_lat=dest_lat,
        dest_lon=dest_lon,
        origin_name=origin_name,
        dest_name=dest_name
    )
    if google_routes_res and google_routes_res.get("routes"):
        routes = google_routes_res["routes"]
        source = google_routes_res.get("data_source", "Google Maps Directions API")
        routes = _augment_single_route(routes, origin_lat, origin_lon, dest_lat, dest_lon)

    api_key = get_active_api_key()

    # 2. Secondary: TomTom Routing API if API key configured and Google returned nothing
    if not routes and api_key:
        try:
            url = f"https://api.tomtom.com/routing/1/calculateRoute/{origin_lat},{origin_lon}:{dest_lat},{dest_lon}/json"
            params = {
                "key": api_key,
                "maxAlternatives": 2,
                "traffic": "true",
                "travelMode": "car",
                "routeType": "fastest"
            }
            res = requests.get(url, params=params, timeout=3, allow_redirects=False)
            if res.status_code in (401, 403):
                mark_key_denied(api_key)
            elif res.status_code == 200:
                data = res.json()
                raw_routes = data.get("routes", [])
                
                route_meta = [
                    {"name": "Via Expressway / Main Arterial", "badge": "Alternative Route", "color": "#2563EB"},
                    {"name": "Via Secondary Arterial", "badge": "Alternative Route", "color": "#0D9488"},
                    {"name": "Via Ring Road / Parkway", "badge": "Alternative Route", "color": "#7C3AED"}
                ]

                for idx, r in enumerate(raw_routes[:3]):
                    summary = r.get("summary", {})
                    meters = summary.get("lengthInMeters", int(dist_direct * 1000))
                    secs = summary.get("travelTimeInSeconds", int(dist_direct * 60))
                    delay_secs = summary.get("trafficDelayInSeconds", 0)

                    points = []
                    for leg in r.get("legs", []):
                        for pt in leg.get("points", []):
                            points.append([round(pt.get("latitude", 0), 5), round(pt.get("longitude", 0), 5)])

                    meta = route_meta[idx] if idx < len(route_meta) else {
                        "name": f"Alternative Corridor {idx+1}",
                        "badge": "Alternate",
                        "color": "#64748B"
                    }

                    dist_km = round(meters / 1000.0, 1)
                    duration_min = max(1, int(round(secs / 60.0)))
                    delay_min = int(round(delay_secs / 60.0))

                    routes.append({
                        "id": f"route_{idx + 1}",
                        "name": meta["name"],
                        "badge": meta["badge"],
                        "distance_km": dist_km,
                        "duration_min": duration_min,
                        "delay_min": delay_min,
                        "traffic_status": "Heavy Traffic" if delay_min > 5 else ("Moderate Delay" if delay_min > 1 else "Optimal Flow"),
                        "color": meta["color"],
                        "coordinates": points
                    })

                if routes:
                    source = "TomTom Real-Time Routing Engine"
                    routes = _augment_single_route(routes, origin_lat, origin_lon, dest_lat, dest_lon)
        except Exception as e:
            print(f"TomTom routing error: {type(e).__name__}")

    # 2. Try OpenStreetMap OSRM Routing (with fast 3s timeout) if TomTom not used
    if not routes:
        try:
            osrm_url = f"https://router.project-osrm.org/route/v1/driving/{origin_lon},{origin_lat};{dest_lon},{dest_lat}?overview=full&geometries=geojson&alternatives=true"
            res = requests.get(osrm_url, timeout=3, allow_redirects=False)
            if res.status_code == 200:
                data = res.json()
                raw_routes = data.get("routes", [])
                route_meta = [
                    {"name": "Via Expressway / Main Arterial", "badge": "Alternative Route", "color": "#2563EB", "delay_factor": 0.05, "min_delay": 2},
                    {"name": "Via Secondary Arterial", "badge": "Alternative Route", "color": "#0D9488", "delay_factor": 0.11, "min_delay": 5},
                    {"name": "Via Ring Road / Parkway", "badge": "Alternative Route", "color": "#7C3AED", "delay_factor": 0.03, "min_delay": 1}
                ]
                for idx, r in enumerate(raw_routes[:3]):
                    dist_km = round(r.get("distance", dist_direct * 1000) / 1000.0, 1)
                    base_dur = max(2, int(round(r.get("duration", 300) / 60.0)))
                    coords = [[round(coord[1], 5), round(coord[0], 5)] for coord in r.get("geometry", {}).get("coordinates", [])]
                    meta = route_meta[idx] if idx < len(route_meta) else {"name": f"Alternative {idx+1}", "badge": "Alternate", "color": "#64748B", "delay_factor": 0.06, "min_delay": 2}
                    est_delay = max(meta["min_delay"], int(round(base_dur * meta["delay_factor"])))
                    routes.append({
                        "id": f"route_{idx + 1}",
                        "name": meta["name"],
                        "badge": meta["badge"],
                        "distance_km": dist_km,
                        "duration_min": base_dur + est_delay,
                        "delay_min": est_delay,
                        "traffic_status": "Optimal Flow" if (est_delay <= 3 or est_delay / max(base_dur, 1) < 0.06) else ("Moderate Traffic" if est_delay / max(base_dur, 1) < 0.14 else "Heavy Delay"),
                        "color": meta["color"],
                        "coordinates": coords
                    })
                if routes:
                    source = "OpenStreetMap OSRM Vector Engine"
                    routes = _augment_single_route(routes, origin_lat, origin_lon, dest_lat, dest_lon)
        except Exception as e:
            print(f"OSRM routing fallback failed/timed out: {type(e).__name__}")

    # 3. Deterministic ST-GNN Corridor Simulation Fallback (Guaranteed to always work)
    if not routes:
        base_spd = float(stgnn_ctx.get("predicted_avg_speed", 42.0))
        base_cong = int(stgnn_ctx.get("predicted_avg_congestion", 32))

        spd_1 = max(24.0, min(68.0, base_spd * 1.24))
        spd_2 = max(16.0, min(48.0, base_spd * 0.82))
        spd_3 = max(28.0, min(72.0, base_spd * 1.32))

        delay_1 = max(1, int(round(base_cong / 18.0)))
        delay_2 = max(3, int(round(base_cong / 8.0)))
        delay_3 = max(1, int(round(base_cong / 24.0)))

        # Route 1: Fastest via Highway / Arterial
        dist_1 = round(dist_direct * 1.22, 1)
        dur_1 = max(3, int(round((dist_1 / spd_1) * 60)) + delay_1)
        r1_coords = generate_curved_waypoints(origin_lat, origin_lon, dest_lat, dest_lon, curvature=0.18, steps=22)

        # Route 2: Shortest direct city street route (more stop-and-go)
        dist_2 = round(dist_direct * 1.05, 1)
        dur_2 = max(4, int(round((dist_2 / spd_2) * 60)) + delay_2)
        r2_coords = generate_curved_waypoints(origin_lat, origin_lon, dest_lat, dest_lon, curvature=-0.08, steps=20)

        # Route 3: Outer Ring / Parkway (least congestion, longer distance)
        dist_3 = round(dist_direct * 1.38, 1)
        dur_3 = max(5, int(round((dist_3 / spd_3) * 60)) + delay_3)
        r3_coords = generate_curved_waypoints(origin_lat, origin_lon, dest_lat, dest_lon, curvature=0.36, steps=24)

        routes = [
            {
                "id": "route_1",
                "name": "Via Expressway / Main Arterial",
                "badge": "Alternative Route",
                "distance_km": dist_1,
                "duration_min": dur_1,
                "delay_min": delay_1,
                "traffic_status": "Optimal Flow" if delay_1 <= 2 else "Moderate Congestion",
                "color": "#2563EB",
                "coordinates": r1_coords
            },
            {
                "id": "route_2",
                "name": "Via City Arterial",
                "badge": "Alternative Route",
                "distance_km": dist_2,
                "duration_min": dur_2,
                "delay_min": delay_2,
                "traffic_status": "Moderate Congestion" if delay_2 <= 5 else "Heavy Flow",
                "color": "#0D9488",
                "coordinates": r2_coords
            },
            {
                "id": "route_3",
                "name": "Via Outer Parkway & Ring Bypass",
                "badge": "Alternative Route",
                "distance_km": dist_3,
                "duration_min": dur_3,
                "delay_min": delay_3,
                "traffic_status": "Optimal Flow" if delay_3 <= 2 else "Steady Flow",
                "color": "#7C3AED",
                "coordinates": r3_coords
            }
        ]

    # Enrich all routes with ST-GNN corridor forecast and optimize ordering (fastest + lowest delay first)
    corridor_label = (
        f"{stgnn_ctx['origin_corridor']} -> {stgnn_ctx['dest_corridor']}"
        if stgnn_ctx.get("origin_corridor") and stgnn_ctx.get("dest_corridor")
        else None
    )
    for r in routes:
        r["stgnn_predicted_speed"] = stgnn_ctx.get("predicted_avg_speed")
        if corridor_label:
            r["corridor_forecast"] = corridor_label

    # Dynamically assign accurate badges based on actual travel time and distance
    routes = assign_accurate_route_badges(routes)

    return {
        "origin": {
            "name": origin_name,
            "lat": origin_lat,
            "lon": origin_lon
        },
        "destination": {
            "name": dest_name,
            "lat": dest_lat,
            "lon": dest_lon
        },
        "direct_distance_km": round(dist_direct, 1),
        "data_source": source,
        "stgnn_context": stgnn_ctx,
        "routes": routes
    }
