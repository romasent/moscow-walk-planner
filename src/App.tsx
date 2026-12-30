import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Bus,
  Compass,
  Footprints,
  LocateFixed,
  Minus,
  Moon,
  PanelLeftOpen,
  Plus,
  Snowflake,
  Sparkles,
  TrainFront,
  MapPin,
} from 'lucide-react';

import type {
  ComputedRoute,
  CuratedWalk,
  Landmark,
  LayerVisibility,
  MapStyleMode,
  PanoramaTarget,
  SavedWalk,
  WalkPace,
  Waypoint,
} from './types/moscow';
import {
  MCD_LINES,
  METRO_LINES,
  NEW_YEAR_ROUTES,
  NIGHT_BUS_ROUTES,
} from './data/transitData';
import { CURATED_WALKS } from './data/curatedWalks';
import { calculateWalkingRoute } from './utils/routing';
import { computeWalkSeconds, findNearestTransit } from './utils/geo';
import {
  decodeWalkFromUrl,
  encodeWalkToUrl,
  exportWalkToGpx,
  loadSavedWalks,
  persistSavedWalks,
} from './utils/share';

import { MoscowMap, type MoscowMapHandle } from './components/MoscowMap';
import { Sidebar, type SidebarTab } from './components/Sidebar';
import { LandmarkDetailCard } from './components/LandmarkDetailCard';
import { SnowfallOverlay } from './components/SnowfallOverlay';

export function App() {
  const mapRef = useRef<MoscowMapHandle | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 900
  );
  const [activeTab, setActiveTab] = useState<SidebarTab>('planner');
  const [styleMode, setStyleMode] = useState<MapStyleMode>('hybrid');
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [addByClickMode, setAddByClickMode] = useState(false);
  const [pace, setPace] = useState<WalkPace>('normal');

  const [layers, setLayers] = useState<LayerVisibility>({
    pedestrian: true,
    metro: true,
    mcc: true,
    mcd: true,
    nightBuses: true,
    newYearMode: true,
    landmarks: true,
    buildings3d: true,
  });

  const [waypoints, setWaypoints] = useState<Waypoint[]>(() => {
    const shared = decodeWalkFromUrl();
    if (shared?.waypoints?.length) return shared.waypoints;
    // Start with the flagship New Year 2026 central Moscow walk preloaded!
    const starter = CURATED_WALKS[0];
    return starter.waypoints.map((w, i) => ({
      id: `init-${i}`,
      name: w.name,
      lat: w.lat,
      lng: w.lng,
      landmarkId: w.landmarkId,
    }));
  });

  const [computedRoute, setComputedRoute] = useState<ComputedRoute | null>(null);
  const [isRouting, setIsRouting] = useState(false);

  const [selectedLandmark, setSelectedLandmark] = useState<Landmark | null>(null);
  const [streetPoint, setStreetPoint] = useState<PanoramaTarget | null>(null);
  const [selectedBusRef, setSelectedBusRef] = useState<string | null>(null);

  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
  } | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const [savedWalks, setSavedWalks] = useState<SavedWalk[]>(() => loadSavedWalks());
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Recompute walking route whenever waypoints change
  useEffect(() => {
    if (waypoints.length < 2) {
      setComputedRoute(null);
      setIsRouting(false);
      return;
    }

    const controller = new AbortController();
    setIsRouting(true);

    calculateWalkingRoute(waypoints, pace, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setComputedRoute(res);
          setIsRouting(false);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setIsRouting(false);
        }
      });

    return () => controller.abort();
  }, [waypoints]); // pace recomputes instantly below without refetching OSRM

  // Recalculate durations instantly when user switches walking pace
  const pacedRoute = useMemo<ComputedRoute | null>(() => {
    if (!computedRoute) return null;
    return {
      ...computedRoute,
      durationSeconds: computeWalkSeconds(computedRoute.distanceMeters, pace),
      legs: computedRoute.legs.map((l) => ({
        ...l,
        durationSeconds: computeWalkSeconds(l.distanceMeters, pace),
      })),
    };
  }, [computedRoute, pace]);

  // Nearest transit calculations
  const startTransit = useMemo(() => {
    if (waypoints.length === 0) return null;
    const first = waypoints[0];
    return findNearestTransit(
      first.lat,
      first.lng,
      METRO_LINES,
      MCD_LINES,
      NIGHT_BUS_ROUTES,
      NEW_YEAR_ROUTES,
      layers.newYearMode
    );
  }, [waypoints, layers.newYearMode]);

  const endTransit = useMemo(() => {
    if (waypoints.length < 2) return null;
    const last = waypoints[waypoints.length - 1];
    return findNearestTransit(
      last.lat,
      last.lng,
      METRO_LINES,
      MCD_LINES,
      NIGHT_BUS_ROUTES,
      NEW_YEAR_ROUTES,
      layers.newYearMode
    );
  }, [waypoints, layers.newYearMode]);

  const inspectedTransit = useMemo(() => {
    const target = selectedLandmark
      ? { lat: selectedLandmark.lat, lng: selectedLandmark.lng }
      : streetPoint;
    if (!target) return null;
    return findNearestTransit(
      target.lat,
      target.lng,
      METRO_LINES,
      MCD_LINES,
      NIGHT_BUS_ROUTES,
      NEW_YEAR_ROUTES,
      layers.newYearMode
    );
  }, [selectedLandmark, streetPoint, layers.newYearMode]);

  const handleToggleLayer = useCallback((key: keyof LayerVisibility) => {
    setLayers((prev) => {
      const nextVal = !prev[key];
      if (key === 'buildings3d') {
        mapRef.current?.setPitch3D(nextVal);
      }
      return { ...prev, [key]: nextVal };
    });
  }, []);

  const handleAddWaypoint = useCallback(
    (wp: { name: string; lat: number; lng: number; landmarkId?: string }) => {
      setWaypoints((prev) => [
        ...prev,
        {
          id: `wp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: wp.name,
          lat: wp.lat,
          lng: wp.lng,
          landmarkId: wp.landmarkId,
        },
      ]);
      showToast(`Добавлено: ${wp.name}`);
    },
    [showToast]
  );

  const handleRemoveWaypoint = useCallback((id: string) => {
    setWaypoints((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const handleMoveWaypoint = useCallback((index: number, delta: -1 | 1) => {
    setWaypoints((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }, []);

  const handleReverseRoute = useCallback(() => {
    setWaypoints((prev) => [...prev].reverse());
    showToast('Направление прогулки развёрнуто');
  }, [showToast]);

  const handleClearRoute = useCallback(() => {
    setWaypoints([]);
    setComputedRoute(null);
    showToast('Маршрут очищен');
  }, [showToast]);

  const handleLocateUser = useCallback(
    (addAsStart = false) => {
      if (!navigator.geolocation) {
        showToast('Геолокация не поддерживается браузером');
        return;
      }
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy || 40,
          };
          setUserLocation(loc);
          setIsLocating(false);
          mapRef.current?.flyTo(loc.lat, loc.lng, 15.6);

          if (addAsStart) {
            setWaypoints((prev) => {
              const withoutOld = prev.filter((w) => w.id !== 'user-gps-start');
              return [
                {
                  id: 'user-gps-start',
                  name: 'Моё местоположение (GPS)',
                  lat: loc.lat,
                  lng: loc.lng,
                },
                ...withoutOld,
              ];
            });
            showToast('Старт установлен от вашего местоположения');
          } else {
            showToast('Геолокация определена');
          }
        },
        () => {
          setIsLocating(false);
          showToast('Не удалось получить GPS — разрешите доступ или укажите точку на карте');
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    },
    [showToast]
  );

  const handleLoadCuratedWalk = useCallback(
    (walk: CuratedWalk) => {
      const next: Waypoint[] = walk.waypoints.map((w, i) => ({
        id: `${walk.id}-${i}-${Date.now()}`,
        name: w.name,
        lat: w.lat,
        lng: w.lng,
        landmarkId: w.landmarkId,
      }));
      setWaypoints(next);
      setActiveTab('planner');
      if (walk.theme === 'newyear') {
        setLayers((prev) => ({ ...prev, newYearMode: true }));
      } else if (walk.theme === 'night') {
        setLayers((prev) => ({ ...prev, nightBuses: true }));
      }
      mapRef.current?.fitCoordinates(next.map((w) => [w.lng, w.lat]));
      showToast(`Маршрут загружен: ${walk.title}`);
    },
    [showToast]
  );

  const handleSelectBusRef = useCallback(
    (ref: string | null, isNewYear = false) => {
      setSelectedBusRef(ref);
      if (!ref) return;
      if (isNewYear) {
        setLayers((prev) => ({ ...prev, newYearMode: true }));
      } else {
        setLayers((prev) => ({ ...prev, nightBuses: true }));
      }
      const list = isNewYear ? NEW_YEAR_ROUTES : NIGHT_BUS_ROUTES;
      const target = ref.toLowerCase();
      const found = list.find((r) => {
        const rr =
          r.ref === 'Бк' || r.ref === 'Бч' || r.ref.toLowerCase() === 'б'
            ? 'б'
            : r.ref.toLowerCase();
        return rr === target;
      });
      if (found && found.coordinates.length > 0) {
        const pts: [number, number][] = [];
        for (const chain of found.coordinates) {
          for (let i = 0; i < chain.length; i += Math.max(1, Math.floor(chain.length / 25))) {
            pts.push(chain[i]);
          }
        }
        mapRef.current?.fitCoordinates(pts);
      }
    },
    []
  );

  const handleShareWalk = useCallback(async () => {
    if (waypoints.length < 2) return;
    const url = encodeWalkToUrl(waypoints, layers.newYearMode);
    try {
      await navigator.clipboard.writeText(url);
      showToast('Ссылка на прогулку скопирована в буфер!');
    } catch {
      window.location.hash = new URL(url).hash;
      showToast('Ссылка обновлена в адресной строке браузера');
    }
  }, [waypoints, layers.newYearMode, showToast]);

  const handleExportGpx = useCallback(() => {
    if (waypoints.length < 2) return;
    exportWalkToGpx('Прогулка по Москве', waypoints, pacedRoute);
    showToast('GPX-трек прогулки скачан');
  }, [waypoints, pacedRoute, showToast]);

  const handleSaveCurrentWalk = useCallback(
    (name: string) => {
      const next: SavedWalk[] = [
        {
          id: `saved-${Date.now()}`,
          name,
          createdAt: new Date().toISOString(),
          waypoints,
          newYearMode: layers.newYearMode,
        },
        ...savedWalks,
      ];
      setSavedWalks(next);
      persistSavedWalks(next);
      showToast(`Сохранено: «${name}»`);
    },
    [waypoints, layers.newYearMode, savedWalks, showToast]
  );

  const handleLoadSavedWalk = useCallback(
    (walk: SavedWalk) => {
      setWaypoints(walk.waypoints);
      mapRef.current?.fitCoordinates(walk.waypoints.map((w) => [w.lng, w.lat]));
      showToast(`Открыта прогулка «${walk.name}»`);
    },
    [showToast]
  );

  const handleDeleteSavedWalk = useCallback(
    (id: string) => {
      const next = savedWalks.filter((w) => w.id !== id);
      setSavedWalks(next);
      persistSavedWalks(next);
    },
    [savedWalks]
  );

  const inRouteSelected = Boolean(
    selectedLandmark && waypoints.some((w) => w.landmarkId === selectedLandmark.id)
  );

  return (
    <div className="app-shell">
      {/* Interactive 3D Satellite MapLibre GL Map */}
      <MoscowMap
        ref={mapRef}
        styleMode={styleMode}
        layers={layers}
        metroLines={METRO_LINES}
        mcdLines={MCD_LINES}
        nightBuses={NIGHT_BUS_ROUTES}
        newYearRoutes={NEW_YEAR_ROUTES}
        waypoints={waypoints}
        computedRoute={pacedRoute}
        userLocation={userLocation}
        selectedBusRef={selectedBusRef}
        addByClickMode={addByClickMode}
        onSelectLandmark={(lm) => {
          setStreetPoint(null);
          setSelectedLandmark(lm);
          if (window.innerWidth < 900) setSidebarCollapsed(true);
        }}
        onInspectStreetPoint={(pt) => {
          setSelectedLandmark(null);
          setStreetPoint(pt);
          if (window.innerWidth < 900) setSidebarCollapsed(true);
        }}
        onAddWaypointFromMap={handleAddWaypoint}
        onSelectBusRef={handleSelectBusRef}
      />

      {/* Evening Atmosphere Vignette & Animated Snowfall */}
      <div className="evening-vignette" />
      <SnowfallOverlay enabled={snowEnabled} festiveBoost={layers.newYearMode} />

      {/* Collapsed Sidebar Re-Open Button */}
      {sidebarCollapsed && (
        <button
          className="sidebar-toggle-fab glass-panel"
          onClick={() => setSidebarCollapsed(false)}
        >
          <PanelLeftOpen size={17} color="#fbbf24" />
          <span>Планировщик</span>
        </button>
      )}

      {/* Main Floating Glass Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onCollapse={() => setSidebarCollapsed(true)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        waypoints={waypoints}
        computedRoute={pacedRoute}
        isRouting={isRouting}
        pace={pace}
        onPaceChange={setPace}
        addByClickMode={addByClickMode}
        onToggleAddByClick={() => {
          setAddByClickMode((v) => {
            showToast(!v ? 'Кликните по любой точке карты, чтобы добавить в маршрут' : 'Режим добавления кликом выключен');
            return !v;
          });
        }}
        userLocation={userLocation}
        isLocating={isLocating}
        onLocateUser={handleLocateUser}
        onAddWaypoint={handleAddWaypoint}
        onRemoveWaypoint={handleRemoveWaypoint}
        onMoveWaypoint={handleMoveWaypoint}
        onReverseRoute={handleReverseRoute}
        onClearRoute={handleClearRoute}
        onFlyTo={(lat, lng, z) => mapRef.current?.flyTo(lat, lng, z)}
        onSelectLandmark={(lm) => {
          setStreetPoint(null);
          setSelectedLandmark(lm);
          if (window.innerWidth < 900) setSidebarCollapsed(true);
        }}
        onInspectPanorama={(target) => {
          setSelectedLandmark(null);
          setStreetPoint(target);
          if (window.innerWidth < 900) setSidebarCollapsed(true);
        }}
        onLoadCuratedWalk={handleLoadCuratedWalk}
        onShareWalk={handleShareWalk}
        onExportGpx={handleExportGpx}
        savedWalks={savedWalks}
        onSaveCurrentWalk={handleSaveCurrentWalk}
        onLoadSavedWalk={handleLoadSavedWalk}
        onDeleteSavedWalk={handleDeleteSavedWalk}
        startTransit={startTransit}
        endTransit={endTransit}
        metroLines={METRO_LINES}
        mcdLines={MCD_LINES}
        nightBuses={NIGHT_BUS_ROUTES}
        newYearRoutes={NEW_YEAR_ROUTES}
        layers={layers}
        onToggleLayer={handleToggleLayer}
        selectedBusRef={selectedBusRef}
        onSelectBusRef={handleSelectBusRef}
      />

      {/* Top Floating Layer Chips & Basemap Switcher */}
      <div className={`top-controls-bar ${sidebarCollapsed ? 'expanded' : ''}`}>
        <div className="layer-chips-wrap">
          <button
            className={`glass-chip ${layers.pedestrian ? 'active' : ''}`}
            onClick={() => handleToggleLayer('pedestrian')}
          >
            <Footprints size={14} /> Пешеходные улицы
          </button>
          <button
            className={`glass-chip ${layers.metro ? 'active' : ''}`}
            onClick={() => handleToggleLayer('metro')}
          >
            <TrainFront size={14} /> Метро
          </button>
          <button
            className={`glass-chip ${layers.mcc ? 'active' : ''}`}
            onClick={() => handleToggleLayer('mcc')}
          >
            МЦК
          </button>
          <button
            className={`glass-chip ${layers.mcd ? 'active' : ''}`}
            onClick={() => handleToggleLayer('mcd')}
          >
            МЦД 1–4
          </button>
          <button
            className={`glass-chip ${layers.nightBuses ? 'active-cyan' : ''}`}
            onClick={() => handleToggleLayer('nightBuses')}
          >
            <Moon size={14} /> Ночные (н1–н16, Б)
          </button>
          <button
            className={`glass-chip ${layers.newYearMode ? 'active-festive' : ''}`}
            onClick={() => handleToggleLayer('newYearMode')}
          >
            <Sparkles size={14} /> Новый год 2026
          </button>
          <button
            className={`glass-chip ${layers.landmarks ? 'active' : ''}`}
            onClick={() => handleToggleLayer('landmarks')}
          >
            <MapPin size={14} /> Места
          </button>
        </div>

        {/* Basemap Switcher */}
        <div className="map-style-switcher glass-panel">
          {(
            [
              { id: 'hybrid', label: 'Гибрид' },
              { id: 'satellite', label: 'Спутник' },
              { id: 'evening', label: 'Вечер' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              className={`style-pill ${styleMode === m.id ? 'active' : ''}`}
              onClick={() => setStyleMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right Floating Map Controls (3D, Snow, GPS, Zoom, Compass) */}
      <div className="right-map-tools">
        <button
          className={`glass-icon-btn ${layers.buildings3d ? 'active' : ''}`}
          onClick={() => handleToggleLayer('buildings3d')}
          title={layers.buildings3d ? 'Выключить 3D-здания и наклон' : 'Включить 3D-здания'}
        >
          <Box size={18} />
        </button>
        <button
          className={`glass-icon-btn ${snowEnabled ? 'active' : ''}`}
          onClick={() => setSnowEnabled((v) => !v)}
          title={snowEnabled ? 'Выключить снег' : 'Включить снег'}
        >
          <Snowflake size={18} />
        </button>
        <button
          className={`glass-icon-btn ${userLocation ? 'active' : ''}`}
          onClick={() => handleLocateUser(false)}
          title="Моё местоположение"
        >
          <LocateFixed size={18} />
        </button>
        <button
          className="glass-icon-btn"
          onClick={() => mapRef.current?.zoomIn()}
          title="Приблизить"
        >
          <Plus size={18} />
        </button>
        <button
          className="glass-icon-btn"
          onClick={() => mapRef.current?.zoomOut()}
          title="Отдалить"
        >
          <Minus size={18} />
        </button>
        <button
          className="glass-icon-btn"
          onClick={() => mapRef.current?.resetBearing()}
          title="Сориентировать на север"
        >
          <Compass size={18} />
        </button>
      </div>

      {/* Floating Bottom-Center Quick Hint */}
      {!selectedLandmark && !streetPoint && (
        <div className={`bottom-hint-pill glass-panel ${sidebarCollapsed ? 'expanded' : ''}`}>
          {selectedBusRef ? (
            <>
              <Bus size={14} color="#38bdf8" />
              <span>
                Показан маршрут <strong>{selectedBusRef}</strong> и его остановки
              </span>
              <button
                onClick={() => setSelectedBusRef(null)}
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 99,
                  padding: '2px 8px',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                Сбросить
              </button>
            </>
          ) : layers.newYearMode ? (
            <>
              <Sparkles size={14} color="#fb7185" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                НГ ночь 2026/27: метро и МЦК <strong>24/7</strong>, МЦД до <strong>03:00</strong>, бесплатно <strong>20:00–06:00</strong> · Клик по улице — панорама
              </span>
            </>
          ) : (
            <>
              <Compass size={14} color="#fbbf24" style={{ flexShrink: 0 }} />
              <span>Кликните по любой улице для панорамы или нажмите «Точка на карте»</span>
            </>
          )}
        </div>
      )}

      {/* Floating Detail & Street Panorama Card */}
      <LandmarkDetailCard
        landmark={selectedLandmark}
        streetPoint={streetPoint}
        nearestTransit={inspectedTransit}
        inRoute={inRouteSelected}
        newYearMode={layers.newYearMode}
        onAddToRoute={handleAddWaypoint}
        onClose={() => {
          setSelectedLandmark(null);
          setStreetPoint(null);
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="toast-banner glass-panel-strong">
          <Sparkles size={15} color="#fbbf24" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
