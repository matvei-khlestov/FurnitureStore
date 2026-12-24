import { useCallback, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Pencil, Star } from 'lucide-react';
import { ProductRating } from '../../components/common/ProductRating';
import { Alert, Button, Spinner } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { PATHS } from '../../router/paths';
import { reviewService } from '../../services/reviewService';
import type { Product } from '../../types/product.types';
import type { ProductReview, ReviewRequest } from '../../types/review.types';
import { ReviewForm } from './ReviewForm';
import styles from './ProductReviews.module.css';

const DATE = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long' });
const PAGE_SIZE = 10;

function ReviewCard({ review, onEdit }: { review: ProductReview; onEdit?: () => void }) {
  return (
    <article className={styles.review}>
      <header>
        <h3>{review.authorName}</h3>
        <span>
          <Star aria-hidden="true" size={16} fill="currentColor" />
          {review.rating} из 5
        </span>
        <time dateTime={review.createdAt}>{DATE.format(new Date(review.createdAt))}</time>
        {Date.parse(review.updatedAt) > Date.parse(review.createdAt) && <small>Изменён</small>}
      </header>
      {review.comment && <p>{review.comment}</p>}
      {onEdit && (
        <Button variant="ghost" onClick={onEdit}>
          <Pencil size={16} aria-hidden="true" />
          Редактировать отзыв
        </Button>
      )}
    </article>
  );
}

interface ReviewListProps {
  id: string;
  onChanged: () => void;
}

function ReviewList({ id, onChanged }: ReviewListProps) {
  const { user, accessToken } = useAuth();
  const canReview = user?.role === 'USER' && !!accessToken;
  const { pathname } = useLocation();
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<ProductReview>();
  const [notice, setNotice] = useState('');
  const request = useCallback(
    (signal: AbortSignal) =>
      reviewService.getAll(id, { page, size: PAGE_SIZE }, accessToken, signal),
    [id, accessToken, page],
  );
  const { data: reviews, error, retry } = useRequest(request);
  async function save(values: ReviewRequest) {
    if (!canReview || !accessToken) throw new Error('Войдите в аккаунт.');
    if (editing) await reviewService.update(id, editing.id, values, accessToken);
    else await reviewService.create(id, values, accessToken);
    setNotice(editing ? 'Изменения сохранены.' : 'Отзыв опубликован.');
    setEditing(undefined);
    if (!editing) setPage(0);
    retry();
    onChanged();
  }

  if (error)
    return (
      <>
        <Alert variant="error">Не удалось загрузить отзывы.</Alert>
        <Button variant="secondary" onClick={retry}>
          Повторить загрузку отзывов
        </Button>
      </>
    );
  if (!reviews) return <Spinner label="Загрузка отзывов" />;
  return (
    <>
      {notice && <Alert variant="success">{notice}</Alert>}
      {reviews.totalElements === 0 && <p>Пока нет отзывов об этом изделии.</p>}
      {reviews.content.map((review) =>
        editing?.id === review.id ? (
          <ReviewForm
            key={review.id}
            review={editing}
            onSave={save}
            onCancel={() => setEditing(undefined)}
          />
        ) : (
          <ReviewCard
            key={review.id}
            review={review}
            onEdit={
              canReview && review.isOwn
                ? () => {
                    setNotice('');
                    setEditing(review);
                  }
                : undefined
            }
          />
        ),
      )}
      {reviews.totalPages > 1 && (
        <nav className={styles.controls} aria-label="Страницы отзывов">
          <Button
            variant="secondary"
            disabled={!page || !!editing}
            onClick={() => setPage(page - 1)}
          >
            Назад
          </Button>
          <span>
            {page + 1} из {reviews.totalPages}
          </span>
          <Button
            variant="secondary"
            disabled={page >= reviews.totalPages - 1 || !!editing}
            onClick={() => setPage(page + 1)}
          >
            Далее
          </Button>
        </nav>
      )}
      {!user && (
        <p>
          <Link to={PATHS.login} state={{ from: pathname + '#reviews' }}>
            Войдите в аккаунт
          </Link>
          , чтобы оставить отзыв.
        </p>
      )}
      {canReview && page === 0 && !reviews.content.some((review) => review.isOwn) && (
        <ReviewForm onSave={save} />
      )}
    </>
  );
}

export function ProductReviews({
  product,
  onChanged,
}: {
  product: Product;
  onChanged: () => void;
}) {
  const { user, isInitializing } = useAuth();
  return (
    <section id="reviews" aria-labelledby="reviews-title" className={styles.section}>
      <div className={styles.heading}>
        <h2 id="reviews-title">Отзывы покупателей</h2>
        <ProductRating averageRating={product.averageRating} reviewCount={product.reviewCount} />
      </div>
      {isInitializing ? (
        <Spinner label="Проверка сессии" />
      ) : (
        <ReviewList key={user?.id} id={product.id} onChanged={onChanged} />
      )}
    </section>
  );
}
