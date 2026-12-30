import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  Bus,
  Compass,
  Download,
  Eye,
  Footprints,
  LocateFixed,
  MapPin,
  Moon,
  PanelLeftClose,
  Plus,
  Route,
  Search,
  Share2,
  Sparkles,
  Trash2,
  TrainFront,
  X,
} from 'lucide-react';
import type {
  ComputedRoute,
  CuratedWalk,
  Landmark,
  LandmarkCategory,
  LayerVisibility,
  McdLine,
  MetroLine,
  NearestTransitInfo,
  PanoramaTarget,
  SavedWalk,
  TransitRoute,
  WalkPace,
  Waypoint,
} from '../types/moscow';
import { CATEGORY_META, LANDMARKS } from '../data/landmarks';
import { getLandmarkPhotos } from '../data/photoHelper';
import { CURATED_WALKS } from '../data/curatedWalks';
import { NEW_YEAR_2026_INFO, NIGHT_BUS_META } from '../data/nightBusMeta';
import {
  formatDistance,
  formatDuration,
  haversineMeters,
  PACE_META,
} from '../utils/geo';

export type SidebarTab = 'planner' | 'places' | 'transit' | 'walks';

interface SidebarProps {
  collapsed: boolean;
  onCollapse: () => void;
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  waypoints: Waypoint[];
  computedRoute: ComputedRoute | null;
  isRouting: boolean;
  pace: WalkPace;
  onPaceChange: (pace: WalkPace) => void;
  addByClickMode: boolean;
  onToggleAddByClick: () => void;
  userLocation: { lat: number; lng: number; accuracy: number } | null;
  isLocating: boolean;
  onLocateUser: (addAsStart?: boolean) => void;
  onAddWaypoint: (wp: { name: string; lat: number; lng: number; landmarkId?: string }) => void;
  onRemoveWaypoint: (id: string) => void;
  onMoveWaypoint: (index: number, delta: -1 | 1) => void;
  onReverseRoute: () => void;
  onClearRoute: () => void;
  onFlyTo: (lat: number, lng: number, zoom?: number) => void;
  onSelectLandmark: (landmark: Landmark) => void;
  onInspectPanorama: (target: PanoramaTarget) => void;
  onLoadCuratedWalk: (walk: CuratedWalk) => void;
  onShareWalk: () => void;
  onExportGpx: () => void;
  savedWalks: SavedWalk[];
  onSaveCurrentWalk: (name: string) => void;
  onLoadSavedWalk: (walk: SavedWalk) => void;
  onDeleteSavedWalk: (id: string) => void;
  startTransit: NearestTransitInfo | null;
  endTransit: NearestTransitInfo | null;
  metroLines: MetroLine[];
  mcdLines: McdLine[];
  nightBuses: TransitRoute[];
  newYearRoutes: TransitRoute[];
  layers: LayerVisibility;
  onToggleLayer: (key: keyof LayerVisibility) => void;
  selectedBusRef: string | null;
  onSelectBusRef: (ref: string | null, isNewYear?: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onCollapse,
  activeTab,
  onTabChange,
  waypoints,
  computedRoute,
  isRouting,
  pace,
  onPaceChange,
  addByClickMode,
  onToggleAddByClick,
  userLocation,
  isLocating,
  onLocateUser,
  onAddWaypoint,
  onRemoveWaypoint,
  onMoveWaypoint,
  onReverseRoute,
  onClearRoute,
  onFlyTo,
  onSelectLandmark,
  onInspectPanorama,
  onLoadCuratedWalk,
  onShareWalk,
  onExportGpx,
  savedWalks,
  onSaveCurrentWalk,
  onLoadSavedWalk,
  onDeleteSavedWalk,
  startTransit,
  endTransit,
  metroLines,
  mcdLines,
  nightBuses,
  newYearRoutes,
  layers,
  onToggleLayer,
  selectedBusRef,
  onSelectBusRef,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [placeCategory, setPlaceCategory] = useState<LandmarkCategory | 'all'>('all');
  const [placeFilterText, setPlaceFilterText] = useState('');
  const [saveName, setSaveName] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: Array<{
      id: string;
      name: string;
      sub: string;
      lat: number;
      lng: number;
      color: string;
      landmark?: Landmark;
    }> = [];

    for (const lm of LANDMARKS) {
      if (
        lm.name.toLowerCase().includes(q) ||
        lm.shortDesc.toLowerCase().includes(q) ||
        lm.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        results.push({
          id: `lm-${lm.id}`,
          name: lm.name,
          sub: CATEGORY_META[lm.category].label,
          lat: lm.lat,
          lng: lm.lng,
          color: CATEGORY_META[lm.category].color,
          landmark: lm,
        });
      }
    }

    for (const line of metroLines) {
      for (const st of line.stations) {
        if (st.name.toLowerCase().includes(q)) {
          results.push({
            id: `m-${line.id}-${st.id}`,
            name: `${line.isMcc ? 'МЦК' : 'м.'} ${st.name}`,
            sub: line.name,
            lat: st.lat,
            lng: st.lng,
            color: line.color,
          });
        }
      }
    }

    for (const line of mcdLines) {
      for (const st of line.stations) {
        if (st.name.toLowerCase().includes(q)) {
          results.push({
            id: `mcd-${line.id}-${st.id}`,
            name: `${line.id} ${st.name}`,
            sub: line.name,
            lat: st.lat,
            lng: st.lng,
            color: line.color,
          });
        }
      }
    }

    return results.slice(0, 14);
  }, [searchQuery, metroLines, mcdLines]);

  const filteredLandmarks = useMemo(() => {
    const q = placeFilterText.trim().toLowerCase();
    return LANDMARKS.filter((lm) => {
      if (placeCategory !== 'all' && lm.category !== placeCategory) return false;
      if (!q) return true;
      return (
        lm.name.toLowerCase().includes(q) ||
        lm.shortDesc.toLowerCase().includes(q) ||
        lm.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [placeCategory, placeFilterText]);

  const sortedNightBuses = useMemo(() => {
    const order = [
      'н1', 'н2', 'н3', 'н4', 'н5', 'н6', 'н7', 'н8',
      'н9', 'н10', 'н11', 'н12', 'н13', 'н14', 'н15', 'н16', 'Б',
    ];
    const map = new Map<string, TransitRoute>();
    for (const r of nightBuses) {
      const norm = r.ref.toLowerCase() === 'б' || r.ref === 'Бк' || r.ref === 'Бч' ? 'Б' : r.ref.toLowerCase();
      if (!map.has(norm) || r.coordinates.length > (map.get(norm)?.coordinates.length ?? 0)) {
        map.set(norm, r);
      }
    }
    return order.map((ref) => ({
      ref,
      meta: NIGHT_BUS_META[ref],
      route: map.get(ref.toLowerCase()) || map.get(ref) || null,
    }));
  }, [nightBuses]);

  const activeNightMeta = selectedBusRef
    ? NIGHT_BUS_META[selectedBusRef] || NIGHT_BUS_META[selectedBusRef.toLowerCase()]
    : null;

  const totalMetroStations = useMemo(
    () => metroLines.filter((l) => !l.isMcc).reduce((s, l) => s + l.stations.length, 0),
    [metroLines]
  );
  const totalMccStations = useMemo(
    () => metroLines.filter((l) => l.isMcc).reduce((s, l) => s + l.stations.length, 0),
    [metroLines]
  );
  const totalMcdStations = useMemo(
    () => mcdLines.reduce((s, l) => s + l.stations.length, 0),
    [mcdLines]
  );

  return (
    <aside className={`sidebar-panel glass-panel ${collapsed ? 'collapsed' : ''}`}>
      {/* Header */}
      <div className="sidebar-header">
        <div className="brand-title">
          <div className="brand-badge">
            <Footprints size={19} />
          </div>
          <div>
            <h1>Москва Пешком</h1>
            <p>Уличные прогулки · Спутник 3D · 2027</p>
          </div>
        </div>
        <button className="mini-btn" onClick={onCollapse} title="Свернуть панель">
          <PanelLeftClose size={17} />
        </button>
      </div>

      {/* Navigation Tabs */}
      <nav className="sidebar-tabs">
        <button
          className={`tab-btn ${activeTab === 'planner' ? 'active' : ''}`}
          onClick={() => onTabChange('planner')}
        >
          <Route size={16} />
          <span>Маршрут</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'places' ? 'active' : ''}`}
          onClick={() => onTabChange('places')}
        >
          <Compass size={16} />
          <span>Места</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'transit' ? 'active' : ''}`}
          onClick={() => onTabChange('transit')}
        >
          <Bus size={16} />
          <span>Транспорт</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'walks' ? 'active' : ''}`}
          onClick={() => onTabChange('walks')}
        >
          <Sparkles size={16} />
          <span>Прогулки</span>
        </button>
      </nav>

      {/* Tab Contents */}
      <div className="sidebar-body">
        {activeTab === 'planner' && (
          <>
            {/* Universal Search */}
            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                className="search-input"
                placeholder="Поиск места, метро, МЦК или МЦД..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  <X size={14} />
                </button>
              )}
              {searchResults.length > 0 && (
                <div className="search-dropdown">
                  {searchResults.map((res) => (
                    <button
                      key={res.id}
                      className="search-item"
                      onClick={() => {
                        onAddWaypoint({
                          name: res.name,
                          lat: res.lat,
                          lng: res.lng,
                          landmarkId: res.landmark?.id,
                        });
                        onFlyTo(res.lat, res.lng, 15.2);
                        setSearchQuery('');
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <span
                          className="metro-dot"
                          style={{ background: res.color, color: res.color }}
                        />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <strong>{res.name}</strong>
                          <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)' }}>
                            {res.sub}
                          </span>
                        </span>
                      </span>
                      <Plus size={14} color="#fbbf24" style={{ flexShrink: 0 }} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Geolocation & Map Click Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                className="glass-btn glass-btn-cyan"
                onClick={() => onLocateUser(true)}
                disabled={isLocating}
                style={{ fontSize: 12, padding: '8px 10px' }}
              >
                <LocateFixed size={14} />
                {isLocating ? 'Поиск GPS...' : 'Старт от меня'}
              </button>
              <button
                className={`glass-btn ${addByClickMode ? 'glass-btn-primary' : ''}`}
                onClick={onToggleAddByClick}
                style={{ fontSize: 12, padding: '8px 10px' }}
              >
                <MapPin size={14} />
                {addByClickMode ? 'Клик: ВКЛ' : 'Точка на карте'}
              </button>
            </div>

            {userLocation && (
              <div style={{ fontSize: 11.5, color: '#7dd3fc', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
                <span>
                  GPS активен (±{Math.round(userLocation.accuracy)} м)
                </span>
                <button
                  onClick={() => onFlyTo(userLocation.lat, userLocation.lng, 16)}
                  style={{ background: 'none', border: 'none', color: '#bae6fd', cursor: 'pointer', fontSize: 11.5, textDecoration: 'underline' }}
                >
                  Показать меня
                </button>
              </div>
            )}

            {/* Route Summary & Pace */}
            <div className="section-card">
              <div className="section-title">
                <span>Время и путь пешком</span>
                {isRouting && <span style={{ color: '#fbbf24', fontSize: 11 }}>Расчёт...</span>}
              </div>

              {computedRoute ? (
                <>
                  <div className="route-summary-grid">
                    <div className="metric-tile">
                      <div className="metric-label">Время в пути</div>
                      <div className="metric-value tabular-nums">
                        {formatDuration(computedRoute.durationSeconds)}
                      </div>
                    </div>
                    <div className="metric-tile">
                      <div className="metric-label">Дистанция пешком</div>
                      <div className="metric-value cyan tabular-nums">
                        {formatDistance(computedRoute.distanceMeters)}
                      </div>
                    </div>
                  </div>
                  {computedRoute.source === 'fallback' && (
                    <div style={{ fontSize: 11, color: '#fcd34d', marginBottom: 8 }}>
                      * Оценочный расчёт (маршрутизатор OSRM временно недоступен)
                    </div>
                  )}
                </>
              ) : (
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 10, lineHeight: 1.45 }}>
                  Добавьте минимум 2 точки — через поиск, клик по карте, достопримечательности или выберите готовую прогулку.
                </div>
              )}

              {/* Pace selector */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                {(['leisurely', 'normal', 'brisk'] as WalkPace[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => onPaceChange(p)}
                    className={`glass-btn ${pace === p ? 'glass-btn-cyan' : ''}`}
                    style={{
                      padding: '6px 4px',
                      fontSize: 11.5,
                      flexDirection: 'column',
                      gap: 1,
                    }}
                  >
                    <span>{PACE_META[p].label}</span>
                    <span style={{ fontSize: 10, opacity: 0.78 }}>{PACE_META[p].subtitle}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Waypoints List */}
            <div className="section-card">
              <div className="section-title">
                <span>Точки прогулки ({waypoints.length})</span>
                {waypoints.length > 0 && (
                  <div style={{ display: 'flex', gap: 4 }}>
                    {waypoints.length >= 2 && (
                      <button className="mini-btn" onClick={onReverseRoute} title="Развернуть маршрут">
                        <ArrowUpDown size={13} />
                      </button>
                    )}
                    <button className="mini-btn danger" onClick={onClearRoute} title="Очистить маршрут">
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>

              {waypoints.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', padding: '10px 0' }}>
                  Маршрут пока пуст
                </div>
              ) : (
                <div className="waypoint-list">
                  {waypoints.map((wp, idx) => {
                    const leg = computedRoute?.legs[idx];
                    return (
                      <div key={wp.id} className="waypoint-row">
                        <div className="wp-index">{idx + 1}</div>
                        <div
                          className="wp-info"
                          style={{ cursor: 'pointer' }}
                          onClick={() => onFlyTo(wp.lat, wp.lng, 16)}
                        >
                          <div className="wp-name">{wp.name}</div>
                          {leg && (
                            <div className="wp-leg-meta tabular-nums">
                              ↓ {formatDuration(leg.durationSeconds)} · {formatDistance(leg.distanceMeters)} до точки {idx + 2}
                            </div>
                          )}
                        </div>
                        <div className="wp-actions">
                          <button
                            className="mini-btn"
                            title="Панорама улицы"
                            onClick={() =>
                              onInspectPanorama({
                                lat: wp.lat,
                                lng: wp.lng,
                                title: wp.name,
                                subtitle: `Точка #${idx + 1} маршрута`,
                              })
                            }
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            className="mini-btn"
                            disabled={idx === 0}
                            onClick={() => onMoveWaypoint(idx, -1)}
                            title="Выше"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            className="mini-btn"
                            disabled={idx === waypoints.length - 1}
                            onClick={() => onMoveWaypoint(idx, 1)}
                            title="Ниже"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            className="mini-btn danger"
                            onClick={() => onRemoveWaypoint(wp.id)}
                            title="Удалить"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Share / Save / GPX actions */}
              {waypoints.length >= 2 && (
                <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                    <button className="glass-btn" style={{ fontSize: 11.5, padding: '7px 6px' }} onClick={() => setShowSaveInput((v) => !v)}>
                      <Bookmark size={13} /> Сохранить
                    </button>
                    <button className="glass-btn" style={{ fontSize: 11.5, padding: '7px 6px' }} onClick={onShareWalk}>
                      <Share2 size={13} /> Ссылка
                    </button>
                    <button className="glass-btn" style={{ fontSize: 11.5, padding: '7px 6px' }} onClick={onExportGpx}>
                      <Download size={13} /> GPX
                    </button>
                  </div>

                  {showSaveInput && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="search-input"
                        style={{ paddingLeft: 10, fontSize: 12 }}
                        placeholder="Название прогулки..."
                        value={saveName}
                        onChange={(e) => setSaveName(e.target.value)}
                      />
                      <button
                        className="glass-btn glass-btn-primary"
                        style={{ fontSize: 12, padding: '7px 12px' }}
                        onClick={() => {
                          const title = saveName.trim() || `Прогулка (${waypoints.length} т.)`;
                          onSaveCurrentWalk(title);
                          setSaveName('');
                          setShowSaveInput(false);
                        }}
                      >
                        Ок
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Nearest Transit for Start & Finish */}
            {(startTransit || endTransit) && (
              <div className="section-card">
                <div className="section-title">
                  <span>Ближайший транспорт</span>
                  {layers.newYearMode && (
                    <span style={{ color: '#fda4af', fontSize: 10.5 }}>🎄 НГ 24/7</span>
                  )}
                </div>

                {[
                  { label: 'У точки старта', data: startTransit },
                  { label: 'У точки финиша', data: endTransit },
                ].map(
                  (block) =>
                    block.data && (
                      <div key={block.label} style={{ marginBottom: 10 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#fde68a', marginBottom: 5 }}>
                          {block.label}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                          {block.data.metro.slice(0, 2).map((m) => (
                            <div
                              key={`${block.label}-${m.station.lineId}-${m.station.id}`}
                              style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}
                              onClick={() => onFlyTo(m.station.lat, m.station.lng, 15.5)}
                            >
                              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span className="metro-dot" style={{ background: m.station.lineColor, color: m.station.lineColor }} />
                                {m.isMcc ? 'МЦК ' : 'м. '}
                                {m.station.name}
                              </span>
                              <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                                {m.walkMinutes} мин
                              </span>
                            </div>
                          ))}
                          {block.data.mcd.slice(0, 1).map((m) => (
                            <div
                              key={`${block.label}-${m.station.id}`}
                              style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}
                              onClick={() => onFlyTo(m.station.lat, m.station.lng, 15.5)}
                            >
                              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span className="metro-dot" style={{ background: m.station.lineColor, color: m.station.lineColor }} />
                                {m.station.lineId} {m.station.name}
                              </span>
                              <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                                {m.walkMinutes} мин
                              </span>
                            </div>
                          ))}
                          {block.data.nightBuses.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 3 }}>
                              {block.data.nightBuses.slice(0, 5).map((b) => (
                                <button
                                  key={`${block.label}-${b.isNewYearRoute ? 'ny' : 'n'}-${b.ref}`}
                                  className={`bus-badge ${b.isNewYearRoute ? 'festive' : ''}`}
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => onSelectBusRef(b.ref, b.isNewYearRoute)}
                                  title={`${b.routeName} · ост. ${b.stopName} (${b.walkMinutes} мин пешком)`}
                                >
                                  {b.ref} · {b.walkMinutes}м
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                )}
              </div>
            )}

            {/* Saved Walks */}
            {savedWalks.length > 0 && (
              <div className="section-card">
                <div className="section-title">
                  <span>Сохранённые прогулки ({savedWalks.length})</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {savedWalks.map((sw) => (
                    <div
                      key={sw.id}
                      className="waypoint-row"
                      style={{ justifyContent: 'space-between' }}
                    >
                      <div
                        style={{ flex: 1, cursor: 'pointer', minWidth: 0 }}
                        onClick={() => onLoadSavedWalk(sw)}
                      >
                        <div className="wp-name">{sw.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {sw.waypoints.length} точек · {new Date(sw.createdAt).toLocaleDateString('ru-RU')}
                        </div>
                      </div>
                      <button
                        className="mini-btn danger"
                        onClick={() => onDeleteSavedWalk(sw.id)}
                        title="Удалить"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* PLACES TAB */}
        {activeTab === 'places' && (
          <>
            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                className="search-input"
                placeholder="Фильтр достопримечательностей..."
                value={placeFilterText}
                onChange={(e) => setPlaceFilterText(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <button
                className={`glass-chip ${placeCategory === 'all' ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 11.5 }}
                onClick={() => setPlaceCategory('all')}
              >
                Все ({LANDMARKS.length})
              </button>
              {(Object.keys(CATEGORY_META) as LandmarkCategory[]).map((cat) => (
                <button
                  key={cat}
                  className={`glass-chip ${placeCategory === cat ? (cat === 'newyear' ? 'active-festive' : 'active') : ''}`}
                  style={{ padding: '5px 10px', fontSize: 11.5 }}
                  onClick={() => setPlaceCategory(cat)}
                >
                  {CATEGORY_META[cat].emoji} {CATEGORY_META[cat].label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredLandmarks.map((lm) => {
                const cat = CATEGORY_META[lm.category];
                const lmPhotos = getLandmarkPhotos(lm);
                const coverPhoto = lmPhotos[0];
                const distFromUser = userLocation
                  ? haversineMeters(userLocation.lat, userLocation.lng, lm.lat, lm.lng)
                  : null;
                return (
                  <div key={lm.id} className="landmark-card">
                    <div
                      className="landmark-photo"
                      style={{
                        cursor: 'pointer',
                        background: `linear-gradient(135deg, ${cat.color}38, #0c1428 80%)`,
                        height: 118,
                      }}
                      onClick={() => {
                        onSelectLandmark(lm);
                        onFlyTo(lm.lat, lm.lng, 16);
                      }}
                    >
                      {coverPhoto && (
                        <img
                          src={coverPhoto}
                          alt={lm.name}
                          loading="lazy"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      )}
                      <div className="landmark-photo-overlay">
                        <span className="pill-badge" style={{ borderColor: `${cat.color}66`, background: 'rgba(6,11,22,0.78)' }}>
                          {cat.emoji} {cat.label}
                        </span>
                        <div style={{ display: 'flex', gap: 5 }}>
                          {lmPhotos.length > 1 && (
                            <span className="pill-badge" style={{ background: 'rgba(6,11,22,0.78)', color: '#fde68a' }}>
                              📷 {lmPhotos.length}
                            </span>
                          )}
                          {distFromUser !== null && (
                            <span className="pill-badge" style={{ background: 'rgba(6,11,22,0.78)', color: '#7dd3fc' }}>
                              {formatDistance(distFromUser)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="landmark-body">
                      <h4
                        className="landmark-title"
                        style={{ cursor: 'pointer' }}
                        onClick={() => {
                          onSelectLandmark(lm);
                          onFlyTo(lm.lat, lm.lng, 16);
                        }}
                      >
                        {lm.name}
                      </h4>
                      <p className="landmark-desc">{lm.shortDesc}</p>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="glass-btn glass-btn-primary"
                          style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
                          onClick={() =>
                            onAddWaypoint({
                              name: lm.name,
                              lat: lm.lat,
                              lng: lm.lng,
                              landmarkId: lm.id,
                            })
                          }
                        >
                          <Plus size={13} /> В маршрут
                        </button>
                        <button
                          className="glass-btn"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          onClick={() => {
                            onSelectLandmark(lm);
                            onFlyTo(lm.lat, lm.lng, 16);
                          }}
                          title="Подробнее и панорама"
                        >
                          <Eye size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* TRANSIT TAB (METRO + MCC + MCD + NIGHT BUSES + NEW YEAR 2026) */}
        {activeTab === 'transit' && (
          <>
            {/* New Year 2026/27 Mode Card */}
            <div
              className="section-card"
              style={{
                background: layers.newYearMode
                  ? 'linear-gradient(145deg, rgba(136, 19, 55, 0.36), rgba(16, 25, 48, 0.78))'
                  : 'rgba(16, 25, 48, 0.56)',
                borderColor: layers.newYearMode
                  ? 'rgba(251, 113, 133, 0.55)'
                  : 'rgba(186, 216, 255, 0.14)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#ffe4e6' }}>
                    🎄 {NEW_YEAR_2026_INFO.title}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {NEW_YEAR_2026_INFO.subtitle}
                  </div>
                </div>
                <button
                  className={`glass-chip ${layers.newYearMode ? 'active-festive' : ''}`}
                  onClick={() => onToggleLayer('newYearMode')}
                  style={{ padding: '6px 11px', fontSize: 11.5 }}
                >
                  {layers.newYearMode ? 'Включён' : 'Включить'}
                </button>
              </div>

              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'rgba(52, 211, 153, 0.14)',
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                  fontSize: 11.5,
                  color: '#d1fae5',
                  marginBottom: 9,
                  lineHeight: 1.4,
                }}
              >
                🎟️ <strong>{NEW_YEAR_2026_INFO.freeFareWindow}</strong>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {NEW_YEAR_2026_INFO.items.map((it) => (
                  <div
                    key={it.label}
                    style={{
                      padding: '7px 9px',
                      borderRadius: 10,
                      background: 'rgba(7, 13, 28, 0.56)',
                      borderLeft: `3px solid ${it.accent}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
                      <span>{it.label}</span>
                      <span style={{ color: it.accent }}>{it.status}</span>
                    </div>
                    <div style={{ fontSize: 11.2, color: 'var(--text-secondary)', marginTop: 2, lineHeight: 1.38 }}>
                      {it.detail}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                ✨ {NEW_YEAR_2026_INFO.christmasNote}
              </div>

              {/* New Year overnight central routes selector */}
              {newYearRoutes.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#fda4af', marginBottom: 6 }}>
                    Круглосуточные новогодние магистрали центра (нажмите для подсветки):
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {newYearRoutes.map((r) => (
                      <button
                        key={r.id}
                        className={`bus-badge festive ${selectedBusRef === r.ref ? 'active' : ''}`}
                        style={{ cursor: 'pointer' }}
                        onClick={() =>
                          onSelectBusRef(selectedBusRef === r.ref ? null : r.ref, true)
                        }
                        title={r.name || `${r.from} — ${r.to}`}
                      >
                        {r.routeType === 'tram' ? `🚋 ${r.ref}` : r.ref}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* All 18 Night Buses */}
            <div className="section-card">
              <div className="section-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Moon size={13} color="#38bdf8" /> 18 ночных маршрутов (н1–н16, Б)
                </span>
                <button
                  className="mini-btn"
                  onClick={() => onToggleLayer('nightBuses')}
                  style={{ width: 'auto', padding: '0 8px', fontSize: 11 }}
                >
                  {layers.nightBuses ? 'Скрыть' : 'Показать'}
                </button>
              </div>

              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 9, lineHeight: 1.42 }}>
                Все н1–н16 сходятся у <strong>м. «Китай-город»</strong> каждые 30 мин (01:00–05:45). Кольцевые <strong>Б</strong> по Садовому — круглосуточно каждые 15 мин. Остановки <strong>по требованию</strong>.
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>
                {sortedNightBuses.map((item) => {
                  const isActive = selectedBusRef?.toLowerCase() === item.ref.toLowerCase();
                  return (
                    <button
                      key={item.ref}
                      className={`bus-badge ${isActive ? 'active' : ''}`}
                      style={{
                        cursor: 'pointer',
                        borderColor: isActive ? '#fff' : `${item.meta?.color || '#38bdf8'}88`,
                      }}
                      onClick={() =>
                        onSelectBusRef(isActive ? null : item.ref, false)
                      }
                    >
                      {item.ref}
                    </button>
                  );
                })}
                {selectedBusRef && (
                  <button
                    className="mini-btn"
                    style={{ width: 'auto', padding: '0 8px', fontSize: 11 }}
                    onClick={() => onSelectBusRef(null)}
                  >
                    Сбросить
                  </button>
                )}
              </div>

              {activeNightMeta && (
                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: 11,
                    background: 'rgba(56, 189, 248, 0.13)',
                    border: '1px solid rgba(56, 189, 248, 0.42)',
                    fontSize: 12,
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#e0f2fe', marginBottom: 3 }}>
                    {activeNightMeta.title}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: 11.5, marginBottom: 4 }}>
                    {activeNightMeta.note}
                  </div>
                  <div style={{ display: 'flex', gap: 10, fontSize: 11, color: '#7dd3fc' }}>
                    <span>⏱ Интервал: {activeNightMeta.interval}</span>
                    <span>🕐 {activeNightMeta.hours}</span>
                  </div>
                </div>
              )}

              <button
                className="glass-btn"
                style={{ width: '100%', marginTop: 8, fontSize: 12, padding: '7px 10px' }}
                onClick={() => onFlyTo(55.75365, 37.63355, 15.2)}
              >
                <Compass size={13} /> Перейти к хабу «Китай-город»
              </button>
            </div>

            {/* Metro, MCC, MCD Overview */}
            <div className="section-card">
              <div className="section-title">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <TrainFront size={13} color="#fbbf24" /> Метро, МЦК и МЦД (Д1–Д4)
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 10 }}>
                <button
                  className={`glass-btn ${layers.metro ? 'glass-btn-cyan' : ''}`}
                  style={{ flexDirection: 'column', gap: 2, padding: '7px 4px', fontSize: 11.5 }}
                  onClick={() => onToggleLayer('metro')}
                >
                  <strong>Метро</strong>
                  <span style={{ fontSize: 10.5, opacity: 0.8 }}>{totalMetroStations} ст.</span>
                </button>
                <button
                  className={`glass-btn ${layers.mcc ? 'glass-btn-cyan' : ''}`}
                  style={{ flexDirection: 'column', gap: 2, padding: '7px 4px', fontSize: 11.5 }}
                  onClick={() => onToggleLayer('mcc')}
                >
                  <strong>МЦК</strong>
                  <span style={{ fontSize: 10.5, opacity: 0.8 }}>{totalMccStations} ст.</span>
                </button>
                <button
                  className={`glass-btn ${layers.mcd ? 'glass-btn-cyan' : ''}`}
                  style={{ flexDirection: 'column', gap: 2, padding: '7px 4px', fontSize: 11.5 }}
                  onClick={() => onToggleLayer('mcd')}
                >
                  <strong>МЦД 1–4</strong>
                  <span style={{ fontSize: 10.5, opacity: 0.8 }}>{totalMcdStations} ст.</span>
                </button>
              </div>

              {/* Lines legend */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 220, overflowY: 'auto' }}>
                {metroLines.map((line) => (
                  <div
                    key={line.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 11.8,
                      padding: '4px 6px',
                      borderRadius: 8,
                      background: 'rgba(7,13,28,0.45)',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <span className="metro-dot" style={{ background: line.color, color: line.color }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {line.name}
                      </span>
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                      {line.stations.length}
                    </span>
                  </div>
                ))}
                {mcdLines.map((line) => (
                  <div
                    key={line.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 11.8,
                      padding: '4px 6px',
                      borderRadius: 8,
                      background: 'rgba(7,13,28,0.45)',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <span className="metro-dot" style={{ background: line.color, color: line.color, borderRadius: 2 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {line.name}
                      </span>
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                      {line.stations.length}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* CURATED WALKS TAB */}
        {activeTab === 'walks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {CURATED_WALKS.map((walk) => {
              const badgeColor =
                walk.theme === 'newyear'
                  ? '#fb7185'
                  : walk.theme === 'night'
                    ? '#818cf8'
                    : '#fbbf24';
              const badgeText =
                walk.theme === 'newyear'
                  ? '🎄 Новый год 2027'
                  : walk.theme === 'night'
                    ? '🌙 Ночная прогулка'
                    : '🚶 Дневная прогулка';

              return (
                <div key={walk.id} className="section-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span
                      className="pill-badge"
                      style={{
                        borderColor: `${badgeColor}66`,
                        background: `${badgeColor}20`,
                        color: '#fff',
                      }}
                    >
                      {badgeText}
                    </span>
                    <span className="tabular-nums" style={{ fontSize: 11.5, color: '#fde68a', fontWeight: 700 }}>
                      {walk.durationLabel} · {walk.distanceLabel}
                    </span>
                  </div>

                  <h4 style={{ margin: '0 0 5px', fontSize: 14.5, fontWeight: 800 }}>
                    {walk.title}
                  </h4>
                  <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {walk.description}
                  </p>
                  <div
                    style={{
                      fontSize: 11.2,
                      color: '#bae6fd',
                      background: 'rgba(56, 189, 248, 0.1)',
                      border: '1px solid rgba(56, 189, 248, 0.25)',
                      borderRadius: 9,
                      padding: '6px 8px',
                      marginBottom: 9,
                      lineHeight: 1.4,
                    }}
                  >
                    🚇 {walk.transitTip}
                  </div>
                  <button
                    className="glass-btn glass-btn-primary"
                    style={{ width: '100%', padding: '8px 12px', fontSize: 12.5 }}
                    onClick={() => onLoadCuratedWalk(walk)}
                  >
                    <Route size={14} /> Проложить эту прогулку ({walk.waypoints.length} т.)
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
