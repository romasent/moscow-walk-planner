import type { CuratedWalk } from '../types/moscow';

export const CURATED_WALKS: CuratedWalk[] = [
  {
    id: 'ny-lights-2026',
    title: 'Новогодние огни центра 2026/27',
    theme: 'newyear',
    durationLabel: '~1 ч 15 мин',
    distanceLabel: '4,8 км',
    description:
      'Главный праздничный маршрут через световой тоннель Тверского бульвара, Столешников, Камергерский, Большой театр, сияющую Никольскую, ГУМ-каток и Парящий мост Зарядья.',
    transitTip:
      'В новогоднюю ночь метро и МЦК работают 24/7 (бесплатно 20:00–06:00). Финиш прямо у «Китай-города» (метро + все н1–н16).',
    waypoints: [
      { name: 'Пушкинская пл. и Тверской бульвар', lat: 55.76542, lng: 37.60535, landmarkId: 'tverskaya-pushkin' },
      { name: 'Столешников переулок', lat: 55.76285, lng: 37.61365, landmarkId: 'stoleshnikov' },
      { name: 'Камергерский переулок', lat: 55.75987, lng: 37.61385, landmarkId: 'kamergersky' },
      { name: 'Большой театр', lat: 55.76015, lng: 37.61858, landmarkId: 'bolshoi-theatre' },
      { name: 'Никольская улица', lat: 55.75675, lng: 37.62235, landmarkId: 'nikolskaya' },
      { name: 'ГУМ-Каток и Красная площадь', lat: 55.75469, lng: 37.62152, landmarkId: 'gum-rink' },
      { name: 'Парк «Зарядье» и Парящий мост', lat: 55.75101, lng: 37.6289, landmarkId: 'zaryadye' },
    ],
  },
  {
    id: 'night-hub-walk',
    title: 'Ночная Москва → хаб «Китай-город»',
    theme: 'night',
    durationLabel: '~1 ч 35 мин',
    distanceLabel: '6,2 км',
    description:
      'Атмосферная прогулка после закрытия метро: Патриаршие пруды, огни Старого Арбата, Храм Христа Спасителя, Патриарший мост, ГЭС-2, Замоскворечье и финиш у узла ночных автобусов.',
    transitTip:
      'Финиш на Славянской площади у метро «Китай-город» — каждые 30 минут отсюда уходят все 16 ночных автобусов (н1–н16) в любую часть города.',
    waypoints: [
      { name: 'Патриаршие пруды', lat: 55.76385, lng: 37.59205, landmarkId: 'patriarch-ponds' },
      { name: 'Старый Арбат', lat: 55.74955, lng: 37.59065, landmarkId: 'old-arbat' },
      { name: 'Храм Христа Спасителя и Патриарший мост', lat: 55.74464, lng: 37.60549, landmarkId: 'christ-saviour' },
      { name: 'ГЭС-2 (Болотная набережная)', lat: 55.74265, lng: 37.61262, landmarkId: 'ges-2' },
      { name: 'Парк «Зарядье»', lat: 55.75101, lng: 37.6289, landmarkId: 'zaryadye' },
      { name: 'Хаб ночных автобусов «Китай-город»', lat: 55.75365, lng: 37.63355, landmarkId: 'kitay-gorod-hub' },
    ],
  },
  {
    id: 'pedestrian-golden-ring',
    title: 'Пешеходные улицы и Замоскворечье',
    theme: 'day',
    durationLabel: '~1 ч 20 мин',
    distanceLabel: '5,3 км',
    description:
      'Максимум пешеходных улиц и набережных: Кузнецкий Мост, Никольская, Красная площадь, Лаврушинский переулок, Пятницкая и Крымская набережная.',
    transitTip: 'Старт у м. Кузнецкий Мост, финиш у м. Парк культуры (Кольцевая/Сокольническая) и ночного Б.',
    waypoints: [
      { name: 'Кузнецкий Мост', lat: 55.76152, lng: 37.62165, landmarkId: 'kuznetsky-most' },
      { name: 'Никольская улица', lat: 55.75675, lng: 37.62235, landmarkId: 'nikolskaya' },
      { name: 'Собор Василия Блаженного', lat: 55.75252, lng: 37.62308, landmarkId: 'st-basil' },
      { name: 'Третьяковская галерея (Лаврушинский пер.)', lat: 55.74139, lng: 37.62086, landmarkId: 'tretyakov' },
      { name: 'Пятницкая улица', lat: 55.7416, lng: 37.6279, landmarkId: 'pyatnitskaya' },
      { name: 'Крымская набережная и «Музеон»', lat: 55.7351, lng: 37.60625, landmarkId: 'krymskaya-emb' },
    ],
  },
  {
    id: 'embankments-viewpoints',
    title: 'Набережные, Парк Горького и Воробьёвы',
    theme: 'day',
    durationLabel: '~1 ч 45 мин',
    distanceLabel: '7,4 км',
    description:
      'Большая панорамная прогулка вдоль Москвы-реки: от Музеона и катка Парка Горького через Нескучный сад и смотровую РАН до главной панорамы Воробьёвых гор.',
    transitTip: 'Удобно завершить у м. Воробьёвы горы или спуститься по канатной дороге к МЦК Лужники.',
    waypoints: [
      { name: 'Крымская набережная', lat: 55.7351, lng: 37.60625, landmarkId: 'krymskaya-emb' },
      { name: 'Парк Горького', lat: 55.73134, lng: 37.60336, landmarkId: 'gorky-park' },
      { name: 'Нескучный сад', lat: 55.7186, lng: 37.5882, landmarkId: 'neskuchny' },
      { name: 'Смотровая площадка РАН', lat: 55.71072, lng: 37.5778, landmarkId: 'ran-viewpoint' },
      { name: 'Смотровая Воробьёвых гор', lat: 55.71031, lng: 37.54266, landmarkId: 'vorobyovy-gory' },
    ],
  },
  {
    id: 'old-moscow-hills',
    title: 'Старая Москва: Мясницкая, Чистые, Хитровка',
    theme: 'night',
    durationLabel: '~55 мин',
    distanceLabel: '3,7 км',
    description:
      'Тихая атмосферная вечерняя прогулка по Чайному дому, трамвайному бульвару Чистых прудов, Ивановской горке и высотке на Котельнической.',
    transitTip: 'От Котельнической удобно уехать от м. Китай-город / Таганская или на н4, н5, н7, н13.',
    waypoints: [
      { name: 'ЦДМ на Лубянке', lat: 55.75955, lng: 37.6251, landmarkId: 'cdm-lubyanka' },
      { name: 'Мясницкая и Чайный дом Перлова', lat: 55.76258, lng: 37.6352, landmarkId: 'myasnitskaya' },
      { name: 'Чистые пруды', lat: 55.76478, lng: 37.64135, landmarkId: 'chistye-prudy' },
      { name: 'Ивановская горка и Хитровка', lat: 55.75405, lng: 37.64355, landmarkId: 'khitrovka' },
      { name: 'Высотка на Котельнической', lat: 55.74736, lng: 37.64268, landmarkId: 'kotelnicheskaya' },
    ],
  },
  {
    id: 'ny-skating-north',
    title: 'Новогодний север: ВДНХ и Останкино',
    theme: 'newyear',
    durationLabel: '~50 мин',
    distanceLabel: '3,4 км',
    description:
      'Зимняя прогулка по главной праздничной аллее ВДНХ, вокруг главного катка и к сияющей Останкинской башне.',
    transitTip: 'Рядом м. ВДНХ (в НГ ночь 24/7), ночной автобус н6 и МЦД-3 Останкино (в НГ ночь до 03:00).',
    waypoints: [
      { name: 'ВДНХ — Главная арка и каток', lat: 55.82628, lng: 37.63765, landmarkId: 'vdnh-arch' },
      { name: 'Останкинская телебашня', lat: 55.81972, lng: 37.61167, landmarkId: 'ostankino-tower' },
    ],
  },
];
