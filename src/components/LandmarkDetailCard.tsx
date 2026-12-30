import React, { useEffect, useMemo, useState } from 'react';
import {
  Bus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  Images,
  MapPin,
  Maximize2,
  Navigation,
  Plus,
  Sparkles,
  TrainFront,
  X,
} from 'lucide-react';
import type { Landmark, NearestTransitInfo, PanoramaTarget } from '../types/moscow';
import { CATEGORY_META } from '../data/landmarks';
import { getGenericMoscowStreetPhotos, getLandmarkPhotos } from '../data/photoHelper';
import {
  getGoogleStreetViewUrl,
  getMapillaryUrl,
  getYandexPanoramaUrl,
} from '../utils/panorama';
import { formatDistance } from '../utils/geo';

interface LandmarkDetailCardProps {
  landmark: Landmark | null;
  streetPoint: PanoramaTarget | null;
  nearestTransit: NearestTransitInfo | null;
  inRoute: boolean;
  newYearMode: boolean;
  onAddToRoute: (item: { name: string; lat: number; lng: number; landmarkId?: string }) => void;
  onClose: () => void;
}

export const LandmarkDetailCard: React.FC<LandmarkDetailCardProps> = ({
  landmark,
  streetPoint,
  nearestTransit,
  inRoute,
  newYearMode,
  onAddToRoute,
  onClose,
}) => {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const rawPhotos = useMemo(() => {
    if (landmark) return getLandmarkPhotos(landmark);
    if (streetPoint?.photos && streetPoint.photos.length > 0) return streetPoint.photos;
    if (streetPoint) return getGenericMoscowStreetPhotos();
    return [];
  }, [landmark, streetPoint]);

  const photos = useMemo(
    () => rawPhotos.filter((u) => !failedUrls[u]),
    [rawPhotos, failedUrls]
  );

  useEffect(() => {
    setPhotoIdx(0);
    setLightboxOpen(false);
  }, [landmark?.id, streetPoint?.lat, streetPoint?.lng, streetPoint?.title]);

  if (!landmark && !streetPoint) return null;

  const lat = landmark ? landmark.lat : streetPoint!.lat;
  const lng = landmark ? landmark.lng : streetPoint!.lng;
  const title = landmark ? landmark.name : streetPoint!.title;
  const catMeta = landmark ? CATEGORY_META[landmark.category] : null;
  const safeIdx = photos.length > 0 ? photoIdx % photos.length : 0;
  const currentPhoto = photos[safeIdx] || null;

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (photos.length <= 1) return;
    setPhotoIdx((i) => (i + 1) % photos.length);
  };

  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (photos.length <= 1) return;
    setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
  };

  const handleImgError = (url: string) => {
    setFailedUrls((prev) => ({ ...prev, [url]: true }));
  };

  return (
    <>
      <div className="floating-detail-card glass-panel-strong">
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 10,
            marginBottom: 10,
          }}
        >
          <div>
            {catMeta ? (
              <span
                className="pill-badge"
                style={{
                  borderColor: `${catMeta.color}66`,
                  background: `${catMeta.color}22`,
                  color: '#fff',
                  marginBottom: 6,
                }}
              >
                {catMeta.emoji} {catMeta.label}
              </span>
            ) : (
              <span className="pill-badge" style={{ marginBottom: 6, color: '#fde68a', borderColor: 'rgba(251,191,36,0.45)', background: 'rgba(251,191,36,0.14)' }}>
                <Compass size={12} /> {streetPoint?.decorationNote ? 'Украшенная улица' : 'Точка на улице'}
              </span>
            )}
            <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, lineHeight: 1.25 }}>
              {title}
            </h3>
            {streetPoint?.subtitle && !landmark && (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                {streetPoint.subtitle}
              </div>
            )}
          </div>
          <button className="mini-btn" onClick={onClose} title="Закрыть">
            <X size={16} />
          </button>
        </div>

        {/* Photo Gallery Header */}
        {currentPhoto && (
          <div style={{ marginBottom: 12 }}>
            <div
              className="detail-photo-stage"
              onClick={() => setLightboxOpen(true)}
              title="Нажмите, чтобы увеличить фото"
            >
              <img
                src={currentPhoto}
                alt={title}
                onError={() => handleImgError(currentPhoto)}
              />
              <div className="detail-photo-gradient" />

              {photos.length > 1 && (
                <>
                  <button
                    className="photo-nav-btn left"
                    onClick={handlePrevPhoto}
                    aria-label="Предыдущее фото"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    className="photo-nav-btn right"
                    onClick={handleNextPhoto}
                    aria-label="Следующее фото"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}

              <div className="detail-photo-footer">
                <span className="pill-badge" style={{ background: 'rgba(6,11,22,0.72)', fontSize: 10.5 }}>
                  <Images size={11} /> {safeIdx + 1} / {photos.length}
                </span>
                <span className="pill-badge" style={{ background: 'rgba(6,11,22,0.72)', fontSize: 10.5 }}>
                  <Maximize2 size={10} /> Увеличить
                </span>
              </div>
            </div>

            {/* Thumbnail Strip */}
            {photos.length > 1 && (
              <div className="photo-thumb-strip">
                {photos.map((url, idx) => (
                  <button
                    key={url}
                    className={`photo-thumb-btn ${idx === safeIdx ? 'active' : ''}`}
                    onClick={() => setPhotoIdx(idx)}
                  >
                    <img
                      src={url}
                      alt={`${title} — фото ${idx + 1}`}
                      onError={() => handleImgError(url)}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Description & Festive Decoration Info */}
        {landmark ? (
          <>
            <p style={{ margin: '0 0 10px', fontSize: 12.8, lineHeight: 1.5, color: 'var(--text-secondary)' }}>
              {landmark.description}
            </p>

            {landmark.newYearHighlight && (
              <div
                style={{
                  padding: '8px 11px',
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, rgba(251,113,133,0.18), rgba(251,191,36,0.14))',
                  border: '1px solid rgba(251,113,133,0.38)',
                  fontSize: 12,
                  color: '#ffe4e6',
                  marginBottom: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                }}
              >
                <Sparkles size={15} style={{ flexShrink: 0, color: '#fda4af' }} />
                <span>
                  <strong>Украшение к Новому году 2027:</strong> {landmark.newYearHighlight}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Clock size={13} color="#fbbf24" />
                <span>{landmark.hours}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <TrainFront size={13} color="#34d399" />
                <span>Метро: {landmark.nearestMetro}</span>
              </div>
              {landmark.nightBus && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Bus size={13} color="#38bdf8" />
                  <span>Ночью: {landmark.nightBus}</span>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {streetPoint?.description && (
              <p style={{ margin: '0 0 10px', fontSize: 12.6, lineHeight: 1.48, color: 'var(--text-secondary)' }}>
                {streetPoint.description}
              </p>
            )}
            {streetPoint?.decorationNote && (
              <div
                style={{
                  padding: '8px 11px',
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, rgba(251,191,36,0.16), rgba(251,113,133,0.16))',
                  border: '1px solid rgba(251,191,36,0.38)',
                  fontSize: 12,
                  color: '#fef3c7',
                  marginBottom: 11,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 7,
                  lineHeight: 1.4,
                }}
              >
                <Sparkles size={15} style={{ flexShrink: 0, color: '#fbbf24', marginTop: 1 }} />
                <span>
                  <strong>Иллюминация и украшения:</strong> {streetPoint.decorationNote}
                </span>
              </div>
            )}
          </>
        )}

        {/* Calculated Nearest Transit */}
        {nearestTransit && (nearestTransit.metro.length > 0 || nearestTransit.nightBuses.length > 0) && (
          <div
            style={{
              padding: '10px 11px',
              borderRadius: 13,
              background: 'rgba(7, 13, 28, 0.65)',
              border: '1px solid rgba(186, 216, 255, 0.12)',
              marginBottom: 12,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 7 }}>
              Ближайший транспорт пешком
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
              {nearestTransit.metro.slice(0, 2).map((m) => (
                <div key={`${m.station.lineId}-${m.station.id}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span className="metro-dot" style={{ background: m.station.lineColor, color: m.station.lineColor }} />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.isMcc ? 'МЦК ' : 'м. '}
                      {m.station.name}
                    </span>
                  </span>
                  <span className="tabular-nums" style={{ color: '#fde68a', fontWeight: 600, flexShrink: 0 }}>
                    {m.walkMinutes} мин ({formatDistance(m.distanceMeters)})
                  </span>
                </div>
              ))}
              {nearestTransit.mcd.slice(0, 1).map((m) => (
                <div key={m.station.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    <span className="metro-dot" style={{ background: m.station.lineColor, color: m.station.lineColor }} />
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.station.lineId} {m.station.name}
                    </span>
                  </span>
                  <span className="tabular-nums" style={{ color: '#fcd34d', fontWeight: 600, flexShrink: 0 }}>
                    {m.walkMinutes} мин
                  </span>
                </div>
              ))}
              {nearestTransit.nightBuses.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4 }}>
                  {nearestTransit.nightBuses.slice(0, 4).map((b) => (
                    <span
                      key={`${b.isNewYearRoute ? 'ny' : 'n'}-${b.ref}`}
                      className={`bus-badge ${b.isNewYearRoute ? 'festive' : ''}`}
                      title={`${b.routeName} — ост. ${b.stopName} (${b.walkMinutes} мин)`}
                    >
                      {b.ref} · {b.walkMinutes}м
                    </span>
                  ))}
                </div>
              )}
            </div>
            {newYearMode && (
              <div style={{ marginTop: 7, fontSize: 11, color: '#fda4af' }}>
                🎄 Новогодняя ночь: метро и МЦК 24/7, МЦД до 03:00 (бесплатно 20:00–06:00)
              </div>
            )}
          </div>
        )}

        {/* Street Panoramas Section */}
        <div
          style={{
            padding: '10px 11px',
            borderRadius: 13,
            background: 'rgba(14, 24, 48, 0.58)',
            border: '1px solid rgba(56, 189, 248, 0.2)',
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 700, color: '#bae6fd', marginBottom: 8 }}>
            <Eye size={14} /> Панорама улицы на 360°
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
            <a
              href={getYandexPanoramaUrl(lat, lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn glass-btn-cyan"
              style={{ textDecoration: 'none', fontSize: 12, padding: '8px 10px' }}
            >
              <Navigation size={13} /> Яндекс <ExternalLink size={11} />
            </a>
            <a
              href={getGoogleStreetViewUrl(lat, lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-btn"
              style={{ textDecoration: 'none', fontSize: 12, padding: '8px 10px' }}
            >
              <MapPin size={13} /> Street View <ExternalLink size={11} />
            </a>
          </div>
          <a
            href={getMapillaryUrl(lat, lng)}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              marginTop: 7,
              fontSize: 11,
              color: 'var(--text-muted)',
              textDecoration: 'none',
            }}
          >
            Открыть фото улиц в Mapillary <ExternalLink size={10} />
          </a>
        </div>

        {/* Primary Add to Route CTA */}
        <button
          className={`glass-btn ${inRoute ? '' : 'glass-btn-primary'}`}
          style={{ width: '100%' }}
          onClick={() =>
            onAddToRoute({
              name: title,
              lat,
              lng,
              landmarkId: landmark?.id,
            })
          }
        >
          {inRoute ? (
            <>
              <Check size={16} /> Добавить ещё раз в маршрут
            </>
          ) : (
            <>
              <Plus size={16} /> Добавить в прогулку
            </>
          )}
        </button>
      </div>

      {/* Fullscreen Photo Lightbox */}
      {lightboxOpen && currentPhoto && (
        <div className="photo-lightbox" onClick={() => setLightboxOpen(false)}>
          <div className="photo-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button
              className="glass-icon-btn"
              style={{ position: 'absolute', top: 14, right: 14, zIndex: 5 }}
              onClick={() => setLightboxOpen(false)}
            >
              <X size={18} />
            </button>
            <img src={currentPhoto} alt={title} />
            {photos.length > 1 && (
              <>
                <button className="photo-nav-btn left large" onClick={handlePrevPhoto}>
                  <ChevronLeft size={22} />
                </button>
                <button className="photo-nav-btn right large" onClick={handleNextPhoto}>
                  <ChevronRight size={22} />
                </button>
              </>
            )}
            <div className="photo-lightbox-caption glass-panel">
              <strong>{title}</strong>
              {photos.length > 1 && (
                <span style={{ color: 'var(--text-secondary)', marginLeft: 10 }}>
                  {safeIdx + 1} / {photos.length}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
