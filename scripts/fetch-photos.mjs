import fs from 'node:fs/promises';
import path from 'node:path';

const PUBLIC_PHOTOS_DIR = path.resolve(import.meta.dirname, '..', 'public', 'photos');
const MANIFEST_OUT = path.resolve(import.meta.dirname, '..', 'src', 'data', 'generated', 'photos.json');

const USER_AGENT = 'MoscowWalkPlanner/1.0 (https://localhost; educational project)';

// Map each landmark ID & decorated street key to Russian Wikipedia page titles and/or Wikimedia Commons searches (preferring winter/night/festive photos where appropriate!)
const PHOTO_TARGETS = [
  // Landmarks (43)
  { id: 'red-square', wiki: 'Красная площадь', commons: ['Red Square Moscow winter night lights', 'Red Square winter GUM Moscow'] },
  { id: 'gum-rink', wiki: 'ГУМ', commons: ['GUM Moscow winter night', 'ГУМ каток Красная площадь зима'] },
  { id: 'st-basil', wiki: 'Храм Василия Блаженного', commons: ['Saint Basil Cathedral Moscow night winter', 'Saint Basil Cathedral Moscow'] },
  { id: 'zaryadye', wiki: 'Зарядье (парк)', commons: ['Zaryadye Park Floating Bridge Moscow night', 'Zaryadye Park Moscow'] },
  { id: 'manege-square', wiki: 'Манежная площадь (Москва)', commons: ['Manezhnaya Square Moscow winter lights', 'Манежная площадь Новый год Москва'] },
  { id: 'nikolskaya', wiki: 'Никольская улица (Москва)', commons: ['Nikolskaya Street Moscow night lights', 'Никольская улица Москва ночь гирлянды'] },
  { id: 'bolshoi-theatre', wiki: 'Большой театр', commons: ['Bolshoi Theatre Moscow night winter', 'Bolshoi Theatre Moscow'] },
  { id: 'kuznetsky-most', wiki: 'Улица Кузнецкий Мост', commons: ['Kuznetsky Most Street Moscow winter lights', 'Кузнецкий Мост Москва вечер'] },
  { id: 'kamergersky', wiki: 'Камергерский переулок', commons: ['Kamergersky Lane Moscow winter night', 'Камергерский переулок Москва'] },
  { id: 'stoleshnikov', wiki: 'Столешников переулок', commons: ['Stoleshnikov Lane Moscow winter lights', 'Столешников переулок Москва'] },
  { id: 'old-arbat', wiki: 'Арбат', commons: ['Arbat Street Moscow evening lights', 'Старый Арбат Москва'] },
  { id: 'christ-saviour', wiki: 'Храм Христа Спасителя', commons: ['Cathedral of Christ the Saviour Patriarshy Bridge night', 'Храм Христа Спасителя Москва'] },
  { id: 'ges-2', wiki: 'ГЭС-2 (Москва)', commons: ['GES-2 Moscow', 'ГЭС-2 Болотная набережная'] },
  { id: 'tretyakov', wiki: 'Третьяковская галерея', commons: ['Tretyakov Gallery Lavrushinsky Moscow', 'Третьяковская галерея фасад'] },
  { id: 'pyatnitskaya', wiki: 'Пятницкая улица', commons: ['Pyatnitskaya Street Moscow evening', 'Пятницкая улица Москва'] },
  { id: 'krymskaya-emb', wiki: 'Крымская набережная', commons: ['Krymskaya Embankment Moscow', 'Крымская набережная Музеон'] },
  { id: 'gorky-park', wiki: 'Центральный парк культуры и отдыха имени М. Горького (Москва)', commons: ['Gorky Park Moscow winter skating rink', 'Парк Горького Москва зима'] },
  { id: 'neskuchny', wiki: 'Нескучный сад', commons: ['Neskuchny Garden Moscow winter', 'Нескучный сад Москва'] },
  { id: 'vorobyovy-gory', wiki: 'Воробьёвы горы (Москва)', commons: ['Sparrow Hills Moscow night view', 'Воробьёвы горы смотровая Москва'] },
  { id: 'msu-main', wiki: 'Главное здание МГУ', commons: ['Moscow State University main building night', 'Главное здание МГУ'] },
  { id: 'novodevichy', wiki: 'Новодевичий монастырь', commons: ['Novodevichy Convent Moscow winter', 'Новодевичий монастырь'] },
  { id: 'patriarch-ponds', wiki: 'Патриаршие пруды', commons: ['Patriarch Ponds Moscow winter evening', 'Патриаршие пруды Москва'] },
  { id: 'tverskaya-pushkin', wiki: 'Тверской бульвар', commons: ['Tverskoy Boulevard Moscow winter lights tunnel', 'Тверской бульвар Новый год'] },
  { id: 'chistye-prudy', wiki: 'Чистые пруды', commons: ['Chistye Prudy Moscow winter', 'Чистые пруды Москва'] },
  { id: 'khitrovka', wiki: 'Хитровская площадь', commons: ['Khitrovskaya Square Moscow', 'Ивановская горка Москва'] },
  { id: 'kitay-gorod-hub', wiki: 'Славянская площадь (Москва)', commons: ['Slavyanskaya Square Moscow night', 'Китай-город Славянская площадь'] },
  { id: 'cdm-lubyanka', wiki: 'Центральный детский магазин на Лубянке', commons: ['Central Childrens Store Lubyanka Moscow', 'ЦДМ на Лубянке'] },
  { id: 'kotelnicheskaya', wiki: 'Жилой дом на Котельнической набережной', commons: ['Kotelnicheskaya Embankment Building night', 'Высотка на Котельнической набережной'] },
  { id: 'hermitage-garden', wiki: 'Сад «Эрмитаж» (Москва)', commons: ['Hermitage Garden Moscow winter', 'Сад Эрмитаж Москва'] },
  { id: 'vdnh-arch', wiki: 'ВДНХ', commons: ['VDNKh Moscow main entrance winter night', 'ВДНХ каток зима'] },
  { id: 'ostankino-tower', wiki: 'Останкинская телебашня', commons: ['Ostankino Tower Moscow night', 'Останкинская телебашня'] },
  { id: 'moscow-city', wiki: 'Московский международный деловой центр', commons: ['Moscow City skyscrapers night river', 'Москва-Сити ночь'] },
  { id: 'poklonnaya-gora', wiki: 'Парк Победы (Москва)', commons: ['Victory Park Poklonnaya Hill Moscow winter', 'Поклонная гора Москва'] },
  { id: 'pushkin-museum', wiki: 'Государственный музей изобразительных искусств имени А. С. Пушкина', commons: ['Pushkin Museum Moscow facade', 'ГМИИ им Пушкина Москва'] },
  { id: 'bolshaya-dmitrovka', wiki: 'Большая Дмитровка', commons: ['Bolshaya Dmitrovka Moscow', 'Большая Дмитровка'] },
  { id: 'myasnitskaya', wiki: 'Чайный дом Перлова', commons: ['Perlov Tea House Moscow', 'Мясницкая улица Москва'] },
  { id: 'ran-viewpoint', wiki: 'Здание Президиума РАН', commons: ['Russian Academy of Sciences building Moscow', 'Президиум РАН Москва'] },
  { id: 'aptekarsky-ogorod', wiki: 'Аптекарский огород', commons: ['Aptekarsky Ogorod Moscow', 'Аптекарский огород МГУ'] },
  { id: 'sokolniki', wiki: 'Сокольники (парк)', commons: ['Sokolniki Park Moscow winter', 'Парк Сокольники Москва'] },
  { id: 'tsaritsyno', wiki: 'Царицыно (музей-заповедник)', commons: ['Tsaritsyno Palace Moscow winter night', 'Царицыно дворец Москва'] },
  { id: 'kolomenskoye', wiki: 'Коломенское', commons: ['Kolomenskoye Moscow winter', 'Коломенское церковь Вознесения'] },
  { id: 'shkolnaya-st', wiki: 'Школьная улица (Москва)', commons: ['Shkolnaya Street Moscow', 'Школьная улица Москва'] },
  { id: 'north-river-terminal', wiki: 'Северный речной вокзал', commons: ['Northern River Terminal Moscow night', 'Северный речной вокзал Москва'] },

  // Extra festive & decorated Moscow streets (for street-click cards & gallery!)
  { id: 'street-tretyakovsky', wiki: 'Третьяковский проезд', commons: ['Tretyakovsky Proezd Moscow winter lights', 'Третьяковский проезд Москва'] },
  { id: 'street-vetoshny', wiki: 'Ветошный переулок', commons: ['Vetoshny Lane Moscow', 'Ветошный переулок Москва'] },
  { id: 'street-klimentovsky', wiki: 'Климентовский переулок', commons: ['Klimentovsky Lane Moscow', 'Климентовский переулок Москва'] },
  { id: 'street-lavrushinsky', wiki: 'Лаврушинский переулок', commons: ['Lavrushinsky Lane Moscow', 'Лаврушинский переулок Москва'] },
  { id: 'street-tverskaya-festive', wiki: 'Тверская улица', commons: ['Tverskaya Street Moscow New Year lights', 'Тверская улица Новый год огни'] },
  { id: 'street-boulevard-ring', wiki: 'Бульварное кольцо', commons: ['Moscow Boulevard Ring winter lights', 'Бульварное кольцо зима огни'] },
  { id: 'street-kosmonavtov', wiki: 'Покорителям космоса', commons: ['Monument to the Conquerors of Space Moscow', 'Монумент Покорителям космоса'] },
  { id: 'street-khodynsky', wiki: 'Ходынское поле (парк)', commons: ['Khodynskoye Pole Park Moscow', 'Парк Ходынское поле Москва'] },
  { id: 'street-moscow-winter-generic', wiki: 'Путешествие в Рождество', commons: ['Journey to Christmas Moscow lights', 'Новогодняя Москва огни улица'] },
];

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (res.status === 429 || res.status === 503) {
      const wait = 2500 * (attempt + 1);
      await delay(wait);
      continue;
    }
    return res;
  }
  throw new Error('Rate limited after retries');
}

async function fetchJson(url) {
  const res = await fetchWithRetry(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function isGoodPhotoTitle(title) {
  const lower = title.toLowerCase();
  if (!/\.(jpe?g|png|webp)$/.test(lower)) return false;
  if (/(map|plan|logo|coat|flag|seal|emblem|scheme|diagram|stamp|coin|metro_line|icon|portrait|plaque|memorial_sign|ticket)/i.test(lower)) {
    return false;
  }
  return true;
}

async function getRuWikiThumb(pageTitle) {
  try {
    const url =
      `https://ru.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=720&titles=${encodeURIComponent(pageTitle)}`;
    const data = await fetchJson(url);
    const pages = Object.values(data.query?.pages || {});
    for (const p of pages) {
      if (p.thumbnail?.source && p.thumbnail.width >= 300) {
        const src = p.thumbnail.source;
        if (!/\.svg\.png$/i.test(src) && !/(flag|coat|map|logo)/i.test(src)) {
          return src;
        }
      }
    }
  } catch {
    // ignore
  }
  return null;
}

async function searchCommonsThumbs(query, limit = 4) {
  try {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${limit + 4}&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=760`;
    const data = await fetchJson(url);
    const pages = Object.values(data.query?.pages || {});
    const urls = [];
    for (const p of pages) {
      if (!isGoodPhotoTitle(p.title || '')) continue;
      const info = p.imageinfo?.[0];
      if (!info) continue;
      if (info.mime !== 'image/jpeg' && info.mime !== 'image/webp' && info.mime !== 'image/png') continue;
      if ((info.width || 0) < 500 || (info.height || 0) < 320) continue;
      // Prefer landscape / near-landscape photos for cards
      const ratio = info.width / info.height;
      if (ratio < 0.7 || ratio > 2.6) continue;
      const thumb = info.thumburl || info.url;
      if (thumb) urls.push(thumb);
      if (urls.length >= limit) break;
    }
    return urls;
  } catch {
    return [];
  }
}

async function downloadImage(url, destPath) {
  const res = await fetchWithRetry(url);
  if (!res.ok) throw new Error(`Download HTTP ${res.status}`);
  const ct = res.headers.get('content-type') || '';
  if (!ct.startsWith('image/')) throw new Error(`Non-image content-type ${ct}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8000) throw new Error(`Image too small (${buf.length} bytes)`);
  await fs.writeFile(destPath, buf);
  return buf.length;
}

async function processTarget(target) {
  const collected = [];
  const seenUrls = new Set();

  // 1. Try Commons winter/festive search first for decorated streets & newyear places, or second for gallery
  const preferCommonsFirst =
    target.id.startsWith('street-') ||
    ['nikolskaya', 'gum-rink', 'manege-square', 'tverskaya-pushkin', 'kuznetsky-most', 'kamergersky', 'stoleshnikov', 'old-arbat', 'gorky-park', 'vdnh-arch', 'zaryadye', 'moscow-city'].includes(target.id);

  const candidates = [];

  if (preferCommonsFirst) {
    for (const q of target.commons) {
      const found = await searchCommonsThumbs(q, 3);
      for (const u of found) {
        if (!seenUrls.has(u)) {
          seenUrls.add(u);
          candidates.push(u);
        }
      }
      if (candidates.length >= 3) break;
    }
    const wikiUrl = await getRuWikiThumb(target.wiki);
    if (wikiUrl && !seenUrls.has(wikiUrl)) {
      seenUrls.add(wikiUrl);
      candidates.push(wikiUrl);
    }
  } else {
    const wikiUrl = await getRuWikiThumb(target.wiki);
    if (wikiUrl && !seenUrls.has(wikiUrl)) {
      seenUrls.add(wikiUrl);
      candidates.push(wikiUrl);
    }
    for (const q of target.commons) {
      const found = await searchCommonsThumbs(q, 2);
      for (const u of found) {
        if (!seenUrls.has(u)) {
          seenUrls.add(u);
          candidates.push(u);
        }
      }
      if (candidates.length >= 3) break;
    }
  }

  // Download up to 2 photos per item (main + festive/second angle)
  let savedIdx = 0;
  for (const imgUrl of candidates) {
    if (savedIdx >= 2) break;
    const filename = savedIdx === 0 ? `${target.id}.jpg` : `${target.id}-2.jpg`;
    const destPath = path.join(PUBLIC_PHOTOS_DIR, filename);
    try {
      await downloadImage(imgUrl, destPath);
      collected.push(`./photos/${filename}`);
      savedIdx++;
    } catch {
      // try next candidate
    }
  }

  console.log(`[Photo] ${target.id}: ${collected.length} saved (${collected.join(', ')})`);
  return [target.id, collected];
}

async function main() {
  await fs.mkdir(PUBLIC_PHOTOS_DIR, { recursive: true });
  await fs.mkdir(path.dirname(MANIFEST_OUT), { recursive: true });

  let existingManifest = {};
  try {
    existingManifest = JSON.parse(await fs.readFile(MANIFEST_OUT, 'utf8'));
  } catch {
    existingManifest = {};
  }

  const manifest = { ...existingManifest };
  // Resume politely one-by-one to avoid Wikimedia 429 rate limits
  for (const target of PHOTO_TARGETS) {
    const existing = manifest[target.id] || [];
    let hasOnDisk = false;
    if (existing.length > 0) {
      try {
        const firstFile = path.join(PUBLIC_PHOTOS_DIR, path.basename(existing[0]));
        const st = await fs.stat(firstFile);
        if (st.size > 8000) hasOnDisk = true;
      } catch {
        hasOnDisk = false;
      }
    }
    if (hasOnDisk) {
      continue;
    }

    const [id, paths] = await processTarget(target);
    manifest[id] = paths;
    await fs.writeFile(MANIFEST_OUT, JSON.stringify(manifest, null, 2), 'utf8');
    await delay(1100);
  }

  const totalFiles = Object.values(manifest).reduce((s, a) => s + a.length, 0);
  const missing = Object.entries(manifest).filter(([, a]) => a.length === 0).map(([k]) => k);
  console.log(`\nDONE! Saved ${totalFiles} verified local photos for ${Object.keys(manifest).length} places/streets.`);
  if (missing.length > 0) {
    console.log('Missing:', missing.join(', '));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
