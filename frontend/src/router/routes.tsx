import type { RouteObject } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { MainLayout } from '../layouts/MainLayout';
import { PlaceholderPage } from '../pages/PlaceholderPage';
import { Spinner } from '../components/ui';
import { HomePage } from '../pages/home/HomePage';
import { CatalogError, CatalogLoading, CatalogPage } from '../pages/catalog/CatalogPage';
import { categoryService } from '../services/catalogServices';
import { loadCatalogOptions } from '../features/catalog/loadCatalogOptions';
import { NotFoundPage } from '../pages/not-found/NotFoundPage';
import { CUSTOMER_ROUTES, PATHS } from './paths';
import { AdminRoute, GuestRoute, ProtectedRoute } from './RouteGuards';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';

function placeholder(path: string, title: string): RouteObject {
  return { path, element: <PlaceholderPage title={title} /> };
}

export const routes: RouteObject[] = [
  {
    Component: MainLayout,
    children: [
      {
        path: PATHS.home,
        Component: HomePage,
        loader: () => ({ categories: categoryService.getAll() }),
      },
      {
        path: PATHS.category + '?',
        Component: CatalogPage,
        loader: loadCatalogOptions,
        shouldRevalidate: ({ currentUrl, nextUrl }) => currentUrl.href === nextUrl.href,
        HydrateFallback: CatalogLoading,
        ErrorBoundary: CatalogError,
      },
      {
        path: PATHS.product,
        lazy: async () => ({
          Component: (await import('../pages/product-details/ProductDetailsPage'))
            .ProductDetailsPage,
        }),
        HydrateFallback: () => <Spinner label="Загрузка изделия" />,
      },
      {
        Component: ProtectedRoute,
        children: CUSTOMER_ROUTES.map(({ path, title }) => {
          if (path === PATHS.profile || path === PATHS.editProfile || path === PATHS.changePassword)
            return {
              path,
              lazy: async () => ({
                Component: (await import('../pages/profile/ProfilePage')).ProfilePage,
              }),
              HydrateFallback: () => <Spinner label="Загрузка профиля" />,
            };
          if (path === PATHS.orders || path === PATHS.order)
            return {
              path,
              lazy: async () => ({
                Component: (await import('../pages/orders/OrdersPage')).OrdersPage,
              }),
              HydrateFallback: () => <Spinner label="Загрузка заявок" />,
            };
          if (path === PATHS.checkout)
            return {
              path,
              lazy: async () => ({
                Component: (await import('../pages/checkout/CheckoutPage')).CheckoutPage,
              }),
              HydrateFallback: () => <Spinner label="Загрузка оформления" />,
            };
          if (path === PATHS.cart)
            return {
              path,
              lazy: async () => ({ Component: (await import('../pages/cart/CartPage')).CartPage }),
              HydrateFallback: () => <Spinner label="Загрузка корзины" />,
            };
          if (path === PATHS.favorites)
            return {
              path,
              lazy: async () => ({
                Component: (await import('../pages/favorites/FavoritesPage')).FavoritesPage,
              }),
              HydrateFallback: () => <Spinner label="Загрузка избранного" />,
            };
          return placeholder(path, title);
        }),
      },
      { path: '*', Component: NotFoundPage },
      {
        Component: AuthLayout,
        children: [
          {
            Component: GuestRoute,
            children: [
              { path: PATHS.login, Component: LoginPage },
              { path: PATHS.register, Component: RegisterPage },
            ],
          },
          { path: PATHS.forgotPassword, Component: ForgotPasswordPage },
          { path: PATHS.resetPassword, Component: ResetPasswordPage },
        ],
      },
    ],
  },
  {
    Component: ProtectedRoute,
    children: [
      {
        Component: AdminRoute,
        children: [
          {
            lazy: async () => ({ Component: (await import('../layouts/AdminLayout')).AdminLayout }),
            HydrateFallback: () => <Spinner label="Загрузка панели администратора" />,
            children: [
              {
                path: PATHS.admin,
                lazy: async () => ({
                  Component: (await import('../pages/admin/AdminPage')).AdminPage,
                }),
              },
              {
                path: PATHS.adminProducts,
                lazy: async () => ({
                  Component: (await import('../pages/admin/ProductsPage')).ProductsPage,
                }),
              },
              ...[PATHS.adminCategories, PATHS.adminMaterials, PATHS.adminColors].map((path) => ({
                path,
                lazy: async () => ({
                  Component: (await import('../pages/admin/DirectoryPage')).DirectoryPage,
                }),
              })),
              ...[PATHS.adminNewProduct, PATHS.adminEditProduct].map((path) => ({
                path,
                lazy: async () => ({
                  Component: (await import('../pages/admin/ProductEditorPage')).ProductEditorPage,
                }),
              })),
              placeholder(PATHS.adminOrders, 'Заявки'),
              placeholder(PATHS.adminUsers, 'Покупатели'),
              placeholder(PATHS.adminStatistics, 'Статистика'),
              placeholder(PATHS.adminOrder, 'Просмотр заявки'),
            ],
          },
        ],
      },
    ],
  },
];
