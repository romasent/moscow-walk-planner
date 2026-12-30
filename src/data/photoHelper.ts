import photosManifestRaw from './generated/photos.json';
import { matchDecoratedStreet } from './decoratedStreets';
import type { Landmark } from '../types/moscow';

const PHOTOS_MANIFEST = photosManifestRaw as Record<string, string[]>;

// Проверенные вечерние/праздничные фото украшенных пешеходных улиц 2026–2027 (идут ПЕРВЫМИ в карточке!)
const FESTIVE_LEAD_PHOTOS: Record<string, string[]> = {
  nikolskaya: ['./photos/festive-nikolskaya.jpg'],
  'tverskaya-pushkin': ['./photos/festive-tverskoy-tunnel.jpg'],
  'gogolevsky-blvd': ['./photos/festive-gogolevsky-2027.jpg'],
  'nikitsky-blvd': ['./photos/festive-gogolevsky-2027.jpg', './photos/festive-tverskoy-tunnel.jpg'],
  'manege-square': ['./photos/festive-manezhnaya-2027.jpg'],
  'revolution-square': ['./photos/festive-manezhnaya-2027.jpg'],
  'gum-rink': ['./photos/festive-manezhnaya-2027.jpg', './photos/festive-nikolskaya.jpg'],
  'kuznetsky-most': ['./photos/festive-kuznetsky-2027.jpg'],
  kamergersky: ['./photos/festive-kuznetsky-2027.jpg', './photos/festive-nikolskaya.jpg'],
  stoleshnikov: ['./photos/festive-kuznetsky-2027.jpg', './photos/festive-nikolskaya.jpg'],
  'tretyakovsky-proezd': ['./photos/festive-kuznetsky-2027.jpg'],
  'tverskaya-square': ['./photos/festive-manezhnaya-2027.jpg', './photos/festive-tverskoy-tunnel.jpg'],
  'lubyanka-square': ['./photos/festive-nikolskaya.jpg', './photos/festive-manezhnaya-2027.jpg'],
  'bolshoi-theatre': ['./photos/festive-manezhnaya-2027.jpg'],
  rozhdestvenka: ['./photos/festive-kuznetsky-2027.jpg'],
  'petrovka-st': ['./photos/festive-kuznetsky-2027.jpg'],
  'bolshaya-dmitrovka': ['./photos/festive-kuznetsky-2027.jpg'],
  'tsvetnoy-blvd': ['./photos/festive-gogolevsky-2027.jpg'],
  'triumfalnaya-sq': ['./photos/festive-tverskoy-tunnel.jpg'],
};

// Маппинг алиасов для переименованных и соседних уличных локаций
const MANIFEST_ALIASES: Record<string, string[]> = {
  lavrushinsky: ['street-lavrushinsky', 'tretyakov'],
  'tretyakovsky-proezd': ['tretyakovsky-proezd', 'street-tretyakovsky'],
  'khodynskoye-pole': ['khodynskoye-pole', 'street-khodynsky'],
  'andreevsky-bridge': ['neskuchny', 'gorky-park'],
  'zabelina-st': ['khitrovka', 'kitay-gorod-hub'],
};

export function getLandmarkPhotos(landmark: Landmark): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (u?: string) => {
    if (!u || seen.has(u)) return;
    seen.add(u);
    out.push(u);
  };

  // 1. Для украшенных пешеходных улиц и новогодних площадок 2027 — сначала показываем вечерние праздничные фото!
  const lead = FESTIVE_LEAD_PHOTOS[landmark.id] || [];
  for (const p of lead) push(p);

  // 2. Затем реальные локальные фото конкретной локации
  const keys = MANIFEST_ALIASES[landmark.id] || [landmark.id];
  for (const k of keys) {
    for (const p of PHOTOS_MANIFEST[k] || []) push(p);
  }

  // 3. Fallback на общие зимние фото Москвы
  if (out.length === 0) {
    for (const g of PHOTOS_MANIFEST['street-moscow-winter-generic'] || []) push(g);
    push('./photos/festive-tverskoy-tunnel.jpg');
    push('./photos/festive-nikolskaya.jpg');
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

  if (/никольск|ветошн|гум|ильинк/i.test(streetName)) {
    push('./photos/festive-nikolskaya.jpg');
  }
  if (/тверской бульвар|пушкинск|новопушкинск/i.test(streetName)) {
    push('./photos/festive-tverskoy-tunnel.jpg');
  }
  if (/гоголевск|никитск|цветной|бульвар/i.test(streetName)) {
    push('./photos/festive-gogolevsky-2027.jpg');
  }
  if (/кузнецк|камергер|столешников|третьяковск|рождественк|петровк|дмитровк/i.test(streetName)) {
    push('./photos/festive-kuznetsky-2027.jpg');
  }
  if (/манеж|революц|тверская пл|театральн|лубян/i.test(streetName)) {
    push('./photos/festive-manezhnaya-2027.jpg');
  }

  for (const p of base.photos) push(p);
  if (out.length === 0) {
    push('./photos/festive-kuznetsky-2027.jpg');
    push('./photos/festive-tverskoy-tunnel.jpg');
  }

  return {
    ...base,
    photos: out.slice(0, 4),
  };
}

export function getGenericMoscowStreetPhotos(): string[] {
  return [
    './photos/festive-nikolskaya.jpg',
    './photos/festive-tverskoy-tunnel.jpg',
    './photos/festive-kuznetsky-2027.jpg',
    './photos/festive-gogolevsky-2027.jpg',
  ];
}
