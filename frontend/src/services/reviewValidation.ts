import type { ProductReview, Rating } from '../types/review.types';
import { hasDates, isRow, isText } from './validation';

export function isRating(value: unknown): value is Rating {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}
export function isReview(value: unknown, productId: string): value is ProductReview {
  return (
    isRow(value) &&
    typeof value.id === 'string' &&
    /^\d+$/.test(value.id) &&
    value.productId === productId &&
    typeof value.isOwn === 'boolean' &&
    typeof value.authorName === 'string' &&
    isRating(value.rating) &&
    isText(value.comment) &&
    hasDates(value) &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    Number.isFinite(Date.parse(value.updatedAt))
  );
}
