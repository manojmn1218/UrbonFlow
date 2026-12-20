"""
UrbanFlow AI — Idempotent Supabase Database Seed Script
Populates:
  1. public.corridors            (8 Bengaluru ST-GNN graph nodes)
  2. public.sub_locations        (40 selectable Bengaluru landmarks)
  3. public.traffic_observations (17,536 historical records from traffic_dataset_8_corridors.csv)

Usage:
  1. Run supabase/schema.sql in your Supabase SQL Editor first.
  2. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env
  3. Execute: python backend/seed_supabase.py
"""

import csv
import os
import sys
from pathlib import Path

CURRENT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(CURRENT_DIR))

from dotenv import load_dotenv

load_dotenv(CURRENT_DIR / ".env")

import supabase_service
from tomtom_service import TRAINED_CORRIDOR_PLACES, TRAINED_SUB_LOCATION_PLACES
from train_model import AREA_META, UNIFIED_DATA_PATH

BATCH_SIZE = 500


def build_corridor_rows():
    place_by_code = {p["code"]: p for p in TRAINED_CORRIDOR_PLACES}
    rows = []
    for code, meta in AREA_META.items():
        place = place_by_code.get(code, {})
        rows.append({
            "code": code,
            "name": meta["name"],
            "full_name": place.get("name", f"{meta['name']}, Bengaluru"),
            "address": place.get("address", f"{meta['name']}, Bengaluru (Trained Node: {code})"),
            "lat": float(meta["lat"]),
            "lon": float(meta["lon"]),
            "free_flow_speed": float(meta["free_flow_speed"]),
            "avg_vol_15m": float(meta.get("avg_vol_15m", 800.0)),
            "source": place.get("source", "ST-GNN Trained Node"),
        })
    return rows


def build_sub_location_rows():
    rows = []
    for sub in TRAINED_SUB_LOCATION_PLACES:
        short_name = sub["name"].split(",")[0].strip()
        landmark = sub["address"].split(",")[0].strip()
        rows.append({
            "corridor_code": sub["code"],
            "name": sub["name"],
            "short_name": short_name,
            "landmark": landmark,
            "address": sub["address"],
            "lat": float(sub["lat"]),
            "lon": float(sub["lon"]),
            "source": sub.get("source", "ST-GNN Trained Node"),
        })
    return rows


def seed_observations():
    if not UNIFIED_DATA_PATH.exists():
        raise FileNotFoundError(f"Unified dataset not found at {UNIFIED_DATA_PATH}")

    batch = []
    total = 0
    with open(UNIFIED_DATA_PATH, "r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            ts = row["timestamp"].strip()
            # Store Bengaluru local timestamps explicitly with +05:30 offset if naive
            if "+" not in ts and "Z" not in ts and "T" not in ts:
                ts = ts.replace(" ", "T") + "+05:30"
            batch.append({
                "timestamp": ts,
                "slot_key": row["slot_key"],
                "area": row["area"],
                "volume_15m": float(row["volume_15m"]),
                "speed_kmph": float(row["speed_kmph"]),
                "target_volume_next_15m": float(row["target_volume_next_15m"]),
                "target_speed_next_15m": float(row["target_speed_next_15m"]),
                "weather_sev": float(row["weather_sev"]),
                "incident_flag": float(row["incident_flag"]),
                "has_explicit_next": float(row["has_explicit_next"]),
                "data_status": row["data_status"],
                "source_group": row["source_group"],
            })
            if len(batch) >= BATCH_SIZE:
                supabase_service.upsert_rows(
                    "traffic_observations",
                    batch,
                    on_conflict="timestamp,area,source_group",
                )
                total += len(batch)
                print(f"  -> Upserted {total} observations...", flush=True)
                batch.clear()

    if batch:
        supabase_service.upsert_rows(
            "traffic_observations",
            batch,
            on_conflict="timestamp,area,source_group",
        )
        total += len(batch)
        batch.clear()
    return total


def main():
    dry_run = "--dry-run" in sys.argv
    corridors = build_corridor_rows()
    sub_locations = build_sub_location_rows()

    if dry_run:
        obs_exists = UNIFIED_DATA_PATH.exists()
        obs_rows = 0
        if obs_exists:
            with open(UNIFIED_DATA_PATH, "r", encoding="utf-8", newline="") as f:
                obs_rows = sum(1 for _ in csv.DictReader(f))
        print(f"[DRY-RUN OK] corridors={len(corridors)}, sub_locations={len(sub_locations)}, observations={obs_rows}")
        print(f"             csv_path={UNIFIED_DATA_PATH}")
        return

    if not supabase_service.is_write_configured():
        print("ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env")
        print("Steps:")
        print("  1. Create a Supabase project at https://supabase.com")
        print("  2. Run supabase/schema.sql in the Supabase SQL Editor")
        print("  3. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to backend/.env")
        print("  (Tip: pass --dry-run to validate seed payloads locally without credentials)")
        sys.exit(1)

    print("Seeding UrbanFlow AI database on Supabase...")
    supabase_service.upsert_rows("corridors", corridors, on_conflict="code")
    print(f"[OK] Upserted {len(corridors)} corridors")

    supabase_service.upsert_rows("sub_locations", sub_locations, on_conflict="corridor_code,name")
    print(f"[OK] Upserted {len(sub_locations)} sub-locations")

    obs_count = seed_observations()
    print(f"[OK] Upserted {obs_count} traffic observations")

    status = supabase_service.get_status()
    print("\nFinal Supabase row counts:", status.get("tables"))


if __name__ == "__main__":
    main()
