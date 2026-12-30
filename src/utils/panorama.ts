export function getYandexPanoramaUrl(lat: number, lng: number): string {
  const latF = lat.toFixed(6);
  const lngF = lng.toFixed(6);
  return `https://yandex.ru/maps/213/moscow/?ll=${lngF}%2C${latF}&z=17&l=stv%2Csta&panorama%5Bpoint%5D=${lngF}%2C${latF}`;
}

export function getGoogleStreetViewUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function getMapillaryUrl(lat: number, lng: number): string {
  return `https://www.mapillary.com/app/?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}&z=17`;
}

export function getYandexMapsPlaceUrl(lat: number, lng: number): string {
  return `https://yandex.ru/maps/213/moscow/?pt=${lng.toFixed(6)},${lat.toFixed(6)}&z=17&l=sat,skl`;
}
