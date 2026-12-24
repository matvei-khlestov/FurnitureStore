import { Star } from 'lucide-react';
import { Alert, Button, Textarea } from '../../components/ui';
import { fieldText, useForm } from '../../hooks/useForm';
import { ApiError } from '../../services/api/ApiError';
import { isRating } from '../../services/reviewValidation';
import type { ProductReview, ReviewRequest } from '../../types/review.types';
import styles from './ProductReviews.module.css';

function describeError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409) return 'Вы уже оставили отзыв об этом изделии.';
    if (error.status === 401) return 'Войдите в аккаунт ещё раз, чтобы оставить отзыв.';
    if (error.status === 403) return 'Недостаточно прав для изменения отзыва.';
    if (error.status === 404) return 'Отзыв или изделие больше недоступны.';
  }
  return 'Не удалось сохранить отзыв. Повторите попытку.';
}

interface ReviewFormProps {
  review?: ProductReview;
  onCancel?: () => void;
  onSave: (data: ReviewRequest) => Promise<void>;
}

export function ReviewForm({ review, onCancel, onSave }: ReviewFormProps) {
  const { formProps, loading, error, errors } = useForm(
    (form) => {
      const value = Number(fieldText(form, 'rating'));
      return {
        rating: isRating(value) ? value : undefined,
        comment: fieldText(form, 'comment').trim() || null,
      };
    },
    (data) => (data.rating ? [] : [{ field: 'rating', message: 'Выберите оценку от 1 до 5.' }]),
    async ({ rating, comment }) => {
      if (rating) await onSave({ rating, comment });
    },
    describeError,
  );
  return (
    <form {...formProps} className={styles.form} aria-label="Ваш отзыв">
      <h3>{review ? 'Изменить отзыв' : 'Оставить отзыв'}</h3>
      <fieldset disabled={loading} aria-describedby={errors.rating ? 'rating-error' : undefined}>
        <legend>Ваша оценка *</legend>
        <div className={styles.stars}>
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value}>
              <input
                type="radio"
                name="rating"
                value={value}
                required
                defaultChecked={value === review?.rating}
                aria-label={value + ' из 5'}
                aria-invalid={!!errors.rating}
                aria-describedby={errors.rating ? 'rating-error' : undefined}
              />
              <Star size={29} strokeWidth={1.6} aria-hidden="true" />
            </label>
          ))}
        </div>
        {errors.rating && (
          <p id="rating-error" role="alert" className={styles.error}>
            {errors.rating}
          </p>
        )}
      </fieldset>
      <Textarea
        rows={4}
        label="Комментарий (необязательно)"
        placeholder="Расскажите о вашем впечатлении от изделия"
        name="comment"
        error={errors.comment}
        disabled={loading}
        defaultValue={review?.comment ?? ''}
      />
      {error && <Alert variant="error">{error}</Alert>}
      <div className={styles.controls}>
        <Button type="submit" loading={loading}>
          {review ? 'Сохранить изменения' : 'Опубликовать отзыв'}
        </Button>
        {review && (
          <Button variant="ghost" disabled={loading} onClick={onCancel}>
            Отменить
          </Button>
        )}
      </div>
    </form>
  );
}
