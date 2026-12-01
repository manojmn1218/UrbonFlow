/**
 * Trained Bengaluru ST-GNN Graph Corridors (matching backend/train_model.py AREA_META)
 * Each corridor has sub-locations — real Bengaluru landmarks within that corridor's
 * coverage zone. Sub-locations inherit the parent corridor's `code` and `source`
 * so the backend ST-GNN inference correctly identifies the graph node.
 */
export const TRAINED_LOCATIONS = [
  {
    code: 'IND',
    shortLabel: 'Indiranagar',
    name: 'Indiranagar, Bengaluru',
    address: '100 Feet Rd & CMH Corridor, Bengaluru (Trained Node: IND)',
    lat: 12.9784,
    lon: 77.6408,
    freeFlowSpeed: 58,
    source: 'ST-GNN Trained Node',
    subLocations: [
      { name: '100 Feet Road, Indiranagar', shortName: '100 Feet Rd', lat: 12.9780, lon: 77.6382, landmark: '100 Feet Road' },
      { name: 'CMH Road, Indiranagar', shortName: 'CMH Road', lat: 12.9815, lon: 77.6425, landmark: 'CMH Road' },
      { name: 'Defence Colony, Indiranagar', shortName: 'Defence Colony', lat: 12.9752, lon: 77.6440, landmark: 'Defence Colony' },
      { name: '12th Main Road, Indiranagar', shortName: '12th Main', lat: 12.9790, lon: 77.6360, landmark: '12th Main Road' },
      { name: 'Domlur, Indiranagar', shortName: 'Domlur', lat: 12.9610, lon: 77.6387, landmark: 'Domlur Flyover' },
    ],
  },
  {
    code: 'KOR',
    shortLabel: 'Koramangala',
    name: 'Koramangala, Bengaluru',
    address: 'Inner Ring Rd & Sony World, Bengaluru (Trained Node: KOR)',
    lat: 12.9352,
    lon: 77.6245,
    freeFlowSpeed: 55,
    source: 'ST-GNN Trained Node',
    subLocations: [
      { name: 'Inner Ring Road, Koramangala', shortName: 'Inner Ring Rd', lat: 12.9365, lon: 77.6180, landmark: 'Inner Ring Road' },
      { name: 'Sony World Junction, Koramangala', shortName: 'Sony World Jn', lat: 12.9340, lon: 77.6210, landmark: 'Sony World Junction' },
      { name: 'Forum Mall, Koramangala', shortName: 'Forum Mall', lat: 12.9344, lon: 77.6117, landmark: 'Forum Mall' },
      { name: '80 Feet Road, Koramangala', shortName: '80 Feet Rd', lat: 12.9380, lon: 77.6250, landmark: '80 Feet Road' },
      { name: '5th Block, Koramangala', shortName: '5th Block', lat: 12.9335, lon: 77.6262, landmark: 'Koramangala 5th Block' },
    ],
  },
  {
    code: 'WHI',
    shortLabel: 'Whitefield',
    name: 'Whitefield, Bengaluru',
    address: 'ITPL Main Rd & Hope Farm, Bengaluru (Trained Node: WHI)',
    lat: 12.9698,
    lon: 77.7500,
    freeFlowSpeed: 60,
    source: 'ST-GNN Trained Node',
    subLocations: [
      { name: 'ITPL Main Road, Whitefield', shortName: 'ITPL Main Rd', lat: 12.9856, lon: 77.7315, landmark: 'ITPL Main Road' },
      { name: 'Hope Farm Junction, Whitefield', shortName: 'Hope Farm Jn', lat: 12.9710, lon: 77.7495, landmark: 'Hope Farm Junction' },
      { name: 'Whitefield Main Road', shortName: 'Main Road', lat: 12.9700, lon: 77.7520, landmark: 'Whitefield Main Road' },
      { name: 'Palm Meadows, Whitefield', shortName: 'Palm Meadows', lat: 12.9640, lon: 77.7440, landmark: 'Palm Meadows' },
      { name: 'Varthur Road, Whitefield', shortName: 'Varthur Rd', lat: 12.9560, lon: 77.7405, landmark: 'Varthur Road' },
    ],
  },
  {
    code: 'HEB',
    shortLabel: 'Hebbal',
    name: 'Hebbal, Bengaluru',
    address: 'Hebbal Flyover & Airport Arterial, Bengaluru (Trained Node: HEB)',
    lat: 13.0358,
    lon: 77.5970,
    freeFlowSpeed: 65,
    source: 'ST-GNN Trained Node',
    subLocations: [
      { name: 'Hebbal Flyover, Bengaluru', shortName: 'Hebbal Flyover', lat: 13.0350, lon: 77.5950, landmark: 'Hebbal Flyover' },
      { name: 'Esteem Mall Junction, Hebbal', shortName: 'Esteem Mall Jn', lat: 13.0310, lon: 77.5940, landmark: 'Esteem Mall Junction' },
      { name: 'Bellary Road, Hebbal', shortName: 'Bellary Rd', lat: 13.0400, lon: 77.5990, landmark: 'Bellary Road' },
      { name: 'Mekhri Circle, Bengaluru', shortName: 'Mekhri Circle', lat: 13.0120, lon: 77.5820, landmark: 'Mekhri Circle' },
      { name: 'Kempegowda Airport Rd, Hebbal', shortName: 'Airport Rd', lat: 13.0500, lon: 77.6020, landmark: 'Kempegowda Airport Road' },
    ],
  },
  {
    code: 'BEL',
    shortLabel: 'Bellandur',
    name: 'Bellandur, Bengaluru',
    address: 'Outer Ring Rd & EcoSpace Junction, Bengaluru (Trained Node: BEL)',
    lat: 12.9255,
    lon: 77.6762,
    freeFlowSpeed: 50,
    source: 'ST-GNN Trained Node',
    subLocations: [
      { name: 'Outer Ring Road, Bellandur', shortName: 'Outer Ring Rd', lat: 12.9280, lon: 77.6730, landmark: 'Outer Ring Road' },
      { name: 'EcoSpace Junction, Bellandur', shortName: 'EcoSpace Jn', lat: 12.9260, lon: 77.6830, landmark: 'EcoSpace Business Park' },
      { name: 'Bellandur Gate, Bengaluru', shortName: 'Bellandur Gate', lat: 12.9240, lon: 77.6700, landmark: 'Bellandur Gate' },
      { name: 'Sarjapur Road Junction, Bellandur', shortName: 'Sarjapur Rd Jn', lat: 12.9170, lon: 77.6830, landmark: 'Sarjapur Road Junction' },
      { name: 'Green Glen Layout, Bellandur', shortName: 'Green Glen', lat: 12.9290, lon: 77.6780, landmark: 'Green Glen Layout' },
    ],
  },
  {
    code: 'HSR',
    shortLabel: 'HSR Layout',
    name: 'HSR Layout, Bengaluru',
    address: '27th Main & Agara Flyover Corridor, Bengaluru (Trained Node: HSR)',
    lat: 12.9116,
    lon: 77.6389,
    freeFlowSpeed: 45,
    source: 'ST-GNN Trained Node',
    subLocations: [
      { name: '27th Main Road, HSR Layout', shortName: '27th Main Rd', lat: 12.9120, lon: 77.6350, landmark: '27th Main Road' },
      { name: 'Agara Lake, HSR Layout', shortName: 'Agara Lake', lat: 12.9170, lon: 77.6380, landmark: 'Agara Lake' },
      { name: 'Sector 2, HSR Layout', shortName: 'Sector 2', lat: 12.9100, lon: 77.6400, landmark: 'HSR Sector 2' },
      { name: 'BDA Complex, HSR Layout', shortName: 'BDA Complex', lat: 12.9080, lon: 77.6370, landmark: 'BDA Complex' },
      { name: 'Parangi Palya, HSR Layout', shortName: 'Parangi Palya', lat: 12.9070, lon: 77.6420, landmark: 'Parangi Palya' },
    ],
  },
  {
    code: 'JAY',
    shortLabel: 'Jayanagar',
    name: 'Jayanagar, Bengaluru',
    address: '4th Block & South End Circle Arterial, Bengaluru (Trained Node: JAY)',
    lat: 12.9308,
    lon: 77.5838,
    freeFlowSpeed: 42,
    source: 'ST-GNN Trained Node',
    subLocations: [
      { name: '4th Block, Jayanagar', shortName: '4th Block', lat: 12.9290, lon: 77.5820, landmark: 'Jayanagar 4th Block' },
      { name: 'South End Circle, Jayanagar', shortName: 'South End Cir', lat: 12.9340, lon: 77.5850, landmark: 'South End Circle' },
      { name: 'Jayanagar Shopping Complex', shortName: 'Shopping Complex', lat: 12.9280, lon: 77.5810, landmark: 'Jayanagar Shopping Complex' },
      { name: '11th Main Road, Jayanagar', shortName: '11th Main Rd', lat: 12.9310, lon: 77.5870, landmark: '11th Main Road' },
      { name: 'Cool Joint Circle, Jayanagar', shortName: 'Cool Joint Cir', lat: 12.9250, lon: 77.5790, landmark: 'Cool Joint Circle' },
    ],
  },
  {
    code: 'KRP',
    shortLabel: 'KR Puram',
    name: 'KR Puram, Bengaluru',
    address: 'Cable Bridge & Old Madras Rd Junction, Bengaluru (Trained Node: KRP)',
    lat: 13.0031,
    lon: 77.6950,
    freeFlowSpeed: 52,
    source: 'ST-GNN Trained Node',
    subLocations: [
      { name: 'Tin Factory, KR Puram', shortName: 'Tin Factory', lat: 12.9990, lon: 77.6880, landmark: 'Tin Factory' },
      { name: 'KR Puram Railway Station', shortName: 'Railway Station', lat: 13.0040, lon: 77.6960, landmark: 'KR Puram Railway Station' },
      { name: 'Old Madras Road, KR Puram', shortName: 'Old Madras Rd', lat: 13.0020, lon: 77.6920, landmark: 'Old Madras Road' },
      { name: 'Mahadevapura, KR Puram', shortName: 'Mahadevapura', lat: 12.9970, lon: 77.6830, landmark: 'Mahadevapura' },
      { name: 'Hoodi Circle, KR Puram', shortName: 'Hoodi Circle', lat: 12.9910, lon: 77.7130, landmark: 'Hoodi Circle' },
    ],
  },
];

/**
 * Flatten all locations (corridors + sub-locations) into a single array.
 * Sub-locations inherit parent corridor's code, source, and freeFlowSpeed.
 */
export function getAllLocations() {
  const all = [];
  for (const corridor of TRAINED_LOCATIONS) {
    all.push(corridor);
    if (corridor.subLocations) {
      for (const sub of corridor.subLocations) {
        all.push({
          ...sub,
          code: corridor.code,
          source: corridor.source,
          freeFlowSpeed: corridor.freeFlowSpeed,
          parentCorridor: corridor.shortLabel,
          address: `${sub.landmark}, ${corridor.shortLabel} corridor (${corridor.code})`,
          isSubLocation: true,
        });
      }
    }
  }
  return all;
}

/** Pre-computed flat list for perf */
export const ALL_LOCATIONS = getAllLocations();

/**
 * Filter trained locations and sub-locations by query string.
 * Returns grouped results: matching corridors first, then matching sub-locations.
 */
export function filterTrainedLocations(query = '') {
  const q = query.trim().toLowerCase();
  if (!q) return ALL_LOCATIONS;
  if ('bengaluru'.includes(q) || 'bangalore'.includes(q)) {
    return ALL_LOCATIONS;
  }
  return ALL_LOCATIONS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(q) ||
      loc.shortLabel?.toLowerCase().includes(q) ||
      loc.shortName?.toLowerCase().includes(q) ||
      loc.code.toLowerCase().includes(q) ||
      loc.address.toLowerCase().includes(q) ||
      loc.landmark?.toLowerCase().includes(q) ||
      loc.parentCorridor?.toLowerCase().includes(q)
  );
}

/**
 * Merge instant local trained-location/sub-location matches with remote geocoding results,
 * preserving local trained items first and deduplicating by normalized place name.
 */
export function mergeSearchResults(localMatches = [], remoteMatches = []) {
  const merged = [...localMatches];
  const seen = new Set(localMatches.map((m) => (m.name || '').trim().toLowerCase()));
  for (const item of remoteMatches || []) {
    const key = (item?.name || '').trim().toLowerCase();
    if (key && !seen.has(key)) {
      merged.push(item);
      seen.add(key);
    }
  }
  return merged;
}

/**
 * Get sub-locations for a given corridor code.
 */
export function getSubLocations(corridorCode) {
  const corridor = TRAINED_LOCATIONS.find((c) => c.code === corridorCode);
  if (!corridor?.subLocations) return [];
  return corridor.subLocations.map((sub) => ({
    ...sub,
    code: corridor.code,
    source: corridor.source,
    freeFlowSpeed: corridor.freeFlowSpeed,
    parentCorridor: corridor.shortLabel,
    address: `${sub.landmark}, ${corridor.shortLabel} corridor (${corridor.code})`,
    isSubLocation: true,
  }));
}
