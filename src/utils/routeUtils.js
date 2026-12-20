// Pure route formatting & badge assignment helpers (unit-testable, zero DOM/Leaflet deps)

/**
 * Format trip duration in minutes into readable hours + minutes for long routes.
 * e.g. 42 -> "42 min", 546 -> "9h 06m"
 */
export function formatDuration(totalMin) {
  const mins = Math.max(1, Math.round(Number(totalMin) || 0));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

/**
 * Dynamically assign accurate route badges based on real duration, distance, and delay numbers.
 */
export function ensureAccurateBadges(routesList) {
  if (!Array.isArray(routesList) || routesList.length === 0) return routesList;
  const minDur = Math.min(...routesList.map((r) => Number(r.duration_min ?? 99999)));
  const minDist = Math.min(...routesList.map((r) => Number(r.distance_km ?? 99999)));
  const minDelay = Math.min(...routesList.map((r) => Number(r.delay_min ?? 999)));
  let fastestClaimed = false;
  let shortestClaimed = false;

  return routesList.map((r, idx) => {
    const isFastest = Number(r.duration_min) === minDur && !fastestClaimed;
    const isShortest = Number(r.distance_km) === minDist && !shortestClaimed;
    let badge = r.badge || 'Alternative Route';
    let color = r.color || '#64748B';

    if (isFastest && isShortest) {
      badge = 'Fastest & Shortest';
      color = '#2563EB';
      fastestClaimed = true;
      shortestClaimed = true;
    } else if (isFastest) {
      badge = 'Fastest Route';
      color = '#2563EB';
      fastestClaimed = true;
    } else if (isShortest) {
      badge = 'Shortest Distance';
      color = '#0D9488';
      shortestClaimed = true;
    } else if (Number(r.delay_min) === minDelay && Number(r.delay_min) === 0) {
      badge = 'Lowest Delay';
      color = '#059669';
    } else if (idx === 1) {
      badge = 'Alternative Arterial';
      color = '#0D9488';
    } else {
      badge = 'Alternative Route';
      color = '#7C3AED';
    }
    return { ...r, badge, color };
  });
}
