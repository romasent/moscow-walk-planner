import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

import type {
  ComputedRoute,
  Landmark,
  LayerVisibility,
  MapStyleMode,
  McdLine,
  MetroLine,
  PanoramaTarget,
  TransitRoute,
  Waypoint,
} from '../types/moscow';
import { CATEGORY_META, LANDMARKS } from '../data/landmarks';
import { getStreetCardData } from '../data/photoHelper';
import {
  buildBusRoutesGeoJSON,
  buildMcdLinesGeoJSON,
  buildMcdStationsGeoJSON,
  buildMetroLinesGeoJSON,
  buildMetroStationsGeoJSON,
  buildSelectedBusStopsGeoJSON,
  PEDESTRIAN_GEOJSON,
} from '../data/transitData';

export interface MoscowMapHandle {
  flyTo: (lat: number, lng: number, zoom?: number) => void;
  fitCoordinates: (coords: [number, number][]) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetBearing: () => void;
  setPitch3D: (enable3D: boolean) => void;
}

interface MoscowMapProps {
  styleMode: MapStyleMode;
  layers: LayerVisibility;
  metroLines: MetroLine[];
  mcdLines: McdLine[];
  nightBuses: TransitRoute[];
  newYearRoutes: TransitRoute[];
  waypoints: Waypoint[];
  computedRoute: ComputedRoute | null;
  userLocation: { lat: number; lng: number; accuracy: number } | null;
  selectedBusRef: string | null;
  addByClickMode: boolean;
  onSelectLandmark: (landmark: Landmark) => void;
  onInspectStreetPoint: (target: PanoramaTarget) => void;
  onAddWaypointFromMap: (wp: { name: string; lat: number; lng: number }) => void;
  onSelectBusRef: (ref: string | null, isNewYear?: boolean) => void;
}

function buildLandmarksGeoJSON(landmarks: Landmark[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: landmarks.map((lm) => ({
      type: 'Feature',
      properties: {
        id: lm.id,
        name: lm.name,
        category: lm.category,
        color: CATEGORY_META[lm.category].color,
        isNewYear: lm.category === 'newyear' || Boolean(lm.newYearHighlight),
      },
      geometry: {
        type: 'Point',
        coordinates: [lm.lng, lm.lat],
      },
    })),
  };
}

function buildAccuracyCircle(lat: number, lng: number, radiusMeters: number): GeoJSON.FeatureCollection {
  const points = 48;
  const coords: [number, number][] = [];
  const rad = Math.min(Math.max(radiusMeters, 25), 800);
  const dLat = rad / 111320;
  const dLng = rad / (111320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= points; i++) {
    const theta = (i / points) * Math.PI * 2;
    coords.push([lng + dLng * Math.cos(theta), lat + dLat * Math.sin(theta)]);
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [coords] },
      },
    ],
  };
}

export const MoscowMap = forwardRef<MoscowMapHandle, MoscowMapProps>(
  (
    {
      styleMode,
      layers,
      metroLines,
      mcdLines,
      nightBuses,
      newYearRoutes,
      waypoints,
      computedRoute,
      userLocation,
      selectedBusRef,
      addByClickMode,
      onSelectLandmark,
      onInspectStreetPoint,
      onAddWaypointFromMap,
      onSelectBusRef,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const loadedRef = useRef(false);
    const popupRef = useRef<maplibregl.Popup | null>(null);
    const wpMarkersRef = useRef<maplibregl.Marker[]>([]);
    const geoMarkerRef = useRef<maplibregl.Marker | null>(null);

    const latestPropsRef = useRef({
      addByClickMode,
      layers,
      onSelectLandmark,
      onInspectStreetPoint,
      onAddWaypointFromMap,
      onSelectBusRef,
    });
    latestPropsRef.current = {
      addByClickMode,
      layers,
      onSelectLandmark,
      onInspectStreetPoint,
      onAddWaypointFromMap,
      onSelectBusRef,
    };

    const staticGeo = useMemo(
      () => ({
        metroLinesGeo: buildMetroLinesGeoJSON(metroLines, false),
        metroStationsGeo: buildMetroStationsGeoJSON(metroLines, false),
        mccLinesGeo: buildMetroLinesGeoJSON(metroLines, true),
        mccStationsGeo: buildMetroStationsGeoJSON(metroLines, true),
        mcdLinesGeo: buildMcdLinesGeoJSON(mcdLines),
        mcdStationsGeo: buildMcdStationsGeoJSON(mcdLines),
        nightBusesGeo: buildBusRoutesGeoJSON(nightBuses, false),
        newYearRoutesGeo: buildBusRoutesGeoJSON(newYearRoutes, true),
        landmarksGeo: buildLandmarksGeoJSON(LANDMARKS),
        hubGeo: {
          type: 'FeatureCollection' as const,
          features: [
            {
              type: 'Feature' as const,
              properties: { name: 'Хаб ночных автобусов «Китай-город» (н1–н16)' },
              geometry: { type: 'Point' as const, coordinates: [37.63355, 55.75365] },
            },
          ],
        },
      }),
      [metroLines, mcdLines, nightBuses, newYearRoutes]
    );

    useImperativeHandle(ref, () => ({
      flyTo(lat: number, lng: number, zoom = 15.2) {
        mapRef.current?.flyTo({
          center: [lng, lat],
          zoom,
          duration: 900,
          essential: true,
        });
      },
      fitCoordinates(coords: [number, number][]) {
        const map = mapRef.current;
        if (!map || coords.length === 0) return;
        if (coords.length === 1) {
          map.flyTo({ center: coords[0], zoom: 15.5, duration: 850 });
          return;
        }
        const bounds = new maplibregl.LngLatBounds(coords[0], coords[0]);
        for (const c of coords) bounds.extend(c);
        map.fitBounds(bounds, {
          padding: { top: 95, bottom: 80, left: 440, right: 80 },
          maxZoom: 16,
          duration: 950,
        });
      },
      zoomIn() {
        mapRef.current?.zoomIn({ duration: 280 });
      },
      zoomOut() {
        mapRef.current?.zoomOut({ duration: 280 });
      },
      resetBearing() {
        mapRef.current?.easeTo({ bearing: 0, duration: 420 });
      },
      setPitch3D(enable3D: boolean) {
        mapRef.current?.easeTo({
          pitch: enable3D ? 54 : 0,
          bearing: enable3D ? -16 : 0,
          duration: 650,
        });
      },
    }));

    // Initialize MapLibre once
    useEffect(() => {
      if (!containerRef.current || mapRef.current) return;

      const style: maplibregl.StyleSpecification = {
        version: 8,
        glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
        sources: {
          'esri-satellite': {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            maxzoom: 19,
            attribution: '© Esri, Maxar, Earthstar Geographics',
          },
          openfreemap: {
            type: 'vector',
            url: 'https://tiles.openfreemap.org/planet',
          },
        },
        layers: [
          {
            id: 'background',
            type: 'background',
            paint: { 'background-color': '#070d1d' },
          },
          {
            id: 'esri-satellite-layer',
            type: 'raster',
            source: 'esri-satellite',
            paint: {
              'raster-brightness-max': 0.92,
              'raster-contrast': 0.08,
              'raster-saturation': 0.06,
            },
          },
          // Pure vector nocturnal basemap layers for 'evening' mode (zero API keys)
          {
            id: 'evening-landuse',
            type: 'fill',
            source: 'openfreemap',
            'source-layer': 'landuse',
            layout: { visibility: 'none' },
            paint: {
              'fill-color': '#0c152b',
              'fill-opacity': 0.8,
            },
          },
          {
            id: 'evening-parks',
            type: 'fill',
            source: 'openfreemap',
            'source-layer': 'park',
            layout: { visibility: 'none' },
            paint: {
              'fill-color': '#0b2226',
              'fill-opacity': 0.9,
            },
          },
          {
            id: 'evening-landcover',
            type: 'fill',
            source: 'openfreemap',
            'source-layer': 'landcover',
            filter: ['in', 'class', 'wood', 'grass', 'wetland'],
            layout: { visibility: 'none' },
            paint: {
              'fill-color': '#0c2329',
              'fill-opacity': 0.72,
            },
          },
          {
            id: 'evening-water',
            type: 'fill',
            source: 'openfreemap',
            'source-layer': 'water',
            layout: { visibility: 'none' },
            paint: {
              'fill-color': '#0a1c3a',
            },
          },
          {
            id: 'evening-waterway',
            type: 'line',
            source: 'openfreemap',
            'source-layer': 'waterway',
            layout: { visibility: 'none' },
            paint: {
              'line-color': '#0e2850',
              'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 15, 3],
            },
          },
          {
            id: 'evening-roads-major',
            type: 'line',
            source: 'openfreemap',
            'source-layer': 'transportation',
            filter: ['in', 'class', 'motorway', 'trunk', 'primary', 'secondary'],
            layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': '#263c6b',
              'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.2, 14, 3.8, 17, 7],
            },
          },
          {
            id: 'evening-roads-minor',
            type: 'line',
            source: 'openfreemap',
            'source-layer': 'transportation',
            minzoom: 12,
            filter: ['in', 'class', 'tertiary', 'minor', 'service'],
            layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': '#182849',
              'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.7, 16, 2.6],
            },
          },
          // Subtle vector roads in hybrid & evening modes
          {
            id: 'hybrid-roads-line',
            type: 'line',
            source: 'openfreemap',
            'source-layer': 'transportation',
            minzoom: 11,
            filter: ['in', 'class', 'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'],
            paint: {
              'line-color': 'rgba(180, 212, 255, 0.24)',
              'line-width': [
                'interpolate',
                ['linear'],
                ['zoom'],
                11,
                0.5,
                15,
                1.6,
                18,
                3.5,
              ],
            },
          },
          // 3D Extruded Buildings over Moscow Satellite
          {
            id: 'buildings-3d',
            type: 'fill-extrusion',
            source: 'openfreemap',
            'source-layer': 'building',
            minzoom: 13.5,
            paint: {
              'fill-extrusion-color': [
                'interpolate',
                ['linear'],
                ['coalesce', ['get', 'render_height'], 12],
                0,
                '#172442',
                25,
                '#253966',
                70,
                '#3b528c',
                160,
                '#607bb8',
              ],
              'fill-extrusion-height': [
                'interpolate',
                ['linear'],
                ['zoom'],
                13.5,
                0,
                14.2,
                ['coalesce', ['get', 'render_height'], 10],
              ],
              'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
              'fill-extrusion-opacity': 0.56,
            },
          },
        ],
      };

      const map = new maplibregl.Map({
        container: containerRef.current,
        style,
        center: [37.6184, 55.7548],
        zoom: 13.4,
        pitch: 46,
        bearing: -14,
        maxPitch: 70,
        attributionControl: { compact: true },
      });

      mapRef.current = map;

      map.on('load', () => {
        loadedRef.current = true;

        // Add all custom Moscow GeoJSON sources
        map.addSource('pedestrian', { type: 'geojson', data: PEDESTRIAN_GEOJSON });
        map.addSource('mcd-lines', { type: 'geojson', data: staticGeo.mcdLinesGeo });
        map.addSource('mcd-stations', { type: 'geojson', data: staticGeo.mcdStationsGeo });
        map.addSource('metro-lines', { type: 'geojson', data: staticGeo.metroLinesGeo });
        map.addSource('metro-stations', { type: 'geojson', data: staticGeo.metroStationsGeo });
        map.addSource('mcc-lines', { type: 'geojson', data: staticGeo.mccLinesGeo });
        map.addSource('mcc-stations', { type: 'geojson', data: staticGeo.mccStationsGeo });
        map.addSource('night-buses', { type: 'geojson', data: staticGeo.nightBusesGeo });
        map.addSource('newyear-routes', { type: 'geojson', data: staticGeo.newYearRoutesGeo });
        map.addSource('selected-bus-stops', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addSource('kitay-gorod-hub', { type: 'geojson', data: staticGeo.hubGeo });
        map.addSource('walking-route', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addSource('user-accuracy', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
        map.addSource('landmarks', { type: 'geojson', data: staticGeo.landmarksGeo });

        // 1. Pedestrian streets (luminous warm amber/gold highlight)
        map.addLayer({
          id: 'pedestrian-glow',
          type: 'line',
          source: 'pedestrian',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#fbbf24',
            'line-width': ['interpolate', ['linear'], ['zoom'], 11, 5, 15, 11, 18, 16],
            'line-opacity': 0.28,
            'line-blur': 4,
          },
        });
        map.addLayer({
          id: 'pedestrian-core',
          type: 'line',
          source: 'pedestrian',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#fde047',
            'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2, 15, 4.2, 18, 6],
            'line-opacity': 0.92,
          },
        });
        map.addLayer({
          id: 'pedestrian-labels',
          type: 'symbol',
          source: 'pedestrian',
          minzoom: 14,
          filter: ['==', ['get', 'named'], true],
          layout: {
            'symbol-placement': 'line',
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 11,
            'text-max-angle': 30,
          },
          paint: {
            'text-color': '#fef08a',
            'text-halo-color': 'rgba(8, 12, 24, 0.92)',
            'text-halo-width': 1.8,
          },
        });

        // 2. MCD D1-D4 lines
        map.addLayer({
          id: 'mcd-lines-casing',
          type: 'line',
          source: 'mcd-lines',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#060b16',
            'line-width': ['interpolate', ['linear'], ['zoom'], 9, 4, 14, 7],
            'line-opacity': 0.75,
          },
        });
        map.addLayer({
          id: 'mcd-lines-core',
          type: 'line',
          source: 'mcd-lines',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 9, 2.2, 14, 4],
            'line-dasharray': [3, 1.5],
            'line-opacity': 0.92,
          },
        });

        // 3. Metro & MCC lines
        map.addLayer({
          id: 'metro-lines-casing',
          type: 'line',
          source: 'metro-lines',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': 'rgba(4, 9, 22, 0.82)',
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 4.5, 14, 7.5],
          },
        });
        map.addLayer({
          id: 'metro-lines-core',
          type: 'line',
          source: 'metro-lines',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.6, 14, 4.6],
            'line-opacity': 0.94,
          },
        });
        map.addLayer({
          id: 'mcc-lines-casing',
          type: 'line',
          source: 'mcc-lines',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#ffffff',
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 4.5, 14, 7],
            'line-opacity': 0.75,
          },
        });
        map.addLayer({
          id: 'mcc-lines-core',
          type: 'line',
          source: 'mcc-lines',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#f43f5e',
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.4, 14, 4.2],
            'line-dasharray': [2.2, 1.4],
          },
        });

        // 4. Night Buses (н1-н16 & Б)
        map.addLayer({
          id: 'night-buses-glow',
          type: 'line',
          source: 'night-buses',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 5, 14, 9],
            'line-opacity': 0.22,
            'line-blur': 3,
          },
        });
        map.addLayer({
          id: 'night-buses-core',
          type: 'line',
          source: 'night-buses',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.9, 14, 3.6],
            'line-opacity': 0.85,
          },
        });
        map.addLayer({
          id: 'night-buses-labels',
          type: 'symbol',
          source: 'night-buses',
          minzoom: 12,
          layout: {
            'symbol-placement': 'line',
            'symbol-spacing': 260,
            'text-field': ['get', 'ref'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 11,
          },
          paint: {
            'text-color': '#e0f2fe',
            'text-halo-color': 'rgba(6, 12, 26, 0.96)',
            'text-halo-width': 2.2,
          },
        });

        // 5. New Year 2026 overnight magistral routes
        map.addLayer({
          id: 'newyear-routes-glow',
          type: 'line',
          source: 'newyear-routes',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 6, 14, 10],
            'line-opacity': 0.24,
            'line-blur': 4,
          },
        });
        map.addLayer({
          id: 'newyear-routes-core',
          type: 'line',
          source: 'newyear-routes',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'color'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.2, 14, 3.8],
            'line-dasharray': [2.5, 1.2],
            'line-opacity': 0.92,
          },
        });
        map.addLayer({
          id: 'newyear-routes-labels',
          type: 'symbol',
          source: 'newyear-routes',
          minzoom: 12.2,
          layout: {
            'symbol-placement': 'line',
            'symbol-spacing': 250,
            'text-field': ['concat', 'НГ ', ['get', 'ref']],
            'text-font': ['Noto Sans Bold'],
            'text-size': 11,
          },
          paint: {
            'text-color': '#ffe4e6',
            'text-halo-color': 'rgba(24, 6, 18, 0.94)',
            'text-halo-width': 2,
          },
        });

        // Selected bus route stops
        map.addLayer({
          id: 'selected-bus-stops-dots',
          type: 'circle',
          source: 'selected-bus-stops',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 15, 6],
            'circle-color': '#38bdf8',
            'circle-stroke-color': '#ffffff',
            'circle-stroke-width': 1.8,
          },
        });
        map.addLayer({
          id: 'selected-bus-stops-labels',
          type: 'symbol',
          source: 'selected-bus-stops',
          minzoom: 13,
          layout: {
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Regular'],
            'text-size': 10.5,
            'text-offset': [0, 1.1],
            'text-anchor': 'top',
          },
          paint: {
            'text-color': '#bae6fd',
            'text-halo-color': 'rgba(6, 11, 24, 0.95)',
            'text-halo-width': 1.8,
          },
        });

        // Kitay-gorod Night Bus Hub beacon
        map.addLayer({
          id: 'kitay-gorod-hub-ring',
          type: 'circle',
          source: 'kitay-gorod-hub',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 9, 15, 18],
            'circle-color': 'rgba(56, 189, 248, 0.2)',
            'circle-stroke-color': '#38bdf8',
            'circle-stroke-width': 2.5,
          },
        });

        // 6. Stations (MCD, Metro, MCC)
        map.addLayer({
          id: 'mcd-stations-dots',
          type: 'circle',
          source: 'mcd-stations',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 3.5, 14, 6],
            'circle-color': ['get', 'color'],
            'circle-stroke-color': '#0b1120',
            'circle-stroke-width': 2,
          },
        });
        map.addLayer({
          id: 'mcd-stations-labels',
          type: 'symbol',
          source: 'mcd-stations',
          minzoom: 12.2,
          layout: {
            'text-field': ['concat', ['get', 'lineId'], ' ', ['get', 'name']],
            'text-font': ['Noto Sans Bold'],
            'text-size': 10.5,
            'text-offset': [0, 1.1],
            'text-anchor': 'top',
          },
          paint: {
            'text-color': '#fde68a',
            'text-halo-color': 'rgba(6, 11, 22, 0.94)',
            'text-halo-width': 1.8,
          },
        });

        map.addLayer({
          id: 'metro-stations-dots',
          type: 'circle',
          source: 'metro-stations',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 3.5, 13, 5.5, 16, 7.5],
            'circle-color': ['get', 'color'],
            'circle-stroke-color': '#ffffff',
            'circle-stroke-width': 2,
          },
        });
        map.addLayer({
          id: 'metro-stations-labels',
          type: 'symbol',
          source: 'metro-stations',
          minzoom: 12.3,
          layout: {
            'text-field': ['concat', 'М ', ['get', 'name']],
            'text-font': ['Noto Sans Bold'],
            'text-size': 11,
            'text-offset': [0, 1.15],
            'text-anchor': 'top',
          },
          paint: {
            'text-color': '#ffffff',
            'text-halo-color': 'rgba(6, 11, 22, 0.96)',
            'text-halo-width': 2,
          },
        });

        map.addLayer({
          id: 'mcc-stations-dots',
          type: 'circle',
          source: 'mcc-stations',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 3.8, 14, 6.2],
            'circle-color': '#ffffff',
            'circle-stroke-color': '#f43f5e',
            'circle-stroke-width': 2.5,
          },
        });
        map.addLayer({
          id: 'mcc-stations-labels',
          type: 'symbol',
          source: 'mcc-stations',
          minzoom: 12.2,
          layout: {
            'text-field': ['concat', 'МЦК ', ['get', 'name']],
            'text-font': ['Noto Sans Bold'],
            'text-size': 10.5,
            'text-offset': [0, 1.15],
            'text-anchor': 'top',
          },
          paint: {
            'text-color': '#fecdd3',
            'text-halo-color': 'rgba(6, 11, 22, 0.95)',
            'text-halo-width': 1.9,
          },
        });

        // 7. Hybrid street & place labels from OpenFreeMap (Russian names over satellite!)
        map.addLayer({
          id: 'hybrid-street-labels',
          type: 'symbol',
          source: 'openfreemap',
          'source-layer': 'transportation_name',
          minzoom: 13,
          layout: {
            'symbol-placement': 'line',
            'text-field': ['coalesce', ['get', 'name:ru'], ['get', 'name']],
            'text-font': ['Noto Sans Regular'],
            'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10, 16, 12.5],
          },
          paint: {
            'text-color': 'rgba(236, 244, 255, 0.92)',
            'text-halo-color': 'rgba(6, 11, 22, 0.9)',
            'text-halo-width': 1.8,
          },
        });

        map.addLayer({
          id: 'hybrid-place-labels',
          type: 'symbol',
          source: 'openfreemap',
          'source-layer': 'place',
          minzoom: 10,
          maxzoom: 14.5,
          filter: ['in', 'class', 'suburb', 'quarter', 'neighbourhood'],
          layout: {
            'text-field': ['coalesce', ['get', 'name:ru'], ['get', 'name']],
            'text-font': ['Noto Sans Bold'],
            'text-size': 11.5,
            'text-transform': 'uppercase',
          },
          paint: {
            'text-color': 'rgba(210, 226, 250, 0.72)',
            'text-halo-color': 'rgba(6, 11, 22, 0.88)',
            'text-halo-width': 1.8,
          },
        });

        // 8. User Geolocation accuracy polygon
        map.addLayer({
          id: 'user-accuracy-fill',
          type: 'fill',
          source: 'user-accuracy',
          paint: {
            'fill-color': '#38bdf8',
            'fill-opacity': 0.14,
          },
        });
        map.addLayer({
          id: 'user-accuracy-outline',
          type: 'line',
          source: 'user-accuracy',
          paint: {
            'line-color': '#38bdf8',
            'line-width': 1.5,
            'line-opacity': 0.55,
          },
        });

        // 9. Active Walking Route (glowing gold trail)
        map.addLayer({
          id: 'walking-route-glow',
          type: 'line',
          source: 'walking-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#f59e0b',
            'line-width': 14,
            'line-opacity': 0.34,
            'line-blur': 6,
          },
        });
        map.addLayer({
          id: 'walking-route-core',
          type: 'line',
          source: 'walking-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#fbbf24',
            'line-width': 5.2,
            'line-opacity': 0.98,
          },
        });
        map.addLayer({
          id: 'walking-route-dash',
          type: 'line',
          source: 'walking-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': '#ffffff',
            'line-width': 2.2,
            'line-dasharray': [1.5, 2.8],
            'line-opacity': 0.9,
          },
        });

        // 10. Landmarks Pins
        map.addLayer({
          id: 'landmarks-halo',
          type: 'circle',
          source: 'landmarks',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 9, 15, 14],
            'circle-color': ['get', 'color'],
            'circle-opacity': 0.24,
            'circle-blur': 0.5,
          },
        });
        map.addLayer({
          id: 'landmarks-pins',
          type: 'circle',
          source: 'landmarks',
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 5.5, 15, 8],
            'circle-color': ['get', 'color'],
            'circle-stroke-color': '#ffffff',
            'circle-stroke-width': 2.2,
          },
        });
        map.addLayer({
          id: 'landmarks-labels',
          type: 'symbol',
          source: 'landmarks',
          minzoom: 12.6,
          layout: {
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 11.5,
            'text-offset': [0, -1.3],
            'text-anchor': 'bottom',
            'text-max-width': 13,
          },
          paint: {
            'text-color': '#fffbeb',
            'text-halo-color': 'rgba(6, 11, 22, 0.95)',
            'text-halo-width': 2,
          },
        });

        // Interactive cursor handling
        const clickableLayers = [
          'landmarks-pins',
          'metro-stations-dots',
          'mcc-stations-dots',
          'mcd-stations-dots',
          'night-buses-core',
          'newyear-routes-core',
          'pedestrian-core',
        ];
        for (const lyr of clickableLayers) {
          map.on('mouseenter', lyr, () => {
            map.getCanvas().style.cursor = 'pointer';
          });
          map.on('mouseleave', lyr, () => {
            map.getCanvas().style.cursor = latestPropsRef.current.addByClickMode ? 'crosshair' : '';
          });
        }

        // Unified priority click handler
        map.on('click', (e) => {
          const {
            addByClickMode: clickAdd,
            layers: curLayers,
            onSelectLandmark: selectLm,
            onInspectStreetPoint: inspectSt,
            onAddWaypointFromMap: addWp,
            onSelectBusRef: selectBus,
          } = latestPropsRef.current;

          if (clickAdd) {
            addWp({
              name: `Точка (${e.lngLat.lat.toFixed(4)}, ${e.lngLat.lng.toFixed(4)})`,
              lat: e.lngLat.lat,
              lng: e.lngLat.lng,
            });
            return;
          }

          const features = map.queryRenderedFeatures(e.point, {
            layers: clickableLayers.filter((id) => map.getLayer(id)),
          });

          if (features.length > 0) {
            const top = features[0];
            const layerId = top.layer.id;
            const props = top.properties || {};

            if (layerId === 'landmarks-pins') {
              const found = LANDMARKS.find((l) => l.id === props.id);
              if (found) {
                popupRef.current?.remove();
                selectLm(found);
                return;
              }
            }

            if (
              layerId === 'metro-stations-dots' ||
              layerId === 'mcc-stations-dots' ||
              layerId === 'mcd-stations-dots'
            ) {
              const coords = (top.geometry as GeoJSON.Point).coordinates as [number, number];
              const isMcd = layerId === 'mcd-stations-dots';
              const isMcc = layerId === 'mcc-stations-dots';
              const prefix = isMcd ? `${props.lineId} ` : isMcc ? 'МЦК ' : 'м. ';
              const fullName = `${prefix}${props.name}`;
              const scheduleText = curLayers.newYearMode
                ? isMcd
                  ? '🎄 НГ ночь 2026/27: продлено до 03:00 (обычный тариф)'
                  : '🎄 НГ ночь 2026/27: круглосуточно 24/7 (бесплатно 20:00–06:00)'
                : isMcd
                  ? 'График: ~05:30–01:00'
                  : 'График: 05:30–01:00';

              const container = document.createElement('div');
              container.style.minWidth = '210px';
              container.innerHTML = `
                <div style="display:flex;align-items:center;gap:7px;margin-bottom:4px;">
                  <span style="width:10px;height:10px;border-radius:50%;background:${props.color};display:inline-block;"></span>
                  <strong style="font-size:13.5px;">${fullName}</strong>
                </div>
                <div style="font-size:11.5px;color:#a8b7d4;margin-bottom:5px;">${props.lineName}</div>
                <div style="font-size:11px;color:${curLayers.newYearMode ? '#fda4af' : '#7dd3fc'};margin-bottom:9px;">${scheduleText}</div>
                <div style="display:flex;gap:6px;">
                  <button data-act="add" style="flex:1;padding:6px 8px;border-radius:8px;border:none;background:#f59e0b;color:#0b0f1c;font-weight:700;font-size:11.5px;cursor:pointer;">+ В маршрут</button>
                  <button data-act="pano" style="padding:6px 8px;border-radius:8px;border:1px solid rgba(186,216,255,0.28);background:rgba(255,255,255,0.08);color:#fff;font-size:11.5px;cursor:pointer;">Панорама</button>
                </div>
              `;
              container.querySelector('[data-act="add"]')?.addEventListener('click', () => {
                addWp({ name: fullName, lat: coords[1], lng: coords[0] });
                popupRef.current?.remove();
              });
              container.querySelector('[data-act="pano"]')?.addEventListener('click', () => {
                inspectSt({
                  lat: coords[1],
                  lng: coords[0],
                  title: fullName,
                  subtitle: String(props.lineName || ''),
                });
                popupRef.current?.remove();
              });

              popupRef.current?.remove();
              popupRef.current = new maplibregl.Popup({ offset: 14 })
                .setLngLat(coords)
                .setDOMContent(container)
                .addTo(map);
              return;
            }

            if (layerId === 'night-buses-core' || layerId === 'newyear-routes-core') {
              const isNy = layerId === 'newyear-routes-core';
              selectBus(String(props.ref), isNy);
              const container = document.createElement('div');
              container.style.maxWidth = '250px';
              container.innerHTML = `
                <div style="display:flex;align-items:center;gap:7px;margin-bottom:4px;">
                  <span style="padding:2px 7px;border-radius:6px;background:${isNy ? '#fb7185' : '#38bdf8'};color:#06101f;font-weight:800;font-size:12px;">${props.ref}</span>
                  <strong style="font-size:12.5px;">${isNy ? 'Новогодний 24/7' : 'Ночной маршрут'}</strong>
                </div>
                <div style="font-size:12px;color:#e2e8f0;margin-bottom:4px;">${props.name}</div>
                <div style="font-size:11px;color:#93c5fd;">⏱ ${props.interval} · 🕐 ${props.hours}</div>
                ${!isNy ? '<div style="font-size:10.5px;color:#a8b7d4;margin-top:4px;">Остановки по требованию · Пересадка у Китай-города</div>' : '<div style="font-size:10.5px;color:#fda4af;margin-top:4px;">🎄 Работает всю новогоднюю ночь 2026/27 (бесплатно 20:00–06:00)</div>'}
              `;
              popupRef.current?.remove();
              popupRef.current = new maplibregl.Popup({ offset: 10 })
                .setLngLat(e.lngLat)
                .setDOMContent(container)
                .addTo(map);
              return;
            }

            if (layerId === 'pedestrian-core') {
              const stName = String(props.name || 'Пешеходная улица Москвы');
              const streetCard = getStreetCardData(stName);
              inspectSt({
                lat: e.lngLat.lat,
                lng: e.lngLat.lng,
                title: streetCard.title,
                subtitle: streetCard.subtitle,
                description: streetCard.description,
                decorationNote: streetCard.decorationNote,
                photos: streetCard.photos,
              });
              return;
            }
          }

          // Clicked empty street on satellite -> inspect street panorama, photos & nearest transit!
          popupRef.current?.remove();
          // Also check if an OpenFreeMap road label feature was clicked to show real street name & festive street photos
          const roadHits = map.queryRenderedFeatures(e.point, {
            layers: ['hybrid-street-labels'].filter((id) => map.getLayer(id)),
          });
          const roadName =
            roadHits[0]?.properties?.['name:ru'] ||
            roadHits[0]?.properties?.name ||
            '';
          if (roadName) {
            const stInfo = getStreetCardData(String(roadName));
            inspectSt({
              lat: e.lngLat.lat,
              lng: e.lngLat.lng,
              title: String(roadName),
              subtitle: stInfo.subtitle,
              description: stInfo.description,
              decorationNote: stInfo.decorationNote,
              photos: stInfo.photos,
            });
          } else {
            inspectSt({
              lat: e.lngLat.lat,
              lng: e.lngLat.lng,
              title: 'Выбранная улица Москвы',
              subtitle: `${e.lngLat.lat.toFixed(5)}, ${e.lngLat.lng.toFixed(5)}`,
              description:
                'Нажмите «Яндекс» или «Street View» ниже, чтобы увидеть 360°-панораму этой улицы, или добавьте точку в пешую прогулку.',
            });
          }
        });
      });

      return () => {
        popupRef.current?.remove();
        wpMarkersRef.current.forEach((m) => m.remove());
        geoMarkerRef.current?.remove();
        map.remove();
        mapRef.current = null;
        loadedRef.current = false;
      };
    }, [staticGeo]);

    // Update cursor when addByClickMode toggles
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      map.getCanvas().style.cursor = addByClickMode ? 'crosshair' : '';
    }, [addByClickMode]);

    // Sync styleMode & layer visibility
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;

      const apply = () => {
        const setVis = (id: string, visible: boolean) => {
          if (map.getLayer(id)) {
            map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
          }
        };

        const isEvening = styleMode === 'evening';
        setVis('esri-satellite-layer', styleMode === 'hybrid' || styleMode === 'satellite');
        setVis('evening-landuse', isEvening);
        setVis('evening-parks', isEvening);
        setVis('evening-landcover', isEvening);
        setVis('evening-water', isEvening);
        setVis('evening-waterway', isEvening);
        setVis('evening-roads-major', isEvening);
        setVis('evening-roads-minor', isEvening);
        setVis('hybrid-roads-line', styleMode === 'hybrid');
        setVis('hybrid-street-labels', styleMode === 'hybrid' || isEvening);
        setVis('hybrid-place-labels', styleMode === 'hybrid' || isEvening);
        setVis('buildings-3d', layers.buildings3d);

        setVis('pedestrian-glow', layers.pedestrian);
        setVis('pedestrian-core', layers.pedestrian);
        setVis('pedestrian-labels', layers.pedestrian);

        setVis('metro-lines-casing', layers.metro);
        setVis('metro-lines-core', layers.metro);
        setVis('metro-stations-dots', layers.metro);
        setVis('metro-stations-labels', layers.metro);

        setVis('mcc-lines-casing', layers.mcc);
        setVis('mcc-lines-core', layers.mcc);
        setVis('mcc-stations-dots', layers.mcc);
        setVis('mcc-stations-labels', layers.mcc);

        setVis('mcd-lines-casing', layers.mcd);
        setVis('mcd-lines-core', layers.mcd);
        setVis('mcd-stations-dots', layers.mcd);
        setVis('mcd-stations-labels', layers.mcd);

        setVis('night-buses-glow', layers.nightBuses);
        setVis('night-buses-core', layers.nightBuses);
        setVis('night-buses-labels', layers.nightBuses);
        setVis('kitay-gorod-hub-ring', layers.nightBuses || layers.newYearMode);

        setVis('newyear-routes-glow', layers.newYearMode);
        setVis('newyear-routes-core', layers.newYearMode);
        setVis('newyear-routes-labels', layers.newYearMode);

        setVis('landmarks-halo', layers.landmarks);
        setVis('landmarks-pins', layers.landmarks);
        setVis('landmarks-labels', layers.landmarks);
      };

      if (loadedRef.current) apply();
      else map.once('load', apply);
    }, [styleMode, layers]);

    // Highlight selected night/New Year bus route & show its stops
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !loadedRef.current) return;

      const targetLower = selectedBusRef ? selectedBusRef.toLowerCase() : null;

      if (map.getLayer('night-buses-core')) {
        if (targetLower) {
          map.setPaintProperty('night-buses-core', 'line-opacity', [
            'case',
            ['==', ['get', 'refLower'], targetLower],
            1,
            0.18,
          ]);
          map.setPaintProperty('night-buses-core', 'line-width', [
            'case',
            ['==', ['get', 'refLower'], targetLower],
            5.4,
            1.6,
          ]);
        } else {
          map.setPaintProperty('night-buses-core', 'line-opacity', 0.85);
          map.setPaintProperty('night-buses-core', 'line-width', [
            'interpolate',
            ['linear'],
            ['zoom'],
            10,
            1.9,
            14,
            3.6,
          ]);
        }
      }

      if (map.getLayer('newyear-routes-core')) {
        if (targetLower) {
          map.setPaintProperty('newyear-routes-core', 'line-opacity', [
            'case',
            ['==', ['get', 'refLower'], targetLower],
            1,
            0.22,
          ]);
          map.setPaintProperty('newyear-routes-core', 'line-width', [
            'case',
            ['==', ['get', 'refLower'], targetLower],
            5.4,
            2,
          ]);
        } else {
          map.setPaintProperty('newyear-routes-core', 'line-opacity', 0.92);
          map.setPaintProperty('newyear-routes-core', 'line-width', [
            'interpolate',
            ['linear'],
            ['zoom'],
            10,
            2.2,
            14,
            3.8,
          ]);
        }
      }

      const stopSource = map.getSource('selected-bus-stops') as maplibregl.GeoJSONSource | undefined;
      if (stopSource) {
        const combined = [...nightBuses, ...newYearRoutes];
        stopSource.setData(buildSelectedBusStopsGeoJSON(combined, selectedBusRef));
      }
    }, [selectedBusRef, nightBuses, newYearRoutes]);

    // Sync active walking route geometry
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      const updateRoute = () => {
        const src = map.getSource('walking-route') as maplibregl.GeoJSONSource | undefined;
        if (!src) return;
        if (!computedRoute) {
          src.setData({ type: 'FeatureCollection', features: [] });
        } else {
          src.setData({
            type: 'FeatureCollection',
            features: [
              {
                type: 'Feature',
                properties: {},
                geometry: computedRoute.geometry,
              },
            ],
          });
        }
      };
      if (loadedRef.current) updateRoute();
      else map.once('load', updateRoute);
    }, [computedRoute]);

    // Sync numbered waypoint markers
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      wpMarkersRef.current.forEach((m) => m.remove());
      wpMarkersRef.current = [];

      waypoints.forEach((wp, idx) => {
        const el = document.createElement('div');
        el.className = 'wp-map-marker';
        el.textContent = String(idx + 1);
        el.title = `${idx + 1}. ${wp.name}`;
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          onInspectStreetPoint({
            lat: wp.lat,
            lng: wp.lng,
            title: wp.name,
            subtitle: `Точка #${idx + 1} вашего маршрута`,
          });
        });

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([wp.lng, wp.lat])
          .addTo(map);
        wpMarkersRef.current.push(marker);
      });
    }, [waypoints, onInspectStreetPoint]);

    // Sync user geolocation marker + accuracy circle
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;
      geoMarkerRef.current?.remove();
      geoMarkerRef.current = null;

      const updateAcc = () => {
        const src = map.getSource('user-accuracy') as maplibregl.GeoJSONSource | undefined;
        if (!src) return;
        if (!userLocation) {
          src.setData({ type: 'FeatureCollection', features: [] });
        } else {
          src.setData(
            buildAccuracyCircle(userLocation.lat, userLocation.lng, userLocation.accuracy)
          );
        }
      };
      if (loadedRef.current) updateAcc();
      else map.once('load', updateAcc);

      if (userLocation) {
        const el = document.createElement('div');
        el.className = 'geo-marker';
        el.title = 'Вы здесь';
        geoMarkerRef.current = new maplibregl.Marker({ element: el })
          .setLngLat([userLocation.lng, userLocation.lat])
          .addTo(map);
      }
    }, [userLocation]);

    return <div ref={containerRef} className="map-container" />;
  }
);

MoscowMap.displayName = 'MoscowMap';
