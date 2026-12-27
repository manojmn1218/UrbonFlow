/**
 * Security sanitization helpers for HTML popups/tooltips, CSV export, and localStorage state.
 */

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

export function sanitizeHexColor(value, fallback = '#2563eb') {
  const s = String(value ?? '').trim();
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(s) ? s : fallback;
}

export function escapeCsvCell(value) {
  let s = String(value ?? '');
  // Guard against spreadsheet formula injection (OWASP CSV Injection)
  if (/^[\t\r ]*[=+\-@]|^[\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const isValidCoord = (lat, lon) =>
  typeof lat === 'number' &&
  Number.isFinite(lat) &&
  lat >= -90 &&
  lat <= 90 &&
  typeof lon === 'number' &&
  Number.isFinite(lon) &&
  lon >= -180 &&
  lon <= 180;

export function sanitizeFavoriteRoutes(items) {
  if (!Array.isArray(items)) return [];
  const clean = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const o = item.origin;
    const d = item.destination;
    if (!o || !d || !isValidCoord(o.lat, o.lon) || !isValidCoord(d.lat, d.lon)) continue;
    clean.push({
      id: typeof item.id === 'string' ? item.id.slice(0, 64) : `${o.lat},${o.lon}->${d.lat},${d.lon}`,
      origin: {
        name: String(o.name ?? 'Origin').slice(0, 120),
        lat: Number(o.lat),
        lon: Number(o.lon),
      },
      destination: {
        name: String(d.name ?? 'Destination').slice(0, 120),
        lat: Number(d.lat),
        lon: Number(d.lon),
      },
    });
    if (clean.length >= 12) break;
  }
  return clean;
}
