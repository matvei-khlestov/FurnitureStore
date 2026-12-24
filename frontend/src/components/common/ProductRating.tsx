import { Star } from 'lucide-react';
import type { ProductSummary } from '../../types/product.types';
import { formatCount } from '../../utils/formatCount';
import styles from './ProductRating.module.css';

export function ProductRating({
  averageRating,
  reviewCount,
  className = '',
}: Pick<ProductSummary, 'averageRating' | 'reviewCount'> & { className?: string }) {
  const rating = averageRating.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
  return (
    <span className={styles.rating + ' ' + className}>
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
    </span>
  );
}
