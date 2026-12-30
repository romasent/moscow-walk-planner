import metroRaw from './generated/metro.json';
import mcdRaw from './generated/mcd.json';
import nightBusesRaw from './generated/night-buses.json';
import newYearRoutesRaw from './generated/new-year-routes.json';
import pedestrianRaw from './generated/pedestrian-streets.geojson?raw';

import type { McdLine, MetroLine, TransitRoute } from '../types/moscow';
import { NIGHT_BUS_META } from './nightBusMeta';

export const METRO_LINES: MetroLine[] = metroRaw as MetroLine[];
export const MCD_LINES: McdLine[] = mcdRaw as McdLine[];
export const NIGHT_BUS_ROUTES: TransitRoute[] = nightBusesRaw as TransitRoute[];
export const NEW_YEAR_ROUTES: TransitRoute[] = newYearRoutesRaw as TransitRoute[];
export const PEDESTRIAN_GEOJSON: GeoJSON.FeatureCollection = JSON.parse(pedestrianRaw);

export function buildMetroLinesGeoJSON(lines: MetroLine[], onlyMcc: boolean): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (const line of lines) {
    if (Boolean(line.isMcc) !== onlyMcc) continue;
    if (line.stations.length < 2) continue;
    const coords = line.stations.map((s) => [s.lng, s.lat]);
    if (line.isCircle && coords.length >= 3) {
      coords.push(coords[0]);
    }
    features.push({
      type: 'Feature',
      properties: {
        id: line.id,
        name: line.name,
        color: line.color,
        isMcc: Boolean(line.isMcc),
      },
      geometry: {
        type: 'LineString',
        coordinates: coords,
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

export function buildMetroStationsGeoJSON(lines: MetroLine[], onlyMcc: boolean): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (const line of lines) {
    if (Boolean(line.isMcc) !== onlyMcc) continue;
    for (const st of line.stations) {
      features.push({
        type: 'Feature',
        properties: {
          id: st.id,
          name: st.name,
          lineId: line.id,
          lineName: line.name,
          color: line.color,
          isMcc: Boolean(line.isMcc),
        },
        geometry: {
          type: 'Point',
          coordinates: [st.lng, st.lat],
        },
      });
    }
  }
  return { type: 'FeatureCollection', features };
}

export function buildMcdLinesGeoJSON(lines: McdLine[]): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (const line of lines) {
    if (!line.coordinates.length) continue;
    features.push({
      type: 'Feature',
      properties: {
        id: line.id,
        name: line.name,
        color: line.color,
      },
      geometry: {
        type: 'MultiLineString',
        coordinates: line.coordinates,
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

export function buildMcdStationsGeoJSON(lines: McdLine[]): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (const line of lines) {
    for (const st of line.stations) {
      features.push({
        type: 'Feature',
        properties: {
          id: st.id,
          name: st.name,
          lineId: line.id,
          lineName: line.name,
          color: line.color,
        },
        geometry: {
          type: 'Point',
          coordinates: [st.lng, st.lat],
        },
      });
    }
  }
  return { type: 'FeatureCollection', features };
}

export function buildBusRoutesGeoJSON(
  routes: TransitRoute[],
  isNewYear: boolean
): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (const route of routes) {
    if (!route.coordinates.length) continue;
    const normRef =
      route.ref === 'Бк' || route.ref === 'Бч' || route.ref.toLowerCase() === 'б'
        ? 'Б'
        : route.ref.toLowerCase();
    const meta = NIGHT_BUS_META[normRef];
    const color = isNewYear
      ? route.routeType === 'tram'
        ? '#f59e0b'
        : '#fb7185'
      : meta?.color || '#38bdf8';

    features.push({
      type: 'Feature',
      properties: {
        id: route.id,
        ref: normRef === 'Б' ? 'Б' : route.ref,
        refLower: normRef.toLowerCase(),
        name: meta?.title || route.name || `${route.from} — ${route.to}`,
        routeType: route.routeType,
        interval: meta?.interval || (isNewYear ? '10–20 мин (НГ 24/7)' : '30 мин'),
        hours: meta?.hours || (isNewYear ? 'Всю новогоднюю ночь 24/7' : '01:00–05:45'),
        color,
        isNewYear,
      },
      geometry: {
        type: 'MultiLineString',
        coordinates: route.coordinates,
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

export function buildSelectedBusStopsGeoJSON(
  routes: TransitRoute[],
  selectedRef: string | null
): GeoJSON.FeatureCollection {
  if (!selectedRef) return { type: 'FeatureCollection', features: [] };
  const target = selectedRef.toLowerCase();
  const features: GeoJSON.Feature[] = [];
  for (const r of routes) {
    const rRef =
      r.ref === 'Бк' || r.ref === 'Бч' || r.ref.toLowerCase() === 'б'
        ? 'б'
        : r.ref.toLowerCase();
    if (rRef !== target) continue;
    for (const stop of r.stops) {
      features.push({
        type: 'Feature',
        properties: {
          name: stop.name,
          ref: r.ref,
        },
        geometry: {
          type: 'Point',
          coordinates: [stop.lng, stop.lat],
        },
      });
    }
  }
  return { type: 'FeatureCollection', features };
}
