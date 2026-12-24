import type { Product } from '../../types/product.types';
import type { StoredProduct, StoredReview } from './seed';

interface Model extends Pick<Product, 'id' | 'categoryId' | 'name' | 'description' | 'basePrice'> {
  image: string;
  previousImage?: string;
  materialIds: string[];
  colorIds: string[];
  width: number;
}

const MODELS: Model[] = [
  {
    id: '3',
    categoryId: '3',
    name: 'Кровать «Соната»',
    description: 'Двуспальная кровать с мягким изголовьем и низким основанием.',
    basePrice: 48500,
    image: 'bed-linen',
    materialIds: ['1', '2'],
    colorIds: ['1', '4', '2'],
    width: 160,
  },
  {
    id: '4',
    categoryId: '4',
    name: 'Стол «Норд»',
    description: 'Обеденный стол на точёных опорах для кухни или столовой.',
    basePrice: 32700,
    image: 'table-oak',
    materialIds: ['4', '5'],
    colorIds: ['7', '5', '3'],
    width: 140,
  },
  {
    id: '5',
    categoryId: '5',
    name: 'Стул «Такт»',
    description: 'Стул с обитой тканью спинкой и мягким сиденьем.',
    basePrice: 8900,
    image: 'chair-rust',
    materialIds: ['1', '2'],
    colorIds: ['6', '1', '3'],
    width: 46,
  },
  {
    id: '6',
    categoryId: '6',
    name: 'Шкаф «Модуль»',
    description: 'Трёхстворчатый шкаф для одежды с секциями под полки и штангу.',
    basePrice: 68900,
    image: 'wardrobe-green',
    materialIds: ['6', '5'],
    colorIds: ['2', '4', '3'],
    width: 180,
  },
  {
    id: '7',
    categoryId: '7',
    name: 'Комод «Линия»',
    description: 'Широкий комод с тремя ящиками и тонкими ручками.',
    basePrice: 34900,
    image: 'dresser-oak',
    materialIds: ['4', '6'],
    colorIds: ['7', '5', '1'],
    width: 120,
  },
  {
    id: '8',
    categoryId: '8',
    name: 'Стеллаж «Ритм»',
    description: 'Открытые полки с асимметричными секциями для книг и декора.',
    basePrice: 27600,
    image: 'shelf-dark',
    materialIds: ['4', '5'],
    colorIds: ['5', '3', '7'],
    width: 100,
  },
  {
    id: '9',
    categoryId: '9',
    name: 'Тумба «Луна»',
    description: 'Прикроватная тумба с двумя выдвижными ящиками.',
    basePrice: 12400,
    image: 'nightstand-white',
    materialIds: ['6', '5'],
    colorIds: ['4', '1', '7'],
    width: 48,
  },
  {
    id: '10',
    categoryId: '1',
    name: 'Диван «Лофт»',
    description: 'Трёхместный диван с широкими сиденьями и невысокой спинкой.',
    basePrice: 64500,
    image: 'sofa-sage',
    materialIds: ['2', '1'],
    colorIds: ['2', '3', '1'],
    width: 240,
  },
  {
    id: '11',
    categoryId: '2',
    name: 'Кресло «Сканди»',
    description: 'Кресло с высокой мягкой спинкой и округлыми подлокотниками.',
    basePrice: 26900,
    image: 'armchair-oat',
    materialIds: ['3', '1'],
    colorIds: ['4', '1', '2'],
    width: 84,
  },
  {
    id: '12',
    categoryId: '3',
    name: 'Кровать «Осло»',
    description: 'Деревянная кровать с прямым изголовьем и устойчивыми ножками.',
    basePrice: 53700,
    image: 'bed-oak',
    materialIds: ['4', '5'],
    colorIds: ['7', '5', '1'],
    width: 160,
  },
  {
    id: '13',
    categoryId: '4',
    name: 'Стол «Контур»',
    description: 'Прямоугольная столешница с плавными углами на широких опорах.',
    basePrice: 39500,
    image: 'table-walnut',
    materialIds: ['5', '4'],
    colorIds: ['5', '3', '7'],
    width: 160,
  },
  {
    id: '14',
    categoryId: '5',
    name: 'Стул «Силуэт»',
    description: 'Стул для столовой с мягкой спинкой и деревянным основанием.',
    basePrice: 10900,
    image: 'chair-sage',
    materialIds: ['1', '3'],
    colorIds: ['2', '1', '4'],
    width: 48,
  },
  {
    id: '15',
    categoryId: '6',
    name: 'Шкаф «Север»',
    description: 'Двухстворчатый шкаф с лаконичными фасадами и длинными ручками.',
    basePrice: 58200,
    image: 'wardrobe-oak',
    materialIds: ['4', '6'],
    colorIds: ['7', '1', '5'],
    width: 140,
  },
  {
    id: '16',
    categoryId: '7',
    name: 'Комод «Апрель»',
    description: 'Комод для спальни с матовыми фасадами и деревянной столешницей.',
    basePrice: 28700,
    image: 'dresser-green',
    materialIds: ['6', '5'],
    colorIds: ['2', '4', '1'],
    width: 110,
  },
  {
    id: '17',
    categoryId: '8',
    name: 'Стеллаж «Воздух»',
    description: 'Стеллаж с ровными открытыми ячейками на деревянной раме.',
    basePrice: 25500,
    image: 'shelf-oak',
    materialIds: ['5', '6'],
    colorIds: ['7', '4', '1'],
    width: 90,
  },
  {
    id: '18',
    categoryId: '9',
    name: 'Тумба «Терра»',
    description: 'Тумба с выдвижным ящиком и открытой нишей для книг.',
    basePrice: 15800,
    image: 'nightstand-oak',
    materialIds: ['4', '5'],
    colorIds: ['7', '5', '3'],
    width: 52,
  },
  {
    id: '19',
    categoryId: '1',
    name: 'Диван «Комфорт»',
    description: 'Двухместный диван с округлой спинкой и мягкими подушками.',
    basePrice: 51900,
    image: 'sofa-rust',
    materialIds: ['1', '3'],
    colorIds: ['6', '4', '1'],
    width: 200,
  },
  {
    id: '20',
    categoryId: '2',
    name: 'Кресло «Чтение»',
    description: 'Глубокое кресло для чтения с фигурной спинкой.',
    basePrice: 29900,
    image: 'armchair-rust',
    materialIds: ['1', '2'],
    colorIds: ['6', '3', '1'],
    width: 90,
  },
  {
    id: '21',
    categoryId: '3',
    name: 'Кровать «Облако»',
    description: 'Мягкое изголовье с вертикальной прострочкой и обивкой из букле.',
    basePrice: 42000,
    image: 'bed-cloud',
    previousImage: 'bed-linen',
    materialIds: ['3', '2'],
    colorIds: ['4', '1', '2'],
    width: 140,
  },
  {
    id: '22',
    categoryId: '4',
    name: 'Стол «Утро»',
    description: 'Компактный стол для завтрака с тонкой столешницей.',
    basePrice: 24900,
    image: 'table-morning',
    previousImage: 'table-oak',
    materialIds: ['5', '6'],
    colorIds: ['7', '1', '4'],
    width: 110,
  },
  {
    id: '23',
    categoryId: '5',
    name: 'Стул «Вальс»',
    description: 'Лёгкий стул с округлой спинкой и обивкой на выбор.',
    basePrice: 9450,
    image: 'chair-waltz',
    previousImage: 'chair-rust',
    materialIds: ['2', '3'],
    colorIds: ['6', '4', '1'],
    width: 45,
  },
  {
    id: '24',
    categoryId: '6',
    name: 'Шкаф «Гармония»',
    description: 'Вместительный шкаф с тремя отделениями для гардеробной.',
    basePrice: 75900,
    image: 'wardrobe-harmony',
    previousImage: 'wardrobe-green',
    materialIds: ['6', '4'],
    colorIds: ['2', '3', '4'],
    width: 200,
  },
  {
    id: '25',
    categoryId: '7',
    name: 'Комод «Клён»',
    description: 'Комод на невысоких ножках с ящиками для белья.',
    basePrice: 38200,
    image: 'dresser-maple',
    previousImage: 'dresser-oak',
    materialIds: ['5', '4'],
    colorIds: ['7', '1', '5'],
    width: 130,
  },
  {
    id: '26',
    categoryId: '8',
    name: 'Стеллаж «Квартал»',
    description: 'Стеллаж с секциями разной ширины для домашней библиотеки.',
    basePrice: 31800,
    image: 'shelf-block',
    previousImage: 'shelf-dark',
    materialIds: ['6', '4'],
    colorIds: ['3', '5', '7'],
    width: 120,
  },
  {
    id: '27',
    categoryId: '9',
    name: 'Тумба «Тишина»',
    description: 'Тумба на тонких опорах с парой вместительных ящиков.',
    basePrice: 13900,
    image: 'nightstand-quiet',
    previousImage: 'nightstand-white',
    materialIds: ['6', '4'],
    colorIds: ['4', '2', '3'],
    width: 50,
  },
  {
    id: '28',
    categoryId: '1',
    name: 'Диван «Берег»',
    description: 'Просторный диван для гостиной с тремя отдельными подушками.',
    basePrice: 72800,
    image: 'sofa-coast',
    previousImage: 'sofa-sage',
    materialIds: ['2', '3'],
    colorIds: ['2', '1', '4'],
    width: 260,
  },
  {
    id: '29',
    categoryId: '2',
    name: 'Кресло «Сад»',
    description: 'Компактное кресло со скруглёнными краями и высокой спинкой.',
    basePrice: 21900,
    image: 'armchair-garden',
    previousImage: 'armchair-oat',
    materialIds: ['3', '2'],
    colorIds: ['4', '2', '1'],
    width: 78,
  },
  {
    id: '30',
    categoryId: '3',
    name: 'Кровать «Лес»',
    description: 'Просторная кровать с деревянной спинкой и открытыми опорами.',
    basePrice: 59700,
    image: 'bed-forest',
    previousImage: 'bed-oak',
    materialIds: ['4', '6'],
    colorIds: ['7', '3', '5'],
    width: 180,
  },
  {
    id: '31',
    categoryId: '4',
    name: 'Стол «Мастерская»',
    description: 'Рабочий стол с широкой столешницей для домашнего кабинета.',
    basePrice: 35300,
    image: 'table-studio',
    previousImage: 'table-walnut',
    materialIds: ['4', '6'],
    colorIds: ['5', '3', '1'],
    width: 150,
  },
  {
    id: '32',
    categoryId: '5',
    name: 'Стул «Акцент»',
    description: 'Стул с поддержкой спины для обеденной группы.',
    basePrice: 11500,
    image: 'chair-accent',
    previousImage: 'chair-sage',
    materialIds: ['2', '1'],
    colorIds: ['2', '3', '1'],
    width: 50,
  },
  {
    id: '33',
    categoryId: '6',
    name: 'Шкаф «Арка»',
    description: 'Узкий шкаф для прихожей с двумя фасадами.',
    basePrice: 49300,
    image: 'wardrobe-arch',
    previousImage: 'wardrobe-oak',
    materialIds: ['5', '6'],
    colorIds: ['7', '5', '4'],
    width: 120,
  },
  {
    id: '34',
    categoryId: '7',
    name: 'Комод «Мята»',
    description: 'Комод с цветными фасадами для небольших комнат.',
    basePrice: 31500,
    image: 'dresser-mint',
    previousImage: 'dresser-green',
    materialIds: ['6', '4'],
    colorIds: ['2', '4', '3'],
    width: 100,
  },
  {
    id: '35',
    categoryId: '8',
    name: 'Стеллаж «Маяк»',
    description: 'Узкий книжный стеллаж с открытыми полками.',
    basePrice: 23500,
    image: 'shelf-beacon',
    previousImage: 'shelf-oak',
    materialIds: ['4', '5'],
    colorIds: ['7', '5', '1'],
    width: 80,
  },
  {
    id: '36',
    categoryId: '9',
    name: 'Тумба «Куб»',
    description: 'Маленькая тумба для спальни с открытой полкой.',
    basePrice: 11200,
    image: 'nightstand-cube',
    previousImage: 'nightstand-oak',
    materialIds: ['5', '6'],
    colorIds: ['7', '1', '5'],
    width: 42,
  },
  {
    id: '37',
    categoryId: '1',
    name: 'Диван «Вечер»',
    description: 'Небольшой диван с плавными линиями и мягкой посадкой.',
    basePrice: 49300,
    image: 'sofa-evening',
    previousImage: 'sofa-rust',
    materialIds: ['1', '2'],
    colorIds: ['6', '2', '3'],
    width: 190,
  },
  {
    id: '38',
    categoryId: '2',
    name: 'Кресло «Закат»',
    description: 'Кресло с глубоким сиденьем и мягкими боковинами.',
    basePrice: 25500,
    image: 'armchair-sunset',
    previousImage: 'armchair-rust',
    materialIds: ['1', '3'],
    colorIds: ['6', '1', '4'],
    width: 88,
  },
  {
    id: '39',
    categoryId: '3',
    name: 'Кровать «Рассвет»',
    description: 'Двуспальная кровать с высокой текстильной спинкой.',
    basePrice: 56200,
    image: 'bed-dawn',
    previousImage: 'bed-linen',
    materialIds: ['1', '3'],
    colorIds: ['1', '4', '3'],
    width: 180,
  },
  {
    id: '40',
    categoryId: '4',
    name: 'Стол «Семейный»',
    description: 'Длинный обеденный стол для большой кухни или гостиной.',
    basePrice: 45900,
    image: 'table-family',
    previousImage: 'table-oak',
    materialIds: ['4', '5'],
    colorIds: ['7', '5', '1'],
    width: 180,
  },
  {
    id: '41',
    categoryId: '5',
    name: 'Стул «Нота»',
    description: 'Стул с мягким сиденьем для небольшой кухни.',
    basePrice: 7900,
    image: 'chair-note',
    previousImage: 'chair-sage',
    materialIds: ['2', '3'],
    colorIds: ['2', '1', '4'],
    width: 44,
  },
  {
    id: '42',
    categoryId: '6',
    name: 'Шкаф «Простор»',
    description: 'Шкаф с тремя секциями для хранения одежды и аксессуаров.',
    basePrice: 82900,
    image: 'wardrobe-space',
    previousImage: 'wardrobe-green',
    materialIds: ['6', '5'],
    colorIds: ['2', '1', '4'],
    width: 220,
  },
  {
    id: '43',
    categoryId: '7',
    name: 'Комод «Горизонт»',
    description: 'Широкий комод для гостиной с тремя ящиками.',
    basePrice: 41900,
    image: 'dresser-horizon',
    previousImage: 'dresser-oak',
    materialIds: ['4', '5'],
    colorIds: ['7', '5', '3'],
    width: 140,
  },
  {
    id: '44',
    categoryId: '8',
    name: 'Стеллаж «Этюд»',
    description: 'Открытый стеллаж для рабочего кабинета с полками разной ширины.',
    basePrice: 29700,
    image: 'shelf-etude',
    previousImage: 'shelf-dark',
    materialIds: ['5', '6'],
    colorIds: ['5', '3', '7'],
    width: 110,
  },
  {
    id: '45',
    categoryId: '9',
    name: 'Тумба «Жемчуг»',
    description: 'Прикроватная тумба с гладкими светлыми фасадами.',
    basePrice: 14900,
    image: 'nightstand-pearl',
    previousImage: 'nightstand-white',
    materialIds: ['6', '5'],
    colorIds: ['4', '1', '2'],
    width: 54,
  },
];

const GALLERIES: Pick<Model, 'id' | 'categoryId' | 'image' | 'previousImage'>[] = [
  { id: '1', categoryId: '1', image: 'sofa' },
  { id: '2', categoryId: '2', image: 'armchair' },
  ...MODELS,
];

export function addProductImages(products: StoredProduct[]) {
  const used = new Set(products.flatMap(({ images }) => images.map(({ id }) => id)));
  let nextId = GALLERIES.length + 1;
  function allocateId(preferred?: string) {
    let id = preferred;
    if (!id || used.has(id)) {
      while (used.has(String(nextId))) nextId++;
      id = String(nextId++);
    }
    used.add(id);
    return id;
  }

  for (const { id, categoryId, image, previousImage } of GALLERIES) {
    const product = products.find((item) => item.id === id && item.categoryId === categoryId);
    if (!product) continue;
    const { images } = product;
    const root = '/images/products/' + image;
    const front = root + '.svg';
    const main = images.find((item) => item.isMain);
    // Only replace the shared cover supplied by the old seed.
    if (
      previousImage &&
      main?.id === id &&
      main.imageUrl === '/images/products/' + previousImage + '.svg' &&
      !images.some((item) => item.imageUrl === front)
    ) {
      main.imageUrl = front;
    }
    const perspective = ['6', '7', '8', '9'].includes(categoryId) ? '-angle' : '-top';
    const urls = [front, root + '-side.svg', root + perspective + '.svg'];
    const hasCustomCover = images.some((item) => !urls.includes(item.imageUrl));
    for (const imageUrl of urls) {
      if (imageUrl === front && hasCustomCover) continue;
      if (images.some((item) => item.imageUrl === imageUrl)) continue;
      const displayOrder = Math.max(-1, ...images.map((item) => item.displayOrder)) + 1;
      images.push({
        id: allocateId(imageUrl === front ? id : undefined),
        imageUrl,
        displayOrder,
        isMain: false,
      });
    }
    if (!main) {
      const cover = images.find((item) => item.imageUrl === front) ?? images[0];
      cover.isMain = true;
    }
  }
}

const TIMESTAMPS = {
  createdAt: '2026-12-05T12:00:00Z',
  updatedAt: '2026-12-05T12:00:00Z',
};

export function createCatalogProducts(): StoredProduct[] {
  return MODELS.map(
    ({ id, categoryId, name, description, basePrice, materialIds, colorIds, width }) => {
      const step = categoryId === '5' || categoryId === '9' ? 4 : categoryId === '3' ? 20 : 10;
      return {
        id,
        categoryId,
        name,
        description,
        basePrice,
        ...TIMESTAMPS,
        isActive: true,
        warranty: null,
        images: [],
        materials: materialIds.map((materialId, index) => ({
          materialId,
          priceModifier: index * 1200,
        })),
        colors: colorIds.map((colorId, index) => ({ colorId, priceModifier: index * 300 })),
        parameters: [
          {
            id: id + '0',
            name: 'Ширина',
            unit: 'см',
            isRequired: true,
            values: [
              { id: id + '1', value: String(width), priceModifier: 0, isDefault: true },
              { id: id + '2', value: String(width + step), priceModifier: 1500, isDefault: false },
            ],
          },
        ],
      };
    },
  );
}

// Each entry belongs to the fictional buyer from the original seed.
export function createCatalogReviews(): StoredReview[] {
  const reviews: Pick<StoredReview, 'productId' | 'rating' | 'comment'>[] = [
    { productId: '1', rating: 5, comment: 'Удобные подлокотники и плотная обивка.' },
    { productId: '2', rating: 4, comment: 'Хорошо подошло для чтения у окна.' },
    { productId: '4', rating: 5, comment: 'За столом удобно разместились четверо.' },
    { productId: '6', rating: 4, comment: 'Понравилась высота полок.' },
    { productId: '9', rating: 5, comment: 'Ящики открываются плавно.' },
    { productId: '10', rating: 5, comment: 'Много места, приятная на ощупь ткань.' },
    { productId: '12', rating: 4, comment: 'Устойчивая кровать с красивым изголовьем.' },
    { productId: '14', rating: 4, comment: 'Сиденье оказалось чуть жёстче, чем ожидала.' },
    { productId: '16', rating: 5, comment: 'Цвет подошёл к интерьеру спальни.' },
    { productId: '19', rating: 4, comment: 'Компактный диван для небольшой комнаты.' },
    { productId: '25', rating: 5, comment: 'Вместительные ящики.' },
    { productId: '26', rating: 5, comment: 'Нашлось место и для книг, и для альбомов.' },
    { productId: '34', rating: 4, comment: 'Удобная высота комода.' },
    { productId: '38', rating: 5, comment: 'Понравилась глубокая посадка.' },
    { productId: '41', rating: 4, comment: 'Подошёл по высоте к обеденному столу.' },
    { productId: '45', rating: 5, comment: 'Отлично смотрится у кровати.' },
  ];
  return reviews.map((review) => ({
    ...review,
    id: review.productId,
    userId: '1',
    createdAt: '2026-12-18T12:00:00Z',
    updatedAt: '2026-12-18T12:00:00Z',
  }));
}
