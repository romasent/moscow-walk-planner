export type MapStyleMode = 'hybrid' | 'satellite' | 'evening';

export type WalkPace = 'leisurely' | 'normal' | 'brisk';

export type LandmarkCategory =
  | 'newyear'
  | 'pedestrian'
  | 'embankments'
  | 'viewpoints'
  | 'parks'
  | 'architecture'
  | 'night';

export interface MetroStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  order?: number;
  lineId: string;
  lineName: string;
  lineColor: string;
}

export interface MetroLine {
  id: string;
  name: string;
  color: string;
  isMcc?: boolean;
  isCircle?: boolean;
  stations: MetroStation[];
}

export interface McdLine {
  id: string;
  name: string;
  color: string;
  coordinates: [number, number][][];
  stations: MetroStation[];
}

export interface TransitStop {
  name: string;
  lat: number;
  lng: number;
}

export interface TransitRoute {
  id: string;
  ref: string;
  name: string;
  routeType: string;
  from: string;
  to: string;
  interval: string;
  coordinates: [number, number][][];
  stops: TransitStop[];
}

export interface NightBusMeta {
  ref: string;
  title: string;
  from: string;
  to: string;
  interval: string;
  hours: string;
  color: string;
  hub: boolean;
  note: string;
}

export interface Landmark {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: LandmarkCategory;
  shortDesc: string;
  description: string;
  hours: string;
  nearestMetro: string;
  nightBus?: string;
  newYearHighlight?: string;
  tags: string[];
  accentColor: string;
  photoUrl?: string;
  photos?: string[];
}

export interface Waypoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  subtitle?: string;
  landmarkId?: string;
}

export interface RouteLeg {
  fromName: string;
  toName: string;
  distanceMeters: number;
  durationSeconds: number;
}

export interface ComputedRoute {
  geometry: GeoJSON.LineString;
  distanceMeters: number;
  durationSeconds: number;
  legs: RouteLeg[];
  source: 'osrm' | 'fallback';
}

export interface CuratedWalk {
  id: string;
  title: string;
  theme: 'day' | 'night' | 'newyear';
  durationLabel: string;
  distanceLabel: string;
  description: string;
  transitTip: string;
  waypoints: Array<{
    name: string;
    lat: number;
    lng: number;
    landmarkId?: string;
  }>;
}

export interface LayerVisibility {
  pedestrian: boolean;
  metro: boolean;
  mcc: boolean;
  mcd: boolean;
  nightBuses: boolean;
  newYearMode: boolean;
  landmarks: boolean;
  buildings3d: boolean;
}

export interface PanoramaTarget {
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  description?: string;
  decorationNote?: string;
  photos?: string[];
}

export interface SavedWalk {
  id: string;
  name: string;
  createdAt: string;
  waypoints: Waypoint[];
  newYearMode?: boolean;
}

export interface NearestTransitInfo {
  metro: Array<{
    station: MetroStation;
    distanceMeters: number;
    walkMinutes: number;
    isMcc: boolean;
  }>;
  mcd: Array<{
    station: MetroStation;
    distanceMeters: number;
    walkMinutes: number;
  }>;
  nightBuses: Array<{
    ref: string;
    stopName: string;
    routeName: string;
    distanceMeters: number;
    walkMinutes: number;
    isNewYearRoute?: boolean;
  }>;
}
