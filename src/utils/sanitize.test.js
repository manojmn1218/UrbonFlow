import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeHtml,
  sanitizeHexColor,
  escapeCsvCell,
  sanitizeFavoriteRoutes,
} from './sanitize.js';

test('escapeHtml neutralizes XSS tags and quote breakout payloads', () => {
  const payload = `<img src=x onerror="alert('xss')" data-x=\`1\` &>`;
  const out = escapeHtml(payload);
  assert.ok(!out.includes('<'));
  assert.ok(!out.includes('>'));
  assert.ok(!out.includes('"'));
  assert.ok(!out.includes("'"));
  assert.ok(!out.includes('`'));
  assert.equal(
    out,
    '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot; data-x=&#96;1&#96; &amp;&gt;',
  );
});

test('sanitizeHexColor accepts only strict hex colors and falls back safely', () => {
  assert.equal(sanitizeHexColor('#2563EB'), '#2563EB');
  assert.equal(sanitizeHexColor('#abc'), '#abc');
  assert.equal(sanitizeHexColor('red; background:url(javascript:alert(1))', '#0D9488'), '#0D9488');
  assert.equal(sanitizeHexColor(null), '#2563eb');
});

test('escapeCsvCell neutralizes formula injection and escapes commas/quotes', () => {
  assert.equal(escapeCsvCell('=cmd|"/C calc"!A0'), '"\'=cmd|""/C calc""!A0"');
  assert.equal(escapeCsvCell('+1+1'), "'+1+1");
  assert.equal(escapeCsvCell('@SUM(A1:A2)'), "'@SUM(A1:A2)");
  assert.equal(escapeCsvCell('Indiranagar, BLR'), '"Indiranagar, BLR"');
  assert.equal(escapeCsvCell(42.5), '42.5');
});

test('sanitizeFavoriteRoutes validates bounds, finite numbers, and slices length', () => {
  const dirty = [
    { origin: { name: 'Valid A', lat: 12.97, lon: 77.64 }, destination: { name: 'Valid B', lat: 12.93, lon: 77.62 } },
    { origin: { name: 'Bad Lat', lat: 999, lon: 77.64 }, destination: { name: 'B', lat: 12.93, lon: 77.62 } },
    'not-an-object',
    { origin: null, destination: null },
  ];
  const res = sanitizeFavoriteRoutes(dirty);
  assert.equal(res.length, 1);
  assert.equal(res[0].origin.name, 'Valid A');
});
