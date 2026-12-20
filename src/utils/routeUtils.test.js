import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, ensureAccurateBadges } from './routeUtils.js';

test('formatDuration handles short and multi-hour trips cleanly', () => {
  assert.equal(formatDuration(0), '1 min');
  assert.equal(formatDuration(14.6), '15 min');
  assert.equal(formatDuration(60), '1h 00m');
  assert.equal(formatDuration(546), '9h 06m');
});

test('ensureAccurateBadges assigns Fastest & Shortest when one route wins both', () => {
  const routes = [
    { id: 'r1', duration_min: 18, distance_km: 5.2, delay_min: 2 },
    { id: 'r2', duration_min: 25, distance_km: 6.4, delay_min: 6 },
    { id: 'r3', duration_min: 22, distance_km: 7.1, delay_min: 1 },
  ];
  const badged = ensureAccurateBadges(routes);
  assert.equal(badged[0].badge, 'Fastest & Shortest');
  assert.equal(badged[1].badge, 'Alternative Arterial');
  assert.equal(badged[2].badge, 'Alternative Route');
});

test('ensureAccurateBadges never labels a longer route as Shortest Distance', () => {
  const routes = [
    { id: 'r1', duration_min: 20, distance_km: 8.5, delay_min: 1 },
    { id: 'r2', duration_min: 27, distance_km: 9.2, delay_min: 4 },
    { id: 'r3', duration_min: 29, distance_km: 6.1, delay_min: 5 },
  ];
  const badged = ensureAccurateBadges(routes);
  assert.equal(badged[0].badge, 'Fastest Route');
  assert.equal(badged[1].badge, 'Alternative Arterial');
  assert.equal(badged[2].badge, 'Shortest Distance');
});

test('ensureAccurateBadges handles empty and single-route arrays', () => {
  assert.deepEqual(ensureAccurateBadges([]), []);
  const single = ensureAccurateBadges([{ id: 'only', duration_min: 12, distance_km: 3.1, delay_min: 0 }]);
  assert.equal(single[0].badge, 'Fastest & Shortest');
});
