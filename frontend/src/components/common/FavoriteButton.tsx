import { useEffect, useState } from 'react';
import { Heart, RefreshCw } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useFavorites } from '../../hooks/useFavorites';
import { PATHS } from '../../router/paths';
import type { Product, ProductSummary } from '../../types/product.types';
import { Button, IconButton, Modal } from '../ui';
import styles from './FavoriteButton.module.css';

interface FavoriteButtonProps {
  product: Product | ProductSummary;
  iconOnly?: boolean;
}

function LoginPrompt({ onClose }: { onClose: () => void }) {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  return (
    <Modal open onClose={onClose} title="Сохранить изделие в избранном">
      <p>Войдите в аккаунт покупателя, чтобы сохранять понравившиеся изделия.</p>
      <div className={styles.actions}>
        <Button
          onClick={() => void navigate(PATHS.login, { state: { from: pathname + search + hash } })}
        >
          Войти
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Отмена
        </Button>
      </div>
    </Modal>
  );
}

export function FavoriteButton({ product, iconOnly }: FavoriteButtonProps) {
  const { id: productId, name } = product;
  const { user, isInitializing } = useAuth();
  const { isFavorite, isPending, loading, error, toggle, reload, syncRating } = useFavorites();
  const [prompt, setPrompt] = useState(false);
  const selected = isFavorite(productId);
  const busy = isPending(productId);
  const admin = user?.role === 'ADMIN';
  const action = selected ? 'Удалить из избранного' : 'Добавить в избранное';
  const label = admin
    ? 'Избранное доступно только покупателям'
    : error
      ? 'Повторить загрузку избранного'
      : action + ' · ' + name;

  // Product details are refreshed after a review is published or edited.
  useEffect(() => {
    if (selected && 'images' in product) syncRating(product);
  }, [product, selected, syncRating]);

  function handleClick() {
    if (!user) setPrompt(true);
    else if (error) reload();
    else void toggle(productId);
  }

  const props = {
    title: label,
    'aria-pressed': selected,
    disabled: isInitializing || admin || loading,
    loading: busy,
    onClick: handleClick,
    className: styles.favorite,
  };
  const Icon = error ? RefreshCw : Heart;

  return (
    <>
      {iconOnly ? (
        <IconButton {...props} icon={Icon} label={label} />
      ) : (
        <Button {...props} variant="ghost" aria-label={label}>
          {!busy && <Icon size={20} aria-hidden="true" />}
          {error ? 'Повторить загрузку' : selected ? 'В избранном' : 'В избранное'}
        </Button>
      )}
      {prompt && !user && <LoginPrompt onClose={() => setPrompt(false)} />}
    </>
  );
}
