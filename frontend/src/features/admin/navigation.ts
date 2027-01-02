import {
  Armchair,
  ChartColumn,
  ClipboardList,
  Layers,
  LayoutGrid,
  Palette,
  PanelsTopLeft,
  Users,
} from 'lucide-react';
import { PATHS } from '../../router/paths';

export const CATALOG_LINKS = [
  {
    path: PATHS.adminProducts,
    title: 'Товары',
    icon: Armchair,
    description: 'Карточки изделий, цены, фотографии и параметры',
  },
  {
    path: PATHS.adminCategories,
    title: 'Категории',
    icon: LayoutGrid,
    description: 'Разделы каталога и их обложки',
  },
  {
    path: PATHS.adminMaterials,
    title: 'Материалы',
    icon: Layers,
    description: 'Названия, описания и доступность материалов',
  },
  {
    path: PATHS.adminColors,
    title: 'Цвета',
    icon: Palette,
    description: 'Образцы оттенков и их HEX-коды',
  },
];

export const ADMIN_LINKS = [
  { path: PATHS.admin, title: 'Главная', icon: PanelsTopLeft },
  ...CATALOG_LINKS,
  { path: PATHS.adminOrders, title: 'Заявки', icon: ClipboardList, upcoming: true },
  { path: PATHS.adminUsers, title: 'Покупатели', icon: Users, upcoming: true },
  { path: PATHS.adminStatistics, title: 'Статистика', icon: ChartColumn, upcoming: true },
];
