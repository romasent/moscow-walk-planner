import type { ComputedRoute, SavedWalk, Waypoint } from '../types/moscow';

const STORAGE_KEY = 'moscow_walk_planner_saved_v1';

export function loadSavedWalks(): SavedWalk[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedWalks(walks: SavedWalk[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(walks));
  } catch {
    // ignore quota errors
  }
}

export function encodeWalkToUrl(waypoints: Waypoint[], newYearMode: boolean): string {
  const payload = {
    ny: newYearMode ? 1 : 0,
    w: waypoints.map((wp) => [
      wp.name,
      Math.round(wp.lat * 100000) / 100000,
      Math.round(wp.lng * 100000) / 100000,
      wp.landmarkId || '',
    ]),
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  const b64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const url = new URL(window.location.href);
  url.hash = `walk=${b64}`;
  return url.toString();
}

export function decodeWalkFromUrl(): { waypoints: Waypoint[]; newYearMode?: boolean } | null {
  try {
    const hash = window.location.hash;
    if (!hash.startsWith('#walk=')) return null;
    const raw = hash.slice(6).replace(/-/g, '+').replace(/_/g, '/');
    const pad = raw.length % 4 === 0 ? '' : '='.repeat(4 - (raw.length % 4));
    const binary = atob(raw + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    if (!Array.isArray(payload?.w)) return null;
    const waypoints: Waypoint[] = payload.w
      .filter((item: unknown) => Array.isArray(item) && item.length >= 3)
      .map((item: [string, number, number, string?], idx: number) => ({
        id: `shared-${idx}-${Date.now()}`,
        name: String(item[0]),
        lat: Number(item[1]),
        lng: Number(item[2]),
        landmarkId: item[3] || undefined,
      }));
    if (waypoints.length === 0) return null;
    return {
      waypoints,
      newYearMode: Boolean(payload.ny),
    };
  } catch {
    return null;
  }
}

export function exportWalkToGpx(
  title: string,
  waypoints: Waypoint[],
  route: ComputedRoute | null
): void {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const wptXml = waypoints
    .map(
      (w) =>
        `  <wpt lat="${w.lat.toFixed(6)}" lon="${w.lng.toFixed(6)}"><name>${esc(w.name)}</name></wpt>`
    )
    .join('\n');
  const trackCoords = route?.geometry?.coordinates || waypoints.map((w) => [w.lng, w.lat]);
  const trkXml = trackCoords
    .map(([lng, lat]) => `      <trkpt lat="${lat.toFixed(6)}" lon="${lng.toFixed(6)}"/>`)
    .join('\n');

  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Moscow Walk Planner 2026" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${esc(title)}</name></metadata>
${wptXml}
  <trk>
    <name>${esc(title)}</name>
    <trkseg>
${trkXml}
    </trkseg>
  </trk>
</gpx>`;

  const blob = new Blob([gpx], { type: 'application/gpx+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `moscow-walk-${Date.now()}.gpx`;
  a.click();
  URL.revokeObjectURL(url);
}
