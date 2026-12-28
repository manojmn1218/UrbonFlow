// UrbanFlow AI - Frontend API Client (Local Dev + Render Production)

const RAW_API_ORIGIN = (import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8000').trim();
const CLEAN_ORIGIN = RAW_API_ORIGIN.replace(/\/+$/, '').replace(/\/api$/i, '');
// Enforce HTTPS for non-local API origins in production builds to prevent downgrade leaks
export const API_ORIGIN =
  import.meta.env?.PROD && !/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(CLEAN_ORIGIN)
    ? CLEAN_ORIGIN.replace(/^http:\/\//i, 'https://')
    : CLEAN_ORIGIN;
export const API_BASE = `${API_ORIGIN}/api`;

const DEFAULT_TIMEOUT_MS = 18000;

async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generic API fetch helper with timeout and automatic fallback to static data
 */
export async function fetchApi(endpoint, fallbackData = null, timeoutMs = DEFAULT_TIMEOUT_MS) {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE}${endpoint}`,
      { headers: { Accept: 'application/json' } },
      timeoutMs,
    );
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch {
    // Graceful fallback to static data if backend is offline or waking up
    return fallbackData;
  }
}

/**
 * Check if the FastAPI backend is running and reachable
 */
export async function checkBackendHealth() {
  try {
    const res = await fetchWithTimeout(`${API_ORIGIN}/api/health`, { method: 'GET' }, 45000);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Fetch detailed backend health (ST-GNN readiness, Supabase status, map API flags)
 */
export async function getHealthStatus() {
  return await fetchApi('/health', null);
}

/**
 * Fetch Supabase connection status and table row counts
 */
export async function getDbStatus() {
  return await fetchApi('/db/status', { configured: false, connected: false, mode: 'local_fallback' });
}

/**
 * Fetch 8 trained corridors + 40 sub-locations (Supabase with local fallback)
 */
export async function getCorridors(fallback = null) {
  return await fetchApi('/corridors', fallback);
}

/**
 * Fetch paginated historical traffic observations (Supabase with cached local CSV fallback)
 */
export async function getObservations(area = 'ALL', limit = 25, offset = 0, weather = 'all', incidentOnly = false) {
  const params = new URLSearchParams({
    area,
    limit: String(limit),
    offset: String(offset),
  });
  if (weather && weather !== 'all') params.set('weather', weather);
  if (incidentOnly) params.set('incident_only', 'true');
  return await fetchApi(`/observations?${params.toString()}`, { source: 'offline', total: 0, rows: [] });
}

/**
 * Fetch fast batch ST-GNN snapshot across all 8 trained Bengaluru corridors
 */
export async function getCorridorsSnapshot(weatherSev = 0.0, incidentFlag = 0.0) {
  const q = `weather_sev=${encodeURIComponent(weatherSev)}&incident_flag=${encodeURIComponent(incidentFlag)}`;
  return await fetchApi(`/corridors/snapshot?${q}`, { count: 0, corridors: [] });
}

/**
 * Fetch real empirical EDA statistics computed from the 17,536-row unified CSV
 */
export async function getDatasetSummary() {
  return await fetchApi('/analytics/dataset-summary', null);
}

/**
 * Fetch real 24-hour empirical average speed & volume curve for ALL or one corridor (HEB..KRP)
 */
export async function getHourlyProfile(area = 'ALL') {
  return await fetchApi(`/analytics/hourly-profile?area=${encodeURIComponent(area)}`, null);
}

/**
 * Run interactive what-if ST-GNN scenario prediction for any corridor
 */
export async function predictAreaScenario({
  area = 'IND',
  speedKmph = null,
  volume15m = null,
  horizon = '15m',
  weatherSev = 0.0,
  incidentFlag = 0.0,
}) {
  const params = new URLSearchParams({
    area,
    horizon,
    weather_sev: String(weatherSev),
    incident_flag: String(incidentFlag),
  });
  if (speedKmph !== null && speedKmph !== undefined) params.set('speed_kmph', String(speedKmph));
  if (volume15m !== null && volume15m !== undefined) params.set('volume_15m', String(volume15m));
  return await fetchApi(`/model/area-predict?${params.toString()}`, null);
}

/**
 * Fetch live prediction for a sensor and time horizon
 */
export async function getPrediction(sensorId, horizon = '15m') {
  return await fetchApi(`/predict?sensor_id=${encodeURIComponent(sensorId)}&horizon=${encodeURIComponent(horizon)}`);
}

/**
 * Fetch citywide KPI telemetry
 */
export async function getKpiMetrics(fallback) {
  return await fetchApi('/kpi', fallback);
}

/**
 * Fetch sensor grid
 */
export async function getSensors(zoneId = 'all', fallback = []) {
  const query = zoneId && zoneId !== 'all' ? `?zone_id=${encodeURIComponent(zoneId)}` : '';
  return await fetchApi(`/sensors${query}`, fallback);
}

/**
 * Fetch monitored arterial routes
 */
export async function getRoutes(fallback = []) {
  return await fetchApi('/routes', fallback);
}

/**
 * Fetch 24-hour traffic trend
 */
export async function getHourlyTrend(fallback = []) {
  return await fetchApi('/analytics/trend', fallback);
}

/**
 * Search global locations via Google/TomTom Places API (with OSM Nominatim default)
 */
export async function searchLocations(query) {
  if (!query || query.trim().length === 0) return [];
  return await fetchApi(`/location/search?query=${encodeURIComponent(query.trim())}`, []);
}

/**
 * Get real-time traffic flow and ST-GNN predictions for specific coordinates
 */
export async function getLocationTraffic(lat, lon, name = 'Custom Location', horizon = '15m') {
  return await fetchApi(
    `/location/traffic?lat=${lat}&lon=${lon}&name=${encodeURIComponent(name)}&horizon=${encodeURIComponent(horizon)}`
  );
}

/**
 * Calculate multi-route alternatives between Origin (Point A) and Destination (Point B)
 */
export async function calculateRoutes(originLat, originLon, destLat, destLon, originName = 'Origin', destName = 'Destination') {
  const query = `origin_lat=${originLat}&origin_lon=${originLon}&dest_lat=${destLat}&dest_lon=${destLon}&origin_name=${encodeURIComponent(originName)}&dest_name=${encodeURIComponent(destName)}`;
  return await fetchApi(`/routes/calculate?${query}`, {
    origin: { name: originName, lat: originLat, lon: originLon },
    destination: { name: destName, lat: destLat, lon: destLon },
    direct_distance_km: 12.0,
    routes: [],
  });
}

/**
 * Get TomTom API configuration status
 */
export async function getTomTomSettings() {
  return await fetchApi('/settings/tomtom', { configured: false, masked_key: '' });
}

/**
 * Get Google Location / Maps API configuration status
 */
export async function getGoogleSettings() {
  return await fetchApi('/settings/google', { configured: false, masked_key: '' });
}

/**
 * Save / Update Google Maps & Location API Key
 */
export async function saveGoogleKey(apiKey) {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/settings/google`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ api_key: apiKey }),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch {
    return { status: 'error', error: 'Request failed or disabled in this environment' };
  }
}

/**
 * Save / Update TomTom API Key
 */
export async function saveTomTomKey(apiKey) {
  try {
    const res = await fetchWithTimeout(`${API_BASE}/settings/tomtom`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ api_key: apiKey }),
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch {
    return { status: 'error', error: 'Request failed or disabled in this environment' };
  }
}

/**
 * Trigger ST-GNN model retraining on backend
 */
export async function retrainModel() {
  const res = await fetchWithTimeout(`${API_BASE}/model/train`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  }, 60000);
  if (!res.ok) throw new Error(`HTTP error ${res.status}`);
  return await res.json();
}
