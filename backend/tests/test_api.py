"""Automated backend API & validation tests for UrbanFlow AI."""
import os
import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
import main  # noqa: E402
import seed_supabase  # noqa: E402


class UrbanFlowBackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(main.app)

    def test_root_lists_core_endpoints(self):
        r = self.client.get("/")
        self.assertEqual(r.status_code, 200)
        eps = r.json().get("endpoints", {})
        for key in ("health", "corridors", "corridors_snapshot", "observations", "area_predict", "calculate_routes"):
            self.assertIn(key, eps, f"Missing endpoint key: {key}")

    def test_health_and_model_ready(self):
        r = self.client.get("/api/health")
        self.assertEqual(r.status_code, 200)
        data = r.json()
        self.assertEqual(data["status"], "ok")
        self.assertTrue(data["model_ready"])
        self.assertIn("supabase", data)

    def test_corridors_and_supabase_seed_integrity(self):
        corridors = seed_supabase.build_corridor_rows()
        subs = seed_supabase.build_sub_location_rows()
        self.assertEqual(len(corridors), 8)
        self.assertEqual(len(subs), 40)
        valid_codes = {c["code"] for c in corridors}
        for s in subs:
            self.assertIn(s["corridor_code"], valid_codes)

        r = self.client.get("/api/corridors")
        self.assertEqual(r.status_code, 200)
        d = r.json()
        self.assertEqual(d["count"], 8)
        self.assertEqual(sum(len(c["sub_locations"]) for c in d["corridors"]), 40)

    def test_observations_pagination_and_filters(self):
        r_all = self.client.get("/api/observations?area=ALL&limit=10&offset=0")
        self.assertEqual(r_all.status_code, 200)
        self.assertEqual(r_all.json()["total"], 17536)
        self.assertEqual(len(r_all.json()["rows"]), 10)

        r_ind = self.client.get("/api/observations?area=IND&limit=5&offset=0")
        self.assertEqual(r_ind.status_code, 200)
        self.assertTrue(all(row["area"] == "IND" for row in r_ind.json()["rows"]))

        r_inc = self.client.get("/api/observations?area=ALL&weather=heavy_rain&incident_only=true&limit=20")
        self.assertEqual(r_inc.status_code, 200)
        for row in r_inc.json()["rows"]:
            self.assertGreaterEqual(row["incident_flag"], 0.5)
            self.assertGreaterEqual(row["weather_sev"], 0.9)

        # Out-of-bounds query params rejected
        self.assertEqual(self.client.get("/api/observations?limit=0").status_code, 422)
        self.assertEqual(self.client.get("/api/observations?limit=9999").status_code, 422)
        self.assertEqual(self.client.get("/api/observations?offset=-1").status_code, 422)

    def test_corridors_snapshot_weather_stress_drop(self):
        clear = self.client.get("/api/corridors/snapshot?weather_sev=0.0&incident_flag=0.0").json()
        storm = self.client.get("/api/corridors/snapshot?weather_sev=1.0&incident_flag=1.0").json()
        self.assertEqual(clear["count"], 8)
        self.assertEqual(storm["count"], 8)
        avg_clear = sum(c["predicted_speed_15m"] for c in clear["corridors"]) / 8.0
        avg_storm = sum(c["predicted_speed_15m"] for c in storm["corridors"]) / 8.0
        self.assertGreater(avg_clear, avg_storm)

    def test_sensors_and_predict_endpoints(self):
        self.assertEqual(self.client.get("/api/sensors/SN-402").status_code, 200)
        self.assertEqual(self.client.get("/api/sensors/NOPE").status_code, 404)
        self.assertEqual(self.client.get("/api/predict?sensor_id=SN-402&horizon=15m").status_code, 200)
        post = self.client.post("/api/predict", json={"sensor_id": "SN-402", "horizon": "30m"})
        self.assertEqual(post.status_code, 200)
        self.assertEqual(post.json()["horizon"], "30m")

    def test_area_predict_horizons(self):
        r = self.client.get("/api/model/area-predict?area=BEL&speed_kmph=25&volume_15m=600&weather_sev=0.6&incident_flag=1.0&horizon=60m")
        self.assertEqual(r.status_code, 200)
        data = r.json()
        self.assertIn("predicted_speed", data)
        self.assertIn("predicted_volume_15m", data)
        self.assertIn("all_horizons", data)
        self.assertIn("60m", data["all_horizons"])

    def test_route_coordinate_validation(self):
        r_bad = self.client.get("/api/routes/calculate?origin_lat=999&origin_lon=77.6&dest_lat=12.9&dest_lon=77.6")
        self.assertEqual(r_bad.status_code, 422)

    def test_route_badges_accuracy(self):
        r = self.client.get(
            "/api/routes/calculate?origin_lat=12.9780&origin_lon=77.6382"
            "&dest_lat=12.9340&dest_lon=77.6210&origin_name=100+Feet+Rd&dest_name=Sony+World"
        )
        self.assertEqual(r.status_code, 200)
        routes = r.json()["routes"]
        self.assertGreaterEqual(len(routes), 2)
        min_dist = min(rt["distance_km"] for rt in routes)
        min_dur = min(rt["duration_min"] for rt in routes)
        for rt in routes:
            if "Shortest" in rt["badge"]:
                self.assertEqual(rt["distance_km"], min_dist)
            if "Fastest" in rt["badge"]:
                self.assertEqual(rt["duration_min"], min_dur)

    def test_production_guards_block_mutating_endpoints(self):
        import supabase_service

        prev_env = os.environ.get("ENVIRONMENT")
        prev_allow = os.environ.get("ALLOW_PROD_RETRAIN")
        prev_supa_url = os.environ.get("SUPABASE_URL")
        try:
            os.environ["ENVIRONMENT"] = "production"
            os.environ["ALLOW_PROD_RETRAIN"] = "false"

            # Mutating & settings endpoints blocked in production
            self.assertEqual(self.client.post("/api/model/train").status_code, 403)
            self.assertEqual(self.client.get("/api/settings/tomtom").status_code, 403)
            self.assertEqual(self.client.post("/api/settings/tomtom", json={"api_key": "fake"}).status_code, 403)
            self.assertEqual(self.client.get("/api/settings/google").status_code, 403)
            self.assertEqual(self.client.post("/api/settings/google", json={"api_key": "fake"}).status_code, 403)

            # Root, health & db status hide internal discovery/provider flags in production
            r_root = self.client.get("/")
            self.assertEqual(r_root.status_code, 200)
            self.assertNotIn("endpoints", r_root.json())

            r_h = self.client.get("/api/health")
            self.assertEqual(r_h.status_code, 200)
            hb = r_h.json()
            self.assertNotIn("environment", hb)
            self.assertNotIn("google_maps_configured", hb)
            self.assertNotIn("tomtom_configured", hb)
            self.assertNotIn("error", hb.get("supabase", {}))
            self.assertIn("max-age=31536000", r_h.headers.get("strict-transport-security", ""))

            r_db = self.client.get("/api/db/status")
            self.assertEqual(r_db.status_code, 200)
            self.assertNotIn("error", r_db.json())
            self.assertNotIn("configured", r_db.json())

            # Enforce HTTPS Supabase URLs in production
            os.environ["SUPABASE_URL"] = "http://insecure.supabase.co"
            self.assertEqual(supabase_service.get_supabase_url(), "")
        finally:
            if prev_env is None:
                os.environ.pop("ENVIRONMENT", None)
            else:
                os.environ["ENVIRONMENT"] = prev_env
            if prev_allow is None:
                os.environ.pop("ALLOW_PROD_RETRAIN", None)
            else:
                os.environ["ALLOW_PROD_RETRAIN"] = prev_allow
            if prev_supa_url is None:
                os.environ.pop("SUPABASE_URL", None)
            else:
                os.environ["SUPABASE_URL"] = prev_supa_url

    def test_cors_preflight(self):
        for origin in ("https://urbonflow.vercel.app", "https://urbonflow-git-main-demo.vercel.app"):
            r = self.client.options(
                "/api/health",
                headers={
                    "Origin": origin,
                    "Access-Control-Request-Method": "GET",
                },
            )
            self.assertIn(r.status_code, (200, 204))
            self.assertIn("access-control-allow-origin", r.headers)

        # Untrusted third-party *.vercel.app origins should not match scoped UrbanFlow CORS regex
        if "*" not in main._cors_origins:
            bad = self.client.options(
                "/api/health",
                headers={
                    "Origin": "https://evil-attacker.vercel.app",
                    "Access-Control-Request-Method": "GET",
                },
            )
            self.assertNotIn("access-control-allow-origin", bad.headers)

    def test_dataset_summary_and_hourly_profile(self):
        rs = self.client.get("/api/analytics/dataset-summary")
        self.assertEqual(rs.status_code, 200)
        summary = rs.json()
        self.assertEqual(summary["total_rows"], 17536)
        self.assertEqual(len(summary["corridors"]), 8)
        self.assertGreaterEqual(len(summary["weather_breakdown"]), 3)
        self.assertIn("weekday", summary["weekday_vs_weekend"])
        self.assertIn("weekend", summary["weekday_vs_weekend"])

        rh_all = self.client.get("/api/analytics/hourly-profile?area=ALL")
        self.assertEqual(rh_all.status_code, 200)
        self.assertEqual(len(rh_all.json()["profile"]), 4)
        self.assertEqual([p["hour"] for p in rh_all.json()["profile"]], ["08:00", "09:00", "18:00", "20:00"])

        rh = self.client.get("/api/analytics/hourly-profile?area=IND")
        self.assertEqual(rh.status_code, 200)
        self.assertEqual(rh.json()["area"], "IND")
        self.assertEqual([p["hour"] for p in rh.json()["profile"]], ["08:00", "20:00"])

        self.assertEqual(self.client.get("/api/analytics/hourly-profile?area=BAD").status_code, 404)

    def test_supabase_filter_params_builder(self):
        import supabase_service
        from unittest.mock import patch, MagicMock

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.headers = {"Content-Range": "0-0/19"}
        mock_resp.json.return_value = []

        with patch.object(supabase_service, "is_configured", return_value=True), \
             patch.object(supabase_service, "get_supabase_url", return_value="https://demo.supabase.co"), \
             patch.object(supabase_service, "get_read_key", return_value="anon-key"), \
             patch.object(supabase_service.requests, "get", return_value=mock_resp) as mock_get:
            out = supabase_service.fetch_observations(area="bel", limit=10, offset=0, weather="heavy_rain", incident_only=True)
            self.assertEqual(out["source"], "supabase")
            self.assertEqual(out["total"], 19)
            passed_params = mock_get.call_args.kwargs["params"]
            self.assertEqual(passed_params["area"], "eq.BEL")
            self.assertEqual(passed_params["weather_sev"], "gte.0.9")
            self.assertEqual(passed_params["incident_flag"], "gte.0.5")

    def test_supabase_key_headers_and_write_guard(self):
        import supabase_service

        jwt_headers = supabase_service._headers("aaa.bbb.ccc")
        self.assertEqual(jwt_headers["apikey"], "aaa.bbb.ccc")
        self.assertEqual(jwt_headers["Authorization"], "Bearer aaa.bbb.ccc")

        opaque_headers = supabase_service._headers("sb_secret_test_key_123")
        self.assertEqual(opaque_headers["apikey"], "sb_secret_test_key_123")
        self.assertNotIn("Authorization", opaque_headers)

        prev_url = os.environ.get("SUPABASE_URL")
        prev_svc = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        try:
            os.environ["SUPABASE_URL"] = "https://demo.supabase.co"
            os.environ["SUPABASE_SERVICE_ROLE_KEY"] = "sb_publishable_wrong_key"
            self.assertFalse(supabase_service.is_write_configured())
            os.environ["SUPABASE_SERVICE_ROLE_KEY"] = "sb_secret_valid_key"
            self.assertTrue(supabase_service.is_write_configured())
        finally:
            if prev_url is None:
                os.environ.pop("SUPABASE_URL", None)
            else:
                os.environ["SUPABASE_URL"] = prev_url
            if prev_svc is None:
                os.environ.pop("SUPABASE_SERVICE_ROLE_KEY", None)
            else:
                os.environ["SUPABASE_SERVICE_ROLE_KEY"] = prev_svc

    def test_privacy_no_key_substrings_or_write_flags_exposed(self):
        prev_tt = os.environ.get("TOMTOM_API_KEY")
        prev_gg = os.environ.get("GOOGLE_MAPS_API_KEY")
        try:
            os.environ["TOMTOM_API_KEY"] = "SECRET_TOMTOM_XYZ9"
            os.environ["GOOGLE_MAPS_API_KEY"] = "AIzaSECRET_GOOGLE_999"

            r_tt = self.client.get("/api/settings/tomtom")
            self.assertEqual(r_tt.status_code, 200)
            self.assertEqual(r_tt.json()["masked_key"], "Configured")
            self.assertNotIn("SECRET", r_tt.text)
            self.assertNotIn("XYZ9", r_tt.text)

            r_gg = self.client.get("/api/settings/google")
            self.assertEqual(r_gg.status_code, 200)
            self.assertEqual(r_gg.json()["masked_key"], "Configured")
            self.assertNotIn("AIza", r_gg.text)
            self.assertNotIn("999", r_gg.text)

            r_h = self.client.get("/api/health")
            self.assertEqual(r_h.status_code, 200)
            self.assertNotIn("write_enabled", r_h.json().get("supabase", {}))
            self.assertEqual(r_h.headers.get("x-content-type-options"), "nosniff")
            self.assertEqual(r_h.headers.get("x-frame-options"), "DENY")
            self.assertEqual(r_h.headers.get("referrer-policy"), "no-referrer")
            self.assertEqual(r_h.headers.get("x-permitted-cross-domain-policies"), "none")
            self.assertEqual(r_h.headers.get("cross-origin-opener-policy"), "same-origin")
            self.assertIn("no-store", r_tt.headers.get("cache-control", ""))
            self.assertIn("no-store", r_h.headers.get("cache-control", ""))

            # Internal CSV file paths are stripped from /api/model/metrics dataset metadata
            r_metrics = self.client.get("/api/model/metrics")
            self.assertEqual(r_metrics.status_code, 200)
            ds = r_metrics.json().get("dataset", {})
            self.assertNotIn("source_file", ds)
            self.assertNotIn("unified_file", ds)
        finally:
            if prev_tt is None:
                os.environ.pop("TOMTOM_API_KEY", None)
            else:
                os.environ["TOMTOM_API_KEY"] = prev_tt
            if prev_gg is None:
                os.environ.pop("GOOGLE_MAPS_API_KEY", None)
            else:
                os.environ["GOOGLE_MAPS_API_KEY"] = prev_gg

    def test_tile_bounds_input_validation_and_rate_limiter(self):
        # Reject negative, excessive zoom, or out-of-range x/y coordinates (prevents integer DoS)
        self.assertEqual(self.client.get("/api/map/tile/-1/0/0.png").status_code, 422)
        self.assertEqual(self.client.get("/api/map/tile/25/0/0.png").status_code, 422)
        self.assertEqual(self.client.get("/api/map/tile/2/99/0.png").status_code, 400)

        # Reject invalid horizon / sensor_id patterns, query DoS, oversized headers, and key injection
        self.assertEqual(self.client.get("/api/predict?sensor_id=SN-402&horizon=999m").status_code, 422)
        self.assertEqual(self.client.get("/api/sensors/bad$id").status_code, 422)
        self.assertEqual(self.client.get("/api/observations?limit=201").status_code, 422)
        self.assertEqual(self.client.get("/api/observations?offset=999999").status_code, 422)
        self.assertEqual(self.client.get("/api/kpi?" + ("a=1&" * 140)).status_code, 400)
        self.assertEqual(
            self.client.post(
                "/api/predict",
                headers={"Content-Type": "application/json"},
                content='{"sensor_id":"SN-402","horizon":"15m","pad":"' + ("x" * 20000) + '"}',
            ).status_code,
            413,
        )

        prev_env = os.environ.get("ENVIRONMENT")
        try:
            os.environ["ENVIRONMENT"] = "development"
            bad_key = self.client.post("/api/settings/tomtom", json={"api_key": "abc\nINJECT=1"})
            self.assertEqual(bad_key.status_code, 400)
        finally:
            if prev_env is None:
                os.environ.pop("ENVIRONMENT", None)
            else:
                os.environ["ENVIRONMENT"] = prev_env

        # Exercise sliding-window rate limiter on /api/kpi cleanly
        prev_limit = os.environ.get("RATE_LIMIT_API_PER_MIN")
        try:
            with main._RATE_LOCK:
                main._RATE_BUCKETS.clear()
            os.environ["RATE_LIMIT_API_PER_MIN"] = "2"
            self.assertEqual(self.client.get("/api/kpi").status_code, 200)
            self.assertEqual(self.client.get("/api/kpi").status_code, 200)
            blocked = self.client.get("/api/kpi")
            self.assertEqual(blocked.status_code, 429)
            self.assertIn("retry-after", blocked.headers)
        finally:
            with main._RATE_LOCK:
                main._RATE_BUCKETS.clear()
            if prev_limit is None:
                os.environ.pop("RATE_LIMIT_API_PER_MIN", None)
            else:
                os.environ["RATE_LIMIT_API_PER_MIN"] = prev_limit


if __name__ == "__main__":
    unittest.main(verbosity=2)
