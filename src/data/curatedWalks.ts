import type { CuratedWalk } from '../types/moscow';

// Все маршруты — 100% уличные прогулки без захода внутрь зданий и музеев!
export const CURATED_WALKS: CuratedWalk[] = [
  {
    id: 'heart-of-capital-2027',
    title: '«Сердце столицы» 2027 — главный новогодний',
    theme: 'newyear',
    durationLabel: '~1 ч 10 мин',
    distanceLabel: '4,9 км',
    description:
      'Классический уличный маршрут «Зимы в Москве 2026–2027» без захода в помещения: 100-метровый тоннель Тверского бульвара, арка театра «Эрмитаж», Столешников, Камергерский, «Щелкунчик» у Большого, Кузнецкий Мост, цифры «2027» на Лубянке, Никольская, Манежная («Город игрушек») и Парящий мост Зарядья.',
    transitTip:
      'Старт у м. Тверская/Пушкинская, финиш у м. Китай-город (в НГ ночь метро 24/7 бесплатно 20:00–06:00 + все н1–н16).',
    waypoints: [
      { name: 'Тверской бульвар (100-м тоннель)', lat: 55.76542, lng: 37.60535, landmarkId: 'tverskaya-pushkin' },
      { name: 'Тверская площадь (арка «Эрмитаж»)', lat: 55.76186, lng: 37.60925, landmarkId: 'tverskaya-square' },
      { name: 'Столешников переулок', lat: 55.76285, lng: 37.61365, landmarkId: 'stoleshnikov' },
      { name: 'Камергерский переулок', lat: 55.75987, lng: 37.61385, landmarkId: 'kamergersky' },
      { name: 'Театральная пл. («Щелкунчик»)', lat: 55.76015, lng: 37.61858, landmarkId: 'bolshoi-theatre' },
      { name: 'Кузнецкий Мост', lat: 55.76152, lng: 37.62165, landmarkId: 'kuznetsky-most' },
      { name: 'Лубянская пл. (Цифры «2027»)', lat: 55.75952, lng: 37.62695, landmarkId: 'lubyanka-square' },
      { name: 'Никольская улица', lat: 55.75675, lng: 37.62235, landmarkId: 'nikolskaya' },
      { name: 'Манежная площадь («Город игрушек»)', lat: 55.75618, lng: 37.61467, landmarkId: 'manege-square' },
      { name: 'Зарядье и Парящий мост', lat: 55.75101, lng: 37.6289, landmarkId: 'zaryadye' },
    ],
  },
  {
    id: 'light-tunnels-boulevards-2027',
    title: 'Все 3 световых тоннеля Бульварного кольца',
    theme: 'newyear',
    durationLabel: '~1 ч 15 мин',
    distanceLabel: '5,4 км',
    description:
      'Идеальный новогодний променад по трём главным световым тоннелям 2027 года: Патриарший мост → 150-метровый волновой тоннель Гоголевского → «Читальный зал» у Ленинки → Старый Арбат → «Хрустальный тоннель» Никитского → 100-метровый тоннель Тверского → «Северное сияние» на Триумфальной.',
    transitTip:
      'Старт у м. Кропоткинская, финиш у м. Маяковская (метро 24/7 в НГ ночь, ночные Б, н1, н12).',
    waypoints: [
      { name: 'Патриарший мост', lat: 55.74464, lng: 37.60549, landmarkId: 'christ-saviour' },
      { name: 'Гоголевский бульвар (150-м тоннель)', lat: 55.7486, lng: 37.60015, landmarkId: 'gogolevsky-blvd' },
      { name: 'Площадь у Ленинки (световые книги)', lat: 55.75152, lng: 37.6091, landmarkId: 'leninka-square' },
      { name: 'Улица Старый Арбат', lat: 55.74955, lng: 37.59065, landmarkId: 'old-arbat' },
      { name: 'Никитский бульвар («Хрустальный тоннель»)', lat: 55.7556, lng: 37.60095, landmarkId: 'nikitsky-blvd' },
      { name: 'Тверской бульвар (100-м тоннель)', lat: 55.76542, lng: 37.60535, landmarkId: 'tverskaya-pushkin' },
      { name: 'Триумфальная пл. («Северное сияние»)', lat: 55.76972, lng: 37.59605, landmarkId: 'triumfalnaya-sq' },
    ],
  },
  {
    id: 'nye-kremlin-embankments',
    title: 'Новогодняя ночь: мосты, Кремль и набережные',
    theme: 'night',
    durationLabel: '~1 ч 15 мин',
    distanceLabel: '5,2 км',
    description:
      'Самый фотогеничный ночной маршрут без толп у Красной площади: Патриаршие пруды → Новый и Старый Арбат → Патриарший мост → Берсеневская (Красный Октябрь) → Софийская набережная прямо напротив Кремля → Зарядье → хаб «Китай-город».',
    transitTip:
      'Финиш у м. Китай-город — рядом метро 24/7 в НГ ночь и все 16 ночных автобусов н1–н16.',
    waypoints: [
      { name: 'Патриаршие пруды', lat: 55.76385, lng: 37.59205, landmarkId: 'patriarch-ponds' },
      { name: 'Улица Старый Арбат', lat: 55.74955, lng: 37.59065, landmarkId: 'old-arbat' },
      { name: 'Патриарший мост', lat: 55.74464, lng: 37.60549, landmarkId: 'christ-saviour' },
      { name: 'Берсеневская наб. (Красный Октябрь)', lat: 55.74185, lng: 37.6097, landmarkId: 'bersenevskaya-emb' },
      { name: 'Софийская набережная (вид на Кремль)', lat: 55.74785, lng: 37.6183, landmarkId: 'sofiyskaya-emb' },
      { name: 'Зарядье и Парящий мост', lat: 55.75101, lng: 37.6289, landmarkId: 'zaryadye' },
      { name: 'Хаб «Китай-город» (н1–н16)', lat: 55.75365, lng: 37.63355, landmarkId: 'kitay-gorod-hub' },
    ],
  },
  {
    id: 'ny-2027-new-hits-boulevards',
    title: 'Новые хиты 2027: Склиф, Цветной, Сад «Эрмитаж»',
    theme: 'newyear',
    durationLabel: '~1 ч 05 мин',
    distanceLabel: '4,6 км',
    description:
      'Свежая новогодняя прогулка по северу центра: «мандариновая» инсталляция у Склифа → волшебный лес Цветного бульвара → Сад «Эрмитаж» → Рождественка → Третьяковский проезд → Площадь Революции.',
    transitTip:
      'Старт у м. Сухаревская (ночной Б), финиш у м. Площадь Революции / Театральная.',
    waypoints: [
      { name: 'Площадь у Склифа («мандарины» 2027)', lat: 55.77295, lng: 37.6345, landmarkId: 'sklif-square' },
      { name: 'Цветной бульвар', lat: 55.77072, lng: 37.62035, landmarkId: 'tsvetnoy-blvd' },
      { name: 'Сад «Эрмитаж»', lat: 55.77068, lng: 37.60878, landmarkId: 'hermitage-garden' },
      { name: 'Улица Рождественка', lat: 55.7642, lng: 37.62385, landmarkId: 'rozhdestvenka' },
      { name: 'Третьяковский проезд', lat: 55.75825, lng: 37.62245, landmarkId: 'tretyakovsky-proezd' },
      { name: 'Площадь Революции (ретро-ярмарка)', lat: 55.75682, lng: 37.61845, landmarkId: 'revolution-square' },
    ],
  },
  {
    id: 'zamoskvorechye-pedestrian',
    title: 'Пешеходные переулки Замоскворечья и Крымская',
    theme: 'day',
    durationLabel: '~1 ч 10 мин',
    distanceLabel: '4,8 км',
    description:
      'Уютная прогулка по тихим пешеходным переулкам и набережным: Васильевский спуск → Болотная и Лужков мост → Лаврушинский переулок → Климентовский и Пятницкая → Крымская набережная → Парк Горького.',
    transitTip: 'Старт у м. Китай-город, финиш у м. Парк культуры / Октябрьская и ночного Б.',
    waypoints: [
      { name: 'Васильевский спуск', lat: 55.75252, lng: 37.62308, landmarkId: 'st-basil' },
      { name: 'Болотная наб. и Лужков мост', lat: 55.74375, lng: 37.61945, landmarkId: 'bolotnaya-luzhkov' },
      { name: 'Лаврушинский переулок', lat: 55.74139, lng: 37.62086, landmarkId: 'lavrushinsky' },
      { name: 'Пятницкая и Климентовский пер.', lat: 55.7416, lng: 37.6279, landmarkId: 'pyatnitskaya' },
      { name: 'Крымская набережная и «Музеон»', lat: 55.7351, lng: 37.60625, landmarkId: 'krymskaya-emb' },
      { name: 'Парк Горького (аллеи)', lat: 55.73134, lng: 37.60336, landmarkId: 'gorky-park' },
    ],
  },
  {
    id: 'old-moscow-hills-night',
    title: 'Старая Москва: Мясницкая, Чистые, Покровский, Хитровка',
    theme: 'night',
    durationLabel: '~1 ч 00 мин',
    distanceLabel: '4,2 км',
    description:
      'Душевная вечерняя прогулка по старинным бульварам и горкам: Лубянка → Чайный дом на Мясницкой → Чистые пруды → Покровский бульвар → Ивановская горка и Забелина → Котельническая высотка.',
    transitTip: 'Финиш рядом с м. Китай-город / Таганская и ночными н4, н5, н7, н13.',
    waypoints: [
      { name: 'Лубянская пл. (Цифры «2027»)', lat: 55.75952, lng: 37.62695, landmarkId: 'lubyanka-square' },
      { name: 'Мясницкая и Чайный дом Перлова', lat: 55.76258, lng: 37.6352, landmarkId: 'myasnitskaya' },
      { name: 'Чистые пруды', lat: 55.76478, lng: 37.64135, landmarkId: 'chistye-prudy' },
      { name: 'Покровский и Яузский бульвары', lat: 55.7564, lng: 37.6479, landmarkId: 'pokrovsky-blvd' },
      { name: 'Ивановская горка и Хитровка', lat: 55.75405, lng: 37.64355, landmarkId: 'khitrovka' },
      { name: 'Высотка на Котельнической', lat: 55.74736, lng: 37.64268, landmarkId: 'kotelnicheskaya' },
    ],
  },
  {
    id: 'vdnh-rostokino-bears-2027',
    title: 'Новогодний север: ВДНХ (световой куб) и Белые медведи',
    theme: 'newyear',
    durationLabel: '~45 мин',
    distanceLabel: '3,2 км',
    description:
      'Зимняя уличная прогулка от Главной арки и 14-метрового светового куба ВДНХ к знаменитым гигантским светящимся полярным медведям у Ростокинского акведука.',
    transitTip: 'Рядом м. ВДНХ (24/7 в НГ ночь), МЦК Ростокино (24/7) и ночной автобус н6.',
    waypoints: [
      { name: 'ВДНХ — Главная арка и световой куб', lat: 55.82628, lng: 37.63765, landmarkId: 'vdnh-arch' },
      { name: 'Ростокинский акведук (Белые медведи)', lat: 55.82955, lng: 37.65625, landmarkId: 'rostokino-bears' },
    ],
  },
  {
    id: 'river-bridges-sparrow-hills',
    title: 'Мосты, набережные и панорама Воробьёвых гор',
    theme: 'day',
    durationLabel: '~1 ч 45 мин',
    distanceLabel: '7,6 км',
    description:
      'Большая панорамная прогулка вдоль Москвы-реки: Парк Горького → Андреевский пешеходный мост → Нескучный сад → смотровая РАН → Воробьёвы горы → аллея у Главного здания МГУ.',
    transitTip: 'Старт у м. Парк культуры, финиш у м. Университет или Воробьёвы горы.',
    waypoints: [
      { name: 'Парк Горького', lat: 55.73134, lng: 37.60336, landmarkId: 'gorky-park' },
      { name: 'Андреевский пешеходный мост', lat: 55.72445, lng: 37.59095, landmarkId: 'andreevsky-bridge' },
      { name: 'Нескучный сад', lat: 55.7186, lng: 37.5882, landmarkId: 'neskuchny' },
      { name: 'Смотровая площадка РАН', lat: 55.71072, lng: 37.5778, landmarkId: 'ran-viewpoint' },
      { name: 'Смотровая Воробьёвых гор', lat: 55.71031, lng: 37.54266, landmarkId: 'vorobyovy-gory' },
      { name: 'Аллея у Главного здания МГУ', lat: 55.70328, lng: 37.53087, landmarkId: 'msu-main' },
    ],
  },
];
