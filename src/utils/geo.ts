import type {
  McdLine,
  MetroLine,
  NearestTransitInfo,
  TransitRoute,
  WalkPace,
} from '../types/moscow';

export const PACE_META: Record<
  WalkPace,
  { label: string; speedKmh: number; subtitle: string }
> = {
  leisurely: { label: 'Прогулка', speedKmh: 4.0, subtitle: '4 км/ч с фото' },
  normal: { label: 'Обычный', speedKmh: 5.0, subtitle: '5 км/ч' },
  brisk: { label: 'Быстрый', speedKmh: 6.2, subtitle: '6,2 км/ч' },
};

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeWalkSeconds(distanceMeters: number, pace: WalkPace): number {
  const speedMps = (PACE_META[pace].speedKmh * 1000) / 3600;
  return Math.round(distanceMeters / speedMps);
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} м`;
  }
  return `${(meters / 1000).toFixed(1).replace('.', ',')} км`;
}

export function formatDuration(seconds: number): string {
  const totalMins = Math.max(1, Math.round(seconds / 60));
  if (totalMins < 60) {
    return `${totalMins} мин`;
  }
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m === 0 ? `${h} ч` : `${h} ч ${m} мин`;
}

export function findNearestTransit(
  lat: number,
  lng: number,
  metroLines: MetroLine[],
  mcdLines: McdLine[],
  nightBuses: TransitRoute[],
  newYearRoutes: TransitRoute[],
  newYearMode: boolean
): NearestTransitInfo {
  const metroCandidates: NearestTransitInfo['metro'] = [];
  const seenMetro = new Set<string>();

  for (const line of metroLines) {
    for (const st of line.stations) {
      const dist = haversineMeters(lat, lng, st.lat, st.lng);
      if (dist > 3500) continue;
      metroCandidates.push({
        station: st,
        distanceMeters: Math.round(dist * 1.22),
        walkMinutes: Math.max(1, Math.round((dist * 1.22) / 80)),
        isMcc: Boolean(line.isMcc),
      });
    }
  }
  metroCandidates.sort((a, b) => a.distanceMeters - b.distanceMeters);
  const metro: NearestTransitInfo['metro'] = [];
  for (const c of metroCandidates) {
    const key = `${c.station.name.toLowerCase()}-${c.station.lineId}`;
    if (seenMetro.has(key)) continue;
    seenMetro.add(key);
    metro.push(c);
    if (metro.length >= 3) break;
  }

  const mcdCandidates: NearestTransitInfo['mcd'] = [];
  for (const line of mcdLines) {
    for (const st of line.stations) {
      const dist = haversineMeters(lat, lng, st.lat, st.lng);
      if (dist > 4500) continue;
      mcdCandidates.push({
        station: st,
        distanceMeters: Math.round(dist * 1.22),
        walkMinutes: Math.max(1, Math.round((dist * 1.22) / 80)),
      });
    }
  }
  mcdCandidates.sort((a, b) => a.distanceMeters - b.distanceMeters);
  const mcd = mcdCandidates.slice(0, 2);

  const busMap = new Map<string, NearestTransitInfo['nightBuses'][number]>();
  const scanRoutes = (routes: TransitRoute[], isNewYearRoute: boolean) => {
    for (const route of routes) {
      let bestDist = Infinity;
      let bestStopName = route.from || 'Ближайшая остановка';

      if (route.stops.length > 0) {
        for (const stop of route.stops) {
          const d = haversineMeters(lat, lng, stop.lat, stop.lng);
          if (d < bestDist) {
            bestDist = d;
            bestStopName = stop.name;
          }
        }
      } else {
        for (const chain of route.coordinates) {
          for (const [cLng, cLat] of chain) {
            const d = haversineMeters(lat, lng, cLat, cLng);
            if (d < bestDist) {
              bestDist = d;
              bestStopName = 'На трассе маршрута';
            }
          }
        }
      }

      if (bestDist > 2200) continue;
      const walkDist = Math.round(bestDist * 1.22);
      const refKey = `${isNewYearRoute ? 'ny' : 'night'}-${route.ref.toLowerCase()}`;
      const existing = busMap.get(refKey);
      if (!existing || walkDist < existing.distanceMeters) {
        busMap.set(refKey, {
          ref: route.ref,
          stopName: bestStopName,
          routeName: route.name || `${route.from} — ${route.to}`,
          distanceMeters: walkDist,
          walkMinutes: Math.max(1, Math.round(walkDist / 80)),
          isNewYearRoute,
        });
      }
    }
  };

  scanRoutes(nightBuses, false);
  if (newYearMode) {
    scanRoutes(newYearRoutes, true);
  }

  const nightBusesNearest = [...busMap.values()]
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 6);

  return { metro, mcd, nightBuses: nightBusesNearest };
}
