import type { ComputedRoute, RouteLeg, WalkPace, Waypoint } from '../types/moscow';
import { computeWalkSeconds, haversineMeters } from './geo';

const DIRECT_FOOT_ROUTERS = [
  'https://routing.openstreetmap.de/routed-foot/route/v1/foot',
  'https://router.project-osrm.org/route/v1/foot',
];

export async function calculateWalkingRoute(
  waypoints: Waypoint[],
  pace: WalkPace,
  signal?: AbortSignal
): Promise<ComputedRoute | null> {
  if (waypoints.length < 2) return null;

  const coordsStr = waypoints.map((w) => `${w.lng.toFixed(6)},${w.lat.toFixed(6)}`).join(';');

  const candidateUrls = [
    `/api/route?coords=${encodeURIComponent(coordsStr)}`,
    ...DIRECT_FOOT_ROUTERS.map(
      (base) => `${base}/${coordsStr}?overview=full&geometries=geojson&steps=false`
    ),
  ];

  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, { signal });
      if (!res.ok) continue;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) continue;
      const json = await res.json();
      const route = json?.routes?.[0];
      if (!route?.geometry?.coordinates?.length) continue;

      const legs: RouteLeg[] = (route.legs || []).map((leg: { distance: number }, idx: number) => {
        const dist = leg.distance || 0;
        return {
          fromName: waypoints[idx]?.name ?? `Точка ${idx + 1}`,
          toName: waypoints[idx + 1]?.name ?? `Точка ${idx + 2}`,
          distanceMeters: dist,
          durationSeconds: computeWalkSeconds(dist, pace),
        };
      });

      const totalDistance =
        route.distance || legs.reduce((acc, l) => acc + l.distanceMeters, 0);

      return {
        geometry: route.geometry as GeoJSON.LineString,
        distanceMeters: totalDistance,
        durationSeconds: computeWalkSeconds(totalDistance, pace),
        legs,
        source: 'osrm',
      };
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        throw err;
      }
      // Try next router
    }
  }

  // Fallback straight-line street-adjusted estimate when remote routers are unreachable
  const legs: RouteLeg[] = [];
  let totalDistance = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const dist = Math.round(haversineMeters(a.lat, a.lng, b.lat, b.lng) * 1.25);
    totalDistance += dist;
    legs.push({
      fromName: a.name,
      toName: b.name,
      distanceMeters: dist,
      durationSeconds: computeWalkSeconds(dist, pace),
    });
  }

  return {
    geometry: {
      type: 'LineString',
      coordinates: waypoints.map((w) => [w.lng, w.lat]),
    },
    distanceMeters: totalDistance,
    durationSeconds: computeWalkSeconds(totalDistance, pace),
    legs,
    source: 'fallback',
  };
}
