import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRAINED_LOCATIONS,
  ALL_LOCATIONS,
  filterTrainedLocations,
  getSubLocations,
  mergeSearchResults,
} from './trainedLocations.js';

test('has 8 trained corridors and 40 sub-locations (48 total spots)', () => {
  assert.equal(TRAINED_LOCATIONS.length, 8);
  const subCount = TRAINED_LOCATIONS.reduce((sum, c) => sum + (c.subLocations?.length || 0), 0);
  assert.equal(subCount, 40);
  assert.equal(ALL_LOCATIONS.length, 48);
});

test('every corridor has valid coordinates and unique code', () => {
  const codes = new Set();
  for (const loc of TRAINED_LOCATIONS) {
    assert.ok(!codes.has(loc.code), `Duplicate code: ${loc.code}`);
    codes.add(loc.code);
    assert.ok(loc.lat > 12.5 && loc.lat < 13.5, `Invalid lat for ${loc.code}`);
    assert.ok(loc.lon > 77.2 && loc.lon < 78.0, `Invalid lon for ${loc.code}`);
    assert.equal(getSubLocations(loc.code).length, 5);
  }
});

test('filterTrainedLocations matches corridor names, codes, and sub-location landmarks', () => {
  const byCode = filterTrainedLocations('IND');
  assert.ok(byCode.some((x) => x.code === 'IND'));

  const bySub = filterTrainedLocations('Sony World');
  assert.ok(bySub.some((x) => x.name.includes('Sony World') && x.code === 'KOR'));

  const empty = filterTrainedLocations('nonexistent-xyz-999');
  assert.equal(empty.length, 0);
});

test('mergeSearchResults prioritizes local matches and deduplicates by name', () => {
  const local = [
    { name: 'Indiranagar, Bengaluru', lat: 12.9784, lon: 77.6408, code: 'IND' },
  ];
  const remote = [
    { name: 'Indiranagar, Bengaluru', lat: 12.9784, lon: 77.6408 },
    { name: 'Indiranagar Metro Station', lat: 12.9784, lon: 77.6387 },
  ];
  const merged = mergeSearchResults(local, remote);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].code, 'IND');
  assert.equal(merged[1].name, 'Indiranagar Metro Station');
});
