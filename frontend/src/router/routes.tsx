import type { RouteObject } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { MainLayout } from '../layouts/MainLayout';
import { PlaceholderPage } from '../pages/PlaceholderPage';
import { HomePage } from '../pages/home/HomePage';
import { CatalogError, CatalogLoading, CatalogPage } from '../pages/catalog/CatalogPage';
import { categoryService } from '../services/catalogServices';
import { NotFoundPage } from '../pages/not-found/NotFoundPage';
import { ADMIN_LINKS, PATHS } from './paths';

function placeholder(path: string, title: string): RouteObject {
  return { path, element: <PlaceholderPage title={title} /> };
}

export const routes: RouteObject[] = [
  {
    Component: MainLayout,
    children: [
      { path: PATHS.home, Component: HomePage },
      {
        path: PATHS.catalog,
        Component: CatalogPage,
        loader: categoryService.getAll,
        HydrateFallback: CatalogLoading,
        ErrorBoundary: CatalogError,
      },
      placeholder(PATHS.category, 'Категория мебели'),
      placeholder(PATHS.product, 'Карточка изделия'),
      placeholder(PATHS.favorites, 'Избранное'),
      placeholder(PATHS.cart, 'Корзина'),
      placeholder(PATHS.checkout, 'Оформление заявки'),
      placeholder(PATHS.profile, 'Личный кабинет'),
      placeholder(PATHS.editProfile, 'Редактирование профиля'),
      placeholder(PATHS.changePassword, 'Изменение пароля'),
      placeholder(PATHS.orders, 'История заявок'),
      placeholder(PATHS.order, 'Подробности заявки'),
      { path: '*', Component: NotFoundPage },
      {
        Component: AuthLayout,
        children: [
          placeholder(PATHS.login, 'Вход'),
          placeholder(PATHS.register, 'Регистрация'),
          placeholder(PATHS.forgotPassword, 'Восстановление пароля'),
          placeholder(PATHS.resetPassword, 'Новый пароль'),
        ],
      },
    ],
  },
  {
    Component: AdminLayout,
    children: [
      ...ADMIN_LINKS.map(({ path, title }) => placeholder(path, title)),
      placeholder(PATHS.adminNewProduct, 'Добавление изделия'),
      placeholder(PATHS.adminEditProduct, 'Редактирование изделия'),
      placeholder(PATHS.adminOrder, 'Просмотр заявки'),
    ],
  },
];
