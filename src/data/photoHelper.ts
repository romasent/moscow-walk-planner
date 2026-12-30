import photosManifestRaw from './generated/photos.json';
import { matchDecoratedStreet } from './decoratedStreets';
import type { Landmark } from '../types/moscow';

const PHOTOS_MANIFEST = photosManifestRaw as Record<string, string[]>;

// Festive bonus images for signature decorated Moscow winter streets
const FESTIVE_EXTRA_PHOTOS: Record<string, string[]> = {
  'tverskaya-pushkin': ['./photos/festive-tverskoy-tunnel.jpg'],
  'street-tverskaya-festive': ['./photos/festive-tverskoy-tunnel.jpg'],
  'street-boulevard-ring': ['./photos/festive-tverskoy-tunnel.jpg'],
  'street-moscow-winter-generic': ['./photos/festive-tverskoy-tunnel.jpg'],
  nikolskaya: ['./photos/festive-nikolskaya.jpg'],
  'gum-rink': ['./photos/festive-nikolskaya.jpg'],
  'manege-square': ['./photos/festive-tverskoy-tunnel.jpg'],
  kamergersky: ['./photos/festive-nikolskaya.jpg'],
  stoleshnikov: ['./photos/festive-nikolskaya.jpg'],
  'old-arbat': ['./photos/festive-tverskoy-tunnel.jpg'],
};

let extraAvailable: Record<string, boolean> = {};

export function registerAvailableExtras(extras: Record<string, boolean>): void {
  extraAvailable = extras;
}

export function getLandmarkPhotos(landmark: Landmark): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (u?: string) => {
    if (!u || seen.has(u)) return;
    seen.add(u);
    out.push(u);
  };

  // Prioritize verified local photos from manifest
  const local = PHOTOS_MANIFEST[landmark.id] || [];
  for (const p of local) push(p);

  // Add festive illuminated winter photos for decorated streets & New Year locations
  const festive = FESTIVE_EXTRA_PHOTOS[landmark.id] || [];
  for (const f of festive) {
    if (extraAvailable[f] !== false) push(f);
  }

  // Fallback to curated photoUrl if local list was empty
  if (out.length === 0 && landmark.photoUrl) {
    push(landmark.photoUrl);
  }

  // Ultimate fallback: festive Moscow winter scene
  if (out.length === 0) {
    const generic = PHOTOS_MANIFEST['street-moscow-winter-generic'] || [];
    for (const g of generic) push(g);
    push('./photos/festive-tverskoy-tunnel.jpg');
  }

  return out.slice(0, 4);
}

export function getStreetCardData(streetName: string) {
  const base = matchDecoratedStreet(streetName, PHOTOS_MANIFEST);
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (u?: string) => {
    if (!u || seen.has(u)) return;
    seen.add(u);
    out.push(u);
  };

  if (/тверск|бульвар|манеж/i.test(streetName)) {
    push('./photos/festive-tverskoy-tunnel.jpg');
  }
  if (/никольск|камергер|столешников|ветошн|гум/i.test(streetName)) {
    if (extraAvailable['./photos/festive-nikolskaya.jpg'] !== false) {
      push('./photos/festive-nikolskaya.jpg');
    }
  }
  for (const p of base.photos) push(p);
  if (out.length === 0) {
    push('./photos/festive-tverskoy-tunnel.jpg');
  }

  return {
    ...base,
    photos: out.slice(0, 4),
  };
}

export function getGenericMoscowStreetPhotos(): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const keys = ['street-moscow-winter-generic', 'nikolskaya', 'red-square'];
  if (extraAvailable['./photos/festive-tverskoy-tunnel.jpg'] !== false) {
    seen.add('./photos/festive-tverskoy-tunnel.jpg');
    out.push('./photos/festive-tverskoy-tunnel.jpg');
  }
  for (const k of keys) {
    for (const p of PHOTOS_MANIFEST[k] || []) {
      if (!seen.has(p)) {
        seen.add(p);
        out.push(p);
      }
    }
  }
  return out.slice(0, 3);
}
