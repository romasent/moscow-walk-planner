import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = path.resolve(import.meta.dirname, '..', 'src', 'data', 'generated');

const OVERPASS_ENDPOINTS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

function roundCoord(n) {
  return Math.round(n * 100000) / 100000;
}

function simplifyLine(coords, minDist = 0.00018) {
  if (!coords || coords.length <= 2) return coords || [];
  const res = [coords[0]];
  let last = coords[0];
  for (let i = 1; i < coords.length - 1; i++) {
    const dx = coords[i][0] - last[0];
    const dy = coords[i][1] - last[1];
    if (dx * dx + dy * dy >= minDist * minDist) {
      res.push(coords[i]);
      last = coords[i];
    }
  }
  res.push(coords[coords.length - 1]);
  return res;
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'User-Agent': 'MoscowWalkPlanner/1.0 (local dev data builder)',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function queryOverpass(query, label) {
  let lastErr;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      console.log(`[Overpass] ${label} via ${endpoint}...`);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 55000);
      const res = await fetch(endpoint, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': 'MoscowWalkPlanner/1.0',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      console.log(`[Overpass] ${label} -> ${json.elements?.length ?? 0} elements`);
      return json;
    } catch (err) {
      console.warn(`[Overpass] Failed ${endpoint} for ${label}: ${err.message}`);
      lastErr = err;
    }
  }
  throw lastErr;
}

function stitchWaySegments(ways) {
  // Each way is an array of [lng, lat]
  const segments = ways
    .map((w) => w.map((pt) => [roundCoord(pt.lon), roundCoord(pt.lat)]))
    .filter((s) => s.length >= 2);
  if (segments.length === 0) return [];

  const used = new Array(segments.length).fill(false);
  const chains = [];
  const samePt = (a, b) =>
    Math.abs(a[0] - b[0]) < 0.00012 && Math.abs(a[1] - b[1]) < 0.00012;

  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    let chain = [...segments[i]];
    let extended = true;
    while (extended) {
      extended = false;
      for (let j = 0; j < segments.length; j++) {
        if (used[j]) continue;
        const seg = segments[j];
        const cStart = chain[0];
        const cEnd = chain[chain.length - 1];
        const sStart = seg[0];
        const sEnd = seg[seg.length - 1];

        if (samePt(cEnd, sStart)) {
          chain.push(...seg.slice(1));
          used[j] = true;
          extended = true;
        } else if (samePt(cEnd, sEnd)) {
          chain.push(...[...seg].reverse().slice(1));
          used[j] = true;
          extended = true;
        } else if (samePt(cStart, sEnd)) {
          chain = [...seg.slice(0, -1), ...chain];
          used[j] = true;
          extended = true;
        } else if (samePt(cStart, sStart)) {
          chain = [...[...seg].reverse().slice(0, -1), ...chain];
          used[j] = true;
          extended = true;
        }
      }
    }
    chains.push(simplifyLine(chain, 0.0002));
  }
  return chains;
}

async function fetchMetroFromHH() {
  console.log('[Metro] Fetching Moscow metro from api.hh.ru/metro/1...');
  const data = await fetchJson('https://api.hh.ru/metro/1');
  const lines = data.lines.map((line) => {
    const stations = [...line.stations]
      .sort((a, b) => a.order - b.order)
      .map((st) => ({
        id: st.id,
        name: st.name,
        lat: roundCoord(st.lat),
        lng: roundCoord(st.lng),
        order: st.order,
        lineId: line.id,
        lineName: line.name,
        lineColor: line.hex_color.startsWith('#') ? line.hex_color : `#${line.hex_color}`,
      }));

    return {
      id: line.id,
      name: line.name,
      color: line.hex_color.startsWith('#') ? line.hex_color : `#${line.hex_color}`,
      isMcc: /МЦК|Московское центральное кольцо/i.test(line.name),
      stations,
    };
  });
  return lines;
}

async function fetchMcdFromOverpass() {
  // Fetch MCD D1, D2, D3, D4 route relations inside Moscow region
  const query = `
[out:json][timeout:45];
(
  relation["type"="route"]["route"="train"]["ref"~"^(D1|D2|D3|D4|МЦД-1|МЦД-2|МЦД-3|МЦД-4|Д1|Д2|Д3|Д4)$"](55.45,37.15,56.05,37.98);
  relation["type"="route"]["route"="light_rail"]["ref"~"^(D1|D2|D3|D4|МЦД-1|МЦД-2|МЦД-3|МЦД-4|Д1|Д2|Д3|Д4)$"](55.45,37.15,56.05,37.98);
);
out geom;
`;
  const data = await queryOverpass(query, 'MCD D1-D4');
  const mcdColors = {
    D1: '#F6A600',
    D2: '#E74280',
    D3: '#E95B0C',
    D4: '#40B298',
  };
  const mcdTitles = {
    D1: 'МЦД-1 Белорусско-Савёловский',
    D2: 'МЦД-2 Курско-Рижский',
    D3: 'МЦД-3 Ленинградско-Казанский',
    D4: 'МЦД-4 Калужско-Нижегородский',
  };

  const grouped = {};
  for (const el of data.elements || []) {
    if (el.type !== 'relation') continue;
    const rawRef = (el.tags?.ref || '').toUpperCase();
    let code = null;
    if (/1/.test(rawRef)) code = 'D1';
    else if (/2/.test(rawRef)) code = 'D2';
    else if (/3/.test(rawRef)) code = 'D3';
    else if (/4/.test(rawRef)) code = 'D4';
    if (!code) continue;

    // Pick longest relation per diameter (one direction is enough for crisp map geometry)
    const wayMembers = (el.members || []).filter(
      (m) => m.type === 'way' && Array.isArray(m.geometry) && m.geometry.length >= 2
    );
    const stopMembers = (el.members || []).filter(
      (m) =>
        m.type === 'node' &&
        typeof m.lat === 'number' &&
        typeof m.lon === 'number' &&
        (m.role === 'stop' || m.role === 'stop_exit_only' || m.role === 'stop_entry_only' || m.role === 'platform')
    );

    if (!grouped[code] || wayMembers.length > grouped[code].wayMembers.length) {
      grouped[code] = { el, wayMembers, stopMembers };
    }
  }

  // Also fetch MCD station names by querying stations/halts near/in those relations
  const stationNodeIds = new Set();
  for (const code of Object.keys(grouped)) {
    for (const st of grouped[code].stopMembers) {
      stationNodeIds.add(st.ref);
    }
  }

  let nodeNames = {};
  if (stationNodeIds.size > 0) {
    const idList = [...stationNodeIds].slice(0, 600).join(',');
    try {
      const nodesJson = await queryOverpass(
        `[out:json][timeout:30];node(id:${idList});out tags;`,
        'MCD station names'
      );
      for (const n of nodesJson.elements || []) {
        if (n.tags?.name) nodeNames[n.id] = n.tags.name;
      }
    } catch (e) {
      console.warn('Could not fetch MCD node names:', e.message);
    }
  }

  const lines = [];
  for (const code of ['D1', 'D2', 'D3', 'D4']) {
    const entry = grouped[code];
    if (!entry) continue;
    const chains = stitchWaySegments(entry.wayMembers.map((m) => m.geometry));
    const seen = new Set();
    const stations = [];
    for (const st of entry.stopMembers) {
      const name = nodeNames[st.ref] || '';
      if (!name) continue;
      // Only include stations roughly within Moscow / near Moscow
      if (st.lat < 55.43 || st.lat > 56.08 || st.lon < 37.10 || st.lon > 38.05) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      stations.push({
        id: `${code}-${st.ref}`,
        name,
        lat: roundCoord(st.lat),
        lng: roundCoord(st.lon),
        lineId: code,
        lineName: mcdTitles[code],
        lineColor: mcdColors[code],
      });
    }
    lines.push({
      id: code,
      name: mcdTitles[code],
      color: mcdColors[code],
      coordinates: chains,
      stations,
    });
  }
  return lines;
}

async function fetchBusRoutesFromOverpass(refsRegex, label) {
  const query = `
[out:json][timeout:50];
relation["type"="route"]["route"~"^(bus|trolleybus|tram)$"]["ref"~"${refsRegex}"](55.45,37.15,56.05,37.98);
out geom;
`;
  const data = await queryOverpass(query, label);

  // Deduplicate by ref: for 'Б' keep both directions if distinct, for others keep the longest geometry
  const byKey = new Map();
  const stopNodeIds = new Set();

  for (const el of data.elements || []) {
    if (el.type !== 'relation') continue;
    const ref = (el.tags?.ref || '').trim();
    if (!ref) continue;
    const name = el.tags?.name || '';
    const routeType = el.tags?.route || 'bus';

    const wayMembers = (el.members || []).filter(
      (m) => m.type === 'way' && Array.isArray(m.geometry) && m.geometry.length >= 2
    );
    if (wayMembers.length === 0) continue;

    const stopMembers = (el.members || []).filter(
      (m) =>
        m.type === 'node' &&
        typeof m.lat === 'number' &&
        typeof m.lon === 'number' &&
        (m.role === 'platform' || m.role === 'stop' || m.role === 'platform_entry_only' || m.role === 'platform_exit_only')
    );

    let key = `${routeType}:${ref.toLowerCase()}`;
    if (ref === 'Б' || ref === 'Бк' || ref === 'Бч') {
      const isInner = /внутр|чёрн|черн|Бч/i.test(name + ' ' + ref);
      key = isInner ? 'bus:б-внутр' : 'bus:б-внеш';
    }

    const existing = byKey.get(key);
    if (!existing || wayMembers.length > existing.wayMembers.length) {
      byKey.set(key, {
        key,
        ref,
        name,
        routeType,
        from: el.tags?.from || '',
        to: el.tags?.to || '',
        interval: el.tags?.interval || '',
        wayMembers,
        stopMembers,
      });
    }
  }

  for (const item of byKey.values()) {
    for (const s of item.stopMembers) stopNodeIds.add(s.ref);
  }

  let stopNames = {};
  const allIds = [...stopNodeIds];
  for (let i = 0; i < allIds.length; i += 400) {
    const chunk = allIds.slice(i, i + 400).join(',');
    try {
      const nodesJson = await queryOverpass(
        `[out:json][timeout:30];node(id:${chunk});out tags;`,
        `${label} stop names (${i})`
      );
      for (const n of nodesJson.elements || []) {
        if (n.tags?.name) stopNames[n.id] = n.tags.name;
      }
    } catch (e) {
      console.warn('Stop names chunk failed:', e.message);
    }
  }

  const routes = [];
  for (const item of byKey.values()) {
    const chains = stitchWaySegments(item.wayMembers.map((m) => m.geometry));
    const seenStop = new Set();
    const stops = [];
    for (const s of item.stopMembers) {
      const sName = stopNames[s.ref];
      if (!sName) continue;
      const sk = `${sName.toLowerCase()}-${Math.round(s.lat * 200)}-${Math.round(s.lon * 200)}`;
      if (seenStop.has(sk)) continue;
      seenStop.add(sk);
      stops.push({
        name: sName,
        lat: roundCoord(s.lat),
        lng: roundCoord(s.lon),
      });
    }
    routes.push({
      id: item.key,
      ref: item.ref,
      name: item.name,
      routeType: item.routeType,
      from: item.from,
      to: item.to,
      interval: item.interval,
      coordinates: chains,
      stops,
    });
  }
  return routes;
}

async function fetchPedestrianStreets() {
  // Fetch all pedestrian streets and notable named footways in central & iconic Moscow areas
  const query = `
[out:json][timeout:45];
(
  way["highway"="pedestrian"](55.705,37.520,55.840,37.700);
  way["highway"="footway"]["name"](55.720,37.550,55.785,37.675);
);
out geom;
`;
  const data = await queryOverpass(query, 'Pedestrian streets');
  const features = [];
  for (const el of data.elements || []) {
    if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) continue;
    // Skip closed areas (plazas/polygons) unless named street, or keep as line
    const coords = simplifyLine(
      el.geometry.map((pt) => [roundCoord(pt.lon), roundCoord(pt.lat)]),
      0.00008
    );
    if (coords.length < 2) continue;
    const isClosed =
      coords.length >= 4 &&
      coords[0][0] === coords[coords.length - 1][0] &&
      coords[0][1] === coords[coords.length - 1][1];
    if (isClosed && el.tags?.area === 'yes') continue;

    features.push({
      type: 'Feature',
      properties: {
        id: el.id,
        name: el.tags?.name || 'Пешеходная зона',
        highway: el.tags?.highway || 'pedestrian',
        named: Boolean(el.tags?.name),
      },
      geometry: {
        type: 'LineString',
        coordinates: coords,
      },
    });
  }
  return {
    type: 'FeatureCollection',
    features,
  };
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  // 1. Metro from hh.ru
  try {
    const metro = await fetchMetroFromHH();
    await fs.writeFile(
      path.join(OUT_DIR, 'metro.json'),
      JSON.stringify(metro),
      'utf8'
    );
    const totalStations = metro.reduce((s, l) => s + l.stations.length, 0);
    console.log(`Saved metro.json: ${metro.length} lines, ${totalStations} stations`);
  } catch (err) {
    console.error('Metro fetch failed:', err);
  }

  // 2. MCD D1-D4
  try {
    const mcd = await fetchMcdFromOverpass();
    await fs.writeFile(
      path.join(OUT_DIR, 'mcd.json'),
      JSON.stringify(mcd),
      'utf8'
    );
    console.log(`Saved mcd.json: ${mcd.length} diameters`);
  } catch (err) {
    console.error('MCD fetch failed:', err);
  }

  // 3. All 18 Moscow Night Buses (н1-н16, Б)
  try {
    const nightBuses = await fetchBusRoutesFromOverpass(
      '^([нН]([1-9]|1[0-6])|Б|Бк|Бч)$',
      'Night buses н1-н16 & Б'
    );
    await fs.writeFile(
      path.join(OUT_DIR, 'night-buses.json'),
      JSON.stringify(nightBuses),
      'utf8'
    );
    console.log(
      `Saved night-buses.json: ${nightBuses.length} routes (${nightBuses
        .map((r) => r.ref)
        .join(', ')})`
    );
  } catch (err) {
    console.error('Night buses fetch failed:', err);
  }

  // 4. Key New Year 2026/2027 overnight central magistral routes & central trams
  try {
    const nyRoutes = await fetchBusRoutesFromOverpass(
      '^(м1|м2|м3|м6|м7|м9|м16|м40|м90|е10|е30|А|3|39)$',
      'New Year 2026 overnight magistral routes'
    );
    await fs.writeFile(
      path.join(OUT_DIR, 'new-year-routes.json'),
      JSON.stringify(nyRoutes),
      'utf8'
    );
    console.log(
      `Saved new-year-routes.json: ${nyRoutes.length} routes (${nyRoutes
        .map((r) => `${r.routeType}:${r.ref}`)
        .join(', ')})`
    );
  } catch (err) {
    console.error('New Year routes fetch failed:', err);
  }

  // 5. Pedestrian streets in central Moscow
  try {
    const pedestrian = await fetchPedestrianStreets();
    await fs.writeFile(
      path.join(OUT_DIR, 'pedestrian-streets.geojson'),
      JSON.stringify(pedestrian),
      'utf8'
    );
    console.log(`Saved pedestrian-streets.geojson: ${pedestrian.features.length} segments`);
  } catch (err) {
    console.error('Pedestrian streets fetch failed:', err);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
