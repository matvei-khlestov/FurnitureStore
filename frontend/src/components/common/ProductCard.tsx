import { ArrowUpRight, Heart, ImageOff, ShoppingCart } from 'lucide-react';
import { generatePath, Link } from 'react-router-dom';
import { PATHS } from '../../router/paths';
import type { ProductFinish } from '../../services/productSketch';
import type { ProductSummary } from '../../types/product.types';
import { formatPrice } from '../../utils/formatPrice';
import { ProductSketch } from './ProductSketch';
import { ProductRating } from './ProductRating';
import { IconButton } from '../ui';
import styles from './ProductCard.module.css';

interface ProductCardProps extends ProductFinish {
  product: ProductSummary;
  priority?: boolean;
}

export function ProductCard({ product, priority, color, material }: ProductCardProps) {
  const { id, name, mainImageUrl, basePrice } = product;
  const params = new URLSearchParams();
  if (material) params.set('materialId', material.id);
  if (color) params.set('colorId', color.id);
  const fallback = (
    <div className={styles.fallback}>
      <ImageOff size={32} strokeWidth={1.4} aria-hidden="true" />
      Изображение недоступно
    </div>
  );
  return (
    <article className={styles.card}>
      <Link
        to={{ pathname: generatePath(PATHS.product, { productId: id }), search: params.toString() }}
        className={styles.product}
      >
        <div className={styles.image}>
          {mainImageUrl ? (
            <ProductSketch
              url={mainImageUrl}
              color={color}
              material={material}
              alt={name}
              loading={priority ? 'eager' : 'lazy'}
              fallback={fallback}
            />
          ) : (
            fallback
          )}
        </div>
        <p className={styles.price}>от {formatPrice(basePrice)}</p>
        <h2>{name}</h2>
        <ProductRating
          className={styles.rating}
          averageRating={product.averageRating}
          reviewCount={product.reviewCount}
        />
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
