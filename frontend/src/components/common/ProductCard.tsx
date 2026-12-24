import { useState } from 'react';
import { ArrowUpRight, Heart, ImageOff, ShoppingCart, Star } from 'lucide-react';
import { generatePath, Link } from 'react-router-dom';
import { PATHS } from '../../router/paths';
import type { ProductSummary } from '../../types/product.types';
import { formatPrice } from '../../utils/formatPrice';
import { formatCount } from '../../utils/formatCount';
import { IconButton } from '../ui';
import styles from './ProductCard.module.css';

function ProductRating({
  averageRating,
  reviewCount,
}: Pick<ProductSummary, 'averageRating' | 'reviewCount'>) {
  const rating = averageRating.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
  return (
    <p className={styles.rating}>
      <Star aria-hidden="true" size={16} fill={reviewCount ? 'currentColor' : 'none'} />
      {reviewCount ? (
        <>
          <strong aria-label={'Средняя оценка ' + rating + ' из 5'}>{rating}</strong>
          <span aria-hidden="true">·</span>
          {formatCount(reviewCount, 'отзыв', 'отзыва', 'отзывов')}
        </>
      ) : (
        'Пока нет отзывов'
      )}
    </p>
  );
}

interface ProductCardProps {
  product: ProductSummary;
  priority?: boolean;
}

export function ProductCard({ product, priority }: ProductCardProps) {
  const { id, name, mainImageUrl, basePrice } = product;
  const [failedUrl, setFailedUrl] = useState<string>();
  return (
    <article className={styles.card}>
      <Link to={generatePath(PATHS.product, { productId: id })} className={styles.product}>
        <div className={styles.image}>
          {mainImageUrl && mainImageUrl !== failedUrl ? (
            <img
              src={mainImageUrl}
              alt={name}
              width="380"
              height="240"
              loading={priority ? 'eager' : 'lazy'}
              onError={() => setFailedUrl(mainImageUrl)}
            />
          ) : (
            <div className={styles.fallback}>
              <ImageOff size={32} strokeWidth={1.4} aria-hidden="true" />
              Изображение недоступно
            </div>
          )}
        </div>
        <p className={styles.price}>от {formatPrice(basePrice)}</p>
        <h2>{name}</h2>
        <ProductRating averageRating={product.averageRating} reviewCount={product.reviewCount} />
        <span className={styles.details}>
          Подробнее <ArrowUpRight size={17} aria-hidden="true" />
        </span>
      </Link>
      <div className={styles.actions}>
        <IconButton
          icon={Heart}
          disabled
          label="Добавить в избранное — пока недоступно"
          title="Избранное пока недоступно"
        />
        <IconButton
          icon={ShoppingCart}
          disabled
          label="Добавить в корзину — пока недоступно"
          title="Корзина пока недоступна"
        />
      </div>
    </article>
  );
}
