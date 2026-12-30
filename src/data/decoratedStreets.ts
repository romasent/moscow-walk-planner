export interface DecoratedStreetInfo {
  id: string;
  matchPatterns: RegExp[];
  title: string;
  subtitle: string;
  description: string;
  decorationNote: string;
  photoKeys: string[];
}

export const DECORATED_STREETS: DecoratedStreetInfo[] = [
  {
    id: 'nikolskaya',
    matchPatterns: [/никольск/i],
    title: 'Никольская улица',
    subtitle: '✨ Главная украшенная пешеходная улица Москвы 2027',
    description:
      'Пешеходная улица от Красной площади до Лубянки с историческими фасадами и самым знаменитым вечерним освещением столицы.',
    decorationNote:
      'Сезон 2026–2027: «Звёздное небо» из тысяч золотых огней, хвойные арки из елей и сосен и резные световые порталы.',
    photoKeys: ['nikolskaya', 'street-vetoshny', 'gum-rink'],
  },
  {
    id: 'old-arbat',
    matchPatterns: [/арбат/i],
    title: 'Улица Старый Арбат',
    subtitle: '✨ Знаменитая пешеходная улица (1,2 км)',
    description:
      'Исторический прогулочный променад от Арбатской до Смоленской площади с подсвеченными фасадами, стеной Цоя и праздничной атмосферой.',
    decorationNote:
      'Сезон 2026–2027: арбатские световые арки, «мандариновые весы» и праздничные уличные павильоны.',
    photoKeys: ['old-arbat', 'new-arbat', 'street-moscow-winter-generic'],
  },
  {
    id: 'gogolevsky-nikitsky',
    matchPatterns: [/гоголевск/i, /никитск/i],
    title: 'Гоголевский и Никитский бульвары',
    subtitle: '✨ Главные световые тоннели Бульварного кольца 2027',
    description:
      'Пешеходные аллеи Бульварного кольца, объединяющие Кропоткинскую, Арбатскую и Никитские ворота.',
    decorationNote:
      'На Гоголевском — 150-метровый волновой объёмный тоннель, на Никитском — «Хрустальный тоннель» со светящимися сосульками.',
    photoKeys: ['gogolevsky-blvd', 'nikitsky-blvd', 'street-boulevard-ring'],
  },
  {
    id: 'rozhdestvenka-petrovka',
    matchPatterns: [/рождественк/i, /петровк/i, /дмитровк/i],
    title: 'Рождественка, Петровка и Большая Дмитровка',
    subtitle: '✨ Украшенные центральные прогулочные улицы',
    description:
      'Парадные улицы исторического центра между Большим театром, ЦУМом и Бульварным кольцом с широкими тротуарами.',
    decorationNote:
      'Новогодняя подсветка Петровского пассажа, нарядные ели вдоль фасадов и световые гирлянды над улицей.',
    photoKeys: ['rozhdestvenka', 'petrovka-st', 'bolshaya-dmitrovka'],
  },
  {
    id: 'kamergersky',
    matchPatterns: [/камергерск/i],
    title: 'Камергерский переулок',
    subtitle: '✨ Театральная пешеходная улица в гирляндах',
    description:
      'Уютный пешеходный переулок между Тверской и Большой Дмитровкой у МХТ им. А. П. Чехова.',
    decorationNote:
      'Тёплые гирлянды-занавесы, нарядные хвойные ели, световые шары и зимние веранды кофеен.',
    photoKeys: ['kamergersky', 'bolshaya-dmitrovka', 'street-tverskaya-festive'],
  },
  {
    id: 'stoleshnikov',
    matchPatterns: [/столешников/i],
    title: 'Столешников переулок',
    subtitle: '✨ Праздничный пешеходный переулок центра',
    description:
      'Атмосферный исторический переулок от Тверской площади к Петровке со старинными фасадами и бутиками.',
    decorationNote:
      'Золотистые гирлянды поперёк всего переулка, хвойные арки и новогодние витрины.',
    photoKeys: ['stoleshnikov', 'street-tverskaya-festive', 'kuznetsky-most'],
  },
  {
    id: 'kuznetsky-most',
    matchPatterns: [/кузнецк/i, /третьяковск/i],
    title: 'Улица Кузнецкий Мост и Третьяковский проезд',
    subtitle: '✨ Элегантная украшенная прогулочная зона',
    description:
      'Старинный квартал бутиков, выставочных залов и ресторанов рядом с ЦУМом и Большим театром.',
    decorationNote:
      'Аллея дизайнерских новогодних ёлок у ЦУМа, подсвеченные арки Третьяковского проезда и фасадные гирлянды.',
    photoKeys: ['kuznetsky-most', 'street-tretyakovsky', 'bolshoi-theatre'],
  },
  {
    id: 'lavrushinsky',
    matchPatterns: [/лаврушинск/i],
    title: 'Лаврушинский переулок',
    subtitle: '✨ Пешеходный переулок у Третьяковской галереи',
    description:
      'Уютный пешеходный переулок Замоскворечья, ведущий от Третьяковки к Лужкову мосту и Болотной набережной.',
    decorationNote:
      'Тёплые фонари, праздничная подсветка исторического фасада Третьяковской галереи и зимние деревья у моста.',
    photoKeys: ['street-lavrushinsky', 'tretyakov'],
  },
  {
    id: 'klimentovsky',
    matchPatterns: [/климентовск/i, /пятницк/i, /ордынск/i, /овчинниковск/i],
    title: 'Климентовский переулок и Пятницкая',
    subtitle: '✨ Уютная пешеходная зона Замоскворечья',
    description:
      'Пешеходный переулок у храма Климента Папы Римского и гастрономическая Пятницкая улица.',
    decorationNote:
      'Архитектурная подсветка барочного храма, тёплые уличные гирлянды и зимние кафе.',
    photoKeys: ['street-klimentovsky', 'pyatnitskaya'],
  },
  {
    id: 'vetoshny',
    matchPatterns: [/ветошн/i, /воскресенск/i, /ильинк/i],
    title: 'Ветошный переулок и Китай-город',
    subtitle: '✨ Праздничный центр рядом с ГУМом',
    description:
      'Исторический проезд вдоль фасада ГУМа между Никольской и Ильинкой в двух шагах от Красной площади.',
    decorationNote:
      'Сияющая иллюминация фасада ГУМа, световые гирлянды и праздничные витрины.',
    photoKeys: ['street-vetoshny', 'gum-rink', 'nikolskaya'],
  },
  {
    id: 'tverskoy',
    matchPatterns: [/тверск/i, /пушкинск/i, /бульвар/i],
    title: 'Тверская улица и Тверской бульвар',
    subtitle: '✨ Легендарный новогодний световой тоннель',
    description:
      'Центральный прогулочный коридор столицы с выходом на Пушкинскую площадь и Бульварное кольцо.',
    decorationNote:
      'Знаменитый 200-метровый световой тоннель на Тверском бульваре, сияющие бокалы-арки и праздничные ёлки.',
    photoKeys: ['tverskaya-pushkin', 'street-tverskaya-festive', 'street-boulevard-ring'],
  },
  {
    id: 'shkolnaya',
    matchPatterns: [/школьн/i],
    title: 'Школьная улица',
    subtitle: '✨ Историческая пешеходная Рогожская слобода',
    description:
      'Камерная полностью пешеходная улица XIX века с отреставрированными ямскими домами у метро «Римская».',
    decorationNote:
      'Спокойная тёплая вечерняя подсветка старинных фасадов и ретро-фонари без толп туристов.',
    photoKeys: ['shkolnaya-st', 'street-moscow-winter-generic'],
  },
  {
    id: 'kosmonavtov',
    matchPatterns: [/космонавт/i, /вднх/i],
    title: 'Аллея Космонавтов и ВДНХ',
    subtitle: '✨ Зимний променад к Главному катку ВДНХ',
    description:
      'Торжественная пешеходная аллея от метро «ВДНХ» к монументу Покорителям космоса и Главной арке ВДНХ.',
    decorationNote:
      'Световые арки, зимняя подсветка фонтанов, ёлки и праздничное оформление главного катка.',
    photoKeys: ['street-kosmonavtov', 'vdnh-arch'],
  },
  {
    id: 'sokolniki-alley',
    matchPatterns: [/лучевой просек/i, /сокольнич/i, /песочная аллея/i, /фонтанная площадь/i, /майский просек/i],
    title: 'Парк «Сокольники» — зимние аллеи',
    subtitle: '✨ Заснеженные лучевые просеки и каток «Лёд»',
    description:
      'Знаменитые веерные аллеи одного из старейших лесопарков Москвы с выходом к Фонтанной площади.',
    decorationNote:
      'Неоновая подсветка катка, праздничные световые инсталляции на Фонтанной площади и заснеженный лес.',
    photoKeys: ['sokolniki', 'street-moscow-winter-generic'],
  },
  {
    id: 'khodynsky',
    matchPatterns: [/ходынск/i],
    title: 'Ходынский бульвар и парк «Ходынское поле»',
    subtitle: '✨ Современный пешеходный бульвар с подсветкой',
    description:
      'Просторная прогулочная зона с панорамными качелями, зеркальным лабиринтом и видом на современные кварталы.',
    decorationNote:
      'Вечерние световые арт-объекты, зимняя иллюминация и праздничная ёлка в парке.',
    photoKeys: ['street-khodynsky', 'street-moscow-winter-generic'],
  },
  {
    id: 'krymskaya',
    matchPatterns: [/крымск/i, /музеон/i, /пушкинская наб/i],
    title: 'Крымская набережная и Парк искусств',
    subtitle: '✨ Пешеходная набережная с вечерними огнями',
    description:
      'Полностью пешеходная набережная без машин, переходящая в каток Парка Горького.',
    decorationNote:
      'Светящиеся волнообразные павильоны, зимние инсталляции и отражение огней Москвы-реки.',
    photoKeys: ['krymskaya-emb', 'gorky-park'],
  },
];

export function matchDecoratedStreet(
  streetName: string,
  photosManifest: Record<string, string[]>
): {
  title: string;
  subtitle: string;
  description: string;
  decorationNote: string;
  photos: string[];
} {
  const clean = (streetName || '').trim();
  const matched = DECORATED_STREETS.find((s) =>
    s.matchPatterns.some((rx) => rx.test(clean))
  );

  const collectPhotos = (keys: string[]): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const k of keys) {
      const list = photosManifest[k] || [];
      for (const p of list) {
        if (!seen.has(p)) {
          seen.add(p);
          out.push(p);
        }
      }
    }
    return out;
  };

  if (matched) {
    const photos = collectPhotos([
      ...matched.photoKeys,
      'street-moscow-winter-generic',
      'nikolskaya',
    ]).slice(0, 4);
    return {
      title: clean && clean !== 'Пешеходная зона' ? clean : matched.title,
      subtitle: matched.subtitle,
      description: matched.description,
      decorationNote: matched.decorationNote,
      photos,
    };
  }

  // Generic decorated Moscow pedestrian street card with festive winter photos
  const fallbackPhotos = collectPhotos([
    'street-moscow-winter-generic',
    'nikolskaya',
    'tverskaya-pushkin',
  ]).slice(0, 3);

  return {
    title: clean && clean !== 'Пешеходная зона' ? clean : 'Пешеходная улица Москвы',
    subtitle: '✨ Прогулочная пешеходная зона Москвы',
    description:
      'Благоустроенная пешеходная зона столицы с вечерним освещением — удобно добавить в маршрут прогулки или открыть панораму улицы.',
    decorationNote:
      'В зимний и новогодний сезон центральные пешеходные улицы и бульвары Москвы украшены световыми арками и гирляндами.',
    photos: fallbackPhotos,
  };
}
