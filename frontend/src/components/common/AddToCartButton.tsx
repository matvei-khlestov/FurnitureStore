import { useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { generatePath, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { PATHS } from '../../router/paths';
import type { ProductConfiguration } from '../../types/product.types';
import { Button, IconButton, Modal } from '../ui';
import styles from './AddToCartButton.module.css';

interface AddToCartProps {
  product: { id: string; name: string };
  configuration?: ProductConfiguration | null;
  previewPrice?: number;
  materialId?: string;
  colorId?: string;
}

export function AddToCartButton({
  product,
  configuration,
  materialId,
  colorId,
  previewPrice,
}: AddToCartProps) {
  const { user, isInitializing } = useAuth();
  const { add, isAdding, loading, clearing, error, reload } = useCart();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState(false);
  const admin = user?.role === 'ADMIN';
  const label = admin
    ? 'Корзина доступна только покупателям'
    : error
      ? 'Повторить загрузку корзины'
      : 'Добавить в корзину · ' + product.name;

  async function handleClick() {
    if (!user) {
      setPrompt(true);
      return;
    }
    if (error) {
      reload();
      return;
    }
    if (configuration === null) return;
    const result = await add({
      productId: product.id,
      configuration,
      materialId,
      colorId,
      previewPrice,
    });
    if (
      result.status === 'configure' &&
      window.location.pathname === pathname &&
      window.location.search === search
    ) {
      const params = new URLSearchParams();
      if (materialId) params.set('materialId', materialId);
      if (colorId) params.set('colorId', colorId);
      void navigate({
        pathname: generatePath(PATHS.product, { productId: product.id }),
        search: params.toString(),
      });
    }
  }

  const props = {
    title: label,
    disabled: admin || isInitializing || loading || clearing || configuration === null,
    loading: isAdding(product.id),
    onClick: () => void handleClick(),
  };
  return (
    <>
      {configuration === undefined ? (
        <IconButton {...props} icon={ShoppingCart} label={label} />
      ) : (
        <Button {...props} aria-label={label}>
          {!props.loading && <ShoppingCart size={19} aria-hidden="true" />}
          {error ? 'Повторить загрузку' : 'В корзину'}
        </Button>
      )}
      {prompt && !user && (
        <Modal open title="Добавить изделие в корзину" onClose={() => setPrompt(false)}>
          <p>Войдите в аккаунт покупателя, чтобы добавить изделие в корзину.</p>
          <div className={styles.actions}>
            <Button
              onClick={() =>
                void navigate(PATHS.login, {
                  state: { from: pathname + search + hash, selection: configuration },
                })
              }
            >
              Войти
            </Button>
            <Button variant="ghost" onClick={() => setPrompt(false)}>
              Отмена
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
