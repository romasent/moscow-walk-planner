import fs from 'node:fs/promises';
import path from 'node:path';

const PUBLIC_PHOTOS_DIR = path.resolve(import.meta.dirname, '..', 'public', 'photos');
const MANIFEST_PATH = path.resolve(import.meta.dirname, '..', 'src', 'data', 'generated', 'photos.json');
const USER_AGENT = 'MoscowWalkPlanner/1.0 (https://moscow-walk-planner.vercel.app; educational)';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, retries = 3) {
  for (let i = 0; i <= retries; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.status === 429 || res.status === 503) {
        await delay(2600 * (i + 1));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      if (i === retries) throw err;
      await delay(1200);
    }
  }
  throw new Error('Failed after retries');
}

function isGoodPhotoTitle(title) {
  const lower = title.toLowerCase();
  if (!/\.(jpe?g|png|webp)$/.test(lower)) return false;
  if (/(map|plan|logo|coat|flag|seal|emblem|scheme|diagram|stamp|coin|metro_line|icon|portrait|plaque|ticket|drawing|sketch|gravure|engraving|190\d|191\d|189\d)/i.test(lower)) {
    return false;
  }
  return true;
}

async function searchCommons(query, limit = 4) {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${limit + 5}&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=800`;
    const res = await fetchWithRetry(url);
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});
    const urls = [];
    for (const p of pages) {
      if (!isGoodPhotoTitle(p.title || '')) continue;
      const info = p.imageinfo?.[0];
      if (!info) continue;
      if (!['image/jpeg', 'image/webp', 'image/png'].includes(info.mime)) continue;
      if ((info.width || 0) < 520 || (info.height || 0) < 320) continue;
      const ratio = info.width / info.height;
      if (ratio < 0.75 || ratio > 2.5) continue;
      const thumb = info.thumburl || info.url;
      if (thumb) urls.push(thumb);
      if (urls.length >= limit) break;
    }
    return urls;
  } catch {
    return [];
  }
}

async function getRuWikiThumb(pageTitle) {
  try {
    const url = `https://ru.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=800&titles=${encodeURIComponent(pageTitle)}`;
    const res = await fetchWithRetry(url);
    if (!res.ok) return null;
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});
    for (const p of pages) {
      if (p.thumbnail?.source && p.thumbnail.width >= 360) {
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

async function downloadImage(url, destPath) {
  const res = await fetchWithRetry(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = res.headers.get('content-type') || '';
  if (!ct.startsWith('image/')) throw new Error(`Non-image ${ct}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 14000) throw new Error(`Too small (${buf.length})`);
  await fs.writeFile(destPath, buf);
  return buf.length;
}

// 1) Festive / winter evening upgrades for existing pedestrian streets (prepended as FIRST photo!)
const FESTIVE_UPGRADES = [
  { id: 'kuznetsky-most', file: 'kuznetsky-most-festive.jpg', queries: ['Kuznetsky Most Christmas Moscow', 'Кузнецкий мост Новый год Москва', 'Kuznetsky Most night Moscow'] },
  { id: 'stoleshnikov', file: 'stoleshnikov-festive.jpg', queries: ['Stoleshnikov Lane Christmas Moscow', 'Столешников переулок Новый год', 'Stoleshnikov night Moscow'] },
  { id: 'kamergersky', file: 'kamergersky-festive.jpg', queries: ['Kamergersky Christmas Moscow', 'Камергерский переулок Новый год', 'Kamergersky Lane lights Moscow'] },
  { id: 'old-arbat', file: 'old-arbat-festive.jpg', queries: ['Arbat Street night Moscow', 'Старый Арбат вечер огни Москва', 'Arbat winter Moscow'] },
  { id: 'pyatnitskaya', file: 'pyatnitskaya-festive.jpg', queries: ['Pyatnitskaya Street evening Moscow', 'Пятницкая улица вечер Москва', 'Pyatnitskaya Street winter'] },
  { id: 'bolshaya-dmitrovka', file: 'bolshaya-dmitrovka-festive.jpg', queries: ['Bolshaya Dmitrovka night Moscow', 'Большая Дмитровка Новый год', 'Bolshaya Dmitrovka lights'] },
  { id: 'manege-square', file: 'manege-square-festive.jpg', queries: ['Manezhnaya Square Christmas Moscow', 'Манежная площадь Новый год Москва', 'Manezhnaya Square New Year lights'] },
  { id: 'red-square', file: 'red-square-festive.jpg', queries: ['Red Square Christmas market Moscow night', 'Красная площадь Новый год Москва', 'GUM Red Square winter night'] },
  { id: 'gum-rink', file: 'gum-rink-festive.jpg', queries: ['GUM skating rink Moscow night', 'ГУМ каток Новый год Москва', 'GUM Moscow Christmas lights'] },
  { id: 'bolshoi-theatre', file: 'bolshoi-theatre-festive.jpg', queries: ['Bolshoi Theatre winter night Moscow', 'Большой театр Новый год Москва', 'Teatralnaya Square Christmas Moscow'] },
];

// 2) Brand-new 100% outdoor walking locations & decorated 2027 streets
const NEW_OUTDOOR_TARGETS = [
  { id: 'tverskaya-square', wiki: 'Тверская площадь', queries: ['Tverskaya Square Moscow Christmas arch', 'Тверская площадь Новый год Москва', 'Tverskaya Square Moscow'] },
  { id: 'revolution-square', wiki: 'Площадь Революции (Москва)', queries: ['Revolution Square Moscow Christmas fair', 'Площадь Революции Новый год Москва', 'Площадь Революции Москва'] },
  { id: 'lubyanka-square', wiki: 'Лубянская площадь', queries: ['Lubyanka Square Moscow New Year tree', 'Лубянская площадь Новый год Москва', 'Лубянская площадь Москва'] },
  { id: 'gogolevsky-blvd', wiki: 'Гоголевский бульвар', queries: ['Gogolevsky Boulevard Moscow winter lights', 'Гоголевский бульвар Москва зима', 'Гоголевский бульвар'] },
  { id: 'nikitsky-blvd', wiki: 'Никитский бульвар', queries: ['Nikitsky Boulevard Moscow winter lights', 'Никитский бульвар Москва', 'Никитский бульвар зима'] },
  { id: 'new-arbat', wiki: 'Улица Новый Арбат', queries: ['New Arbat Moscow New Year lights', 'Новый Арбат Новый год Москва', 'New Arbat night Moscow'] },
  { id: 'tsvetnoy-blvd', wiki: 'Цветной бульвар', queries: ['Tsvetnoy Boulevard Moscow winter lights', 'Цветной бульвар Новый год Москва', 'Цветной бульвар Москва'] },
  { id: 'triumfalnaya-sq', wiki: 'Триумфальная площадь', queries: ['Triumfalnaya Square Moscow winter', 'Триумфальная площадь Москва вечер', 'Триумфальная площадь'] },
  { id: 'sklif-square', wiki: 'Большая Сухаревская площадь', queries: ['Sklifosovsky Institute Moscow evening', 'Странноприимный дом Шереметева Москва', 'Большая Сухаревская площадь'] },
  { id: 'leninka-square', wiki: 'Российская государственная библиотека', queries: ['Russian State Library Moscow winter evening', 'Памятник Достоевскому РГБ Москва', 'Воздвиженка РГБ Москва'] },
  { id: 'rozhdestvenka', wiki: 'Улица Рождественка', queries: ['Rozhdestvenka Street Moscow winter', 'Улица Рождественка Москва', 'Рождественка Москва вечер'] },
  { id: 'petrovka-st', wiki: 'Улица Петровка', queries: ['Petrovka Street Moscow lights', 'Петровский пассаж Москва вечер', 'Улица Петровка Москва'] },
  { id: 'tretyakovsky-proezd', wiki: 'Третьяковский проезд', queries: ['Tretyakovsky Proezd Moscow winter', 'Третьяковский проезд Новый год', 'Третьяковский проезд'] },
  { id: 'pokrovka-st', wiki: 'Улица Покровка', queries: ['Pokrovka Street Moscow evening', 'Улица Покровка Москва', 'Маросейка Москва'] },
  { id: 'pokrovsky-blvd', wiki: 'Покровский бульвар', queries: ['Pokrovsky Boulevard Moscow winter', 'Покровский бульвар Москва', 'Яузский бульвар Москва'] },
  { id: 'bersenevskaya-emb', wiki: 'Берсеневская набережная', queries: ['Bersenevskaya Embankment Moscow night', 'Красный Октябрь Москва набережная ночь', 'Берсеневская набережная'] },
  { id: 'sofiyskaya-emb', wiki: 'Софийская набережная', queries: ['Sofiyskaya Embankment Kremlin night', 'Софийская набережная вид на Кремль ночь', 'Софийская набережная'] },
  { id: 'andreevsky-bridge', wiki: 'Пушкинский мост', queries: ['Pushkinsky Bridge Moscow night', 'Андреевский пешеходный мост Москва', 'Пушкинский мост Парк Горького'] },
  { id: 'bauman-garden', wiki: 'Сад имени Баумана', queries: ['Bauman Garden Moscow winter', 'Сад имени Баумана Москва', 'Сад Баумана грот'] },
  { id: 'rostokino-bears', wiki: 'Ростокинский акведук', queries: ['Rostokino Aqueduct polar bears winter', 'Ростокинский акведук Новый год медведи', 'Ростокинский акведук зима'] },
  { id: 'khodynskoye-pole', wiki: 'Ходынское поле (парк)', queries: ['Khodynskoye Pole Park Moscow evening', 'Парк Ходынское поле Москва', 'Ходынское поле парк'] },
  { id: 'zabelina-st', wiki: 'Улица Забелина', queries: ['Zabelina Street Moscow', 'Улица Забелина Москва', 'Ивановский монастырь Москва'] },
  { id: 'bolshaya-nikitskaya', wiki: 'Большая Никитская улица', queries: ['Bolshaya Nikitskaya Street Moscow evening', 'Большая Никитская улица Москва'] },
  { id: 'bolotnaya-luzhkov', wiki: 'Лужков мост', queries: ['Luzhkov Bridge Moscow evening', 'Болотная площадь Москва вечер', 'Лужков мост Москва'] },
  { id: 'malaya-bronnaya', wiki: 'Малая Бронная улица', queries: ['Malaya Bronnaya Street Moscow', 'Малая Бронная улица Москва вечер'] },
  { id: 'prechistenka-st', wiki: 'Улица Пречистенка', queries: ['Prechistenka Street Moscow winter', 'Улица Пречистенка Москва'] },
];

async function main() {
  await fs.mkdir(PUBLIC_PHOTOS_DIR, { recursive: true });
  let manifest = {};
  try {
    manifest = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  } catch {
    manifest = {};
  }

  console.log('=== Phase 1: Festive evening/winter street upgrades ===');
  for (const item of FESTIVE_UPGRADES) {
    const dest = path.join(PUBLIC_PHOTOS_DIR, item.file);
    const relPath = `./photos/${item.file}`;
    let exists = false;
    try {
      const st = await fs.stat(dest);
      if (st.size > 14000) exists = true;
    } catch {
      exists = false;
    }

    if (!exists) {
      let saved = false;
      for (const q of item.queries) {
        const urls = await searchCommons(q, 3);
        for (const u of urls) {
          try {
            await downloadImage(u, dest);
            saved = true;
            console.log(`[Festive] ${item.id} -> ${item.file}`);
            break;
          } catch {
            // next
          }
        }
        if (saved) break;
        await delay(700);
      }
      if (saved) {
        const prev = manifest[item.id] || [];
        manifest[item.id] = [relPath, ...prev.filter((p) => p !== relPath)].slice(0, 3);
        await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
      } else {
        console.log(`[Festive] ${item.id} -> kept existing`);
      }
      await delay(900);
    } else {
      const prev = manifest[item.id] || [];
      if (!prev.includes(relPath)) {
        manifest[item.id] = [relPath, ...prev].slice(0, 3);
      }
    }
  }

  console.log('\n=== Phase 2: New outdoor walking places & 2027 decorated streets ===');
  for (const target of NEW_OUTDOOR_TARGETS) {
    const existing = manifest[target.id] || [];
    let hasOnDisk = false;
    if (existing.length > 0) {
      try {
        const st = await fs.stat(path.join(PUBLIC_PHOTOS_DIR, path.basename(existing[0])));
        if (st.size > 14000) hasOnDisk = true;
      } catch {
        hasOnDisk = false;
      }
    }
    if (hasOnDisk) continue;

    const candidates = [];
    const seen = new Set();
    for (const q of target.queries) {
      const found = await searchCommons(q, 3);
      for (const u of found) {
        if (!seen.has(u)) {
          seen.add(u);
          candidates.push(u);
        }
      }
      if (candidates.length >= 3) break;
      await delay(500);
    }
    const wikiUrl = await getRuWikiThumb(target.wiki);
    if (wikiUrl && !seen.has(wikiUrl)) {
      seen.add(wikiUrl);
      candidates.push(wikiUrl);
    }

    const savedPaths = [];
    let idx = 0;
    for (const u of candidates) {
      if (idx >= 2) break;
      const fname = idx === 0 ? `${target.id}.jpg` : `${target.id}-2.jpg`;
      try {
        await downloadImage(u, path.join(PUBLIC_PHOTOS_DIR, fname));
        savedPaths.push(`./photos/${fname}`);
        idx++;
      } catch {
        // try next
      }
    }
    manifest[target.id] = savedPaths;
    await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
    console.log(`[Outdoor] ${target.id}: ${savedPaths.length} saved (${savedPaths.join(', ')})`);
    await delay(950);
  }

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  const missing = NEW_OUTDOOR_TARGETS.filter((t) => !(manifest[t.id]?.length > 0)).map((t) => t.id);
  console.log('\nDONE! Missing new outdoor photos:', missing.length ? missing.join(', ') : 'NONE!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
