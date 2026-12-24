import { DEFAULT_PAGE_SIZE } from '../../features/catalog/productQuery';
import type { Page } from '../../types/api.types';
import type { ProductReview, ReviewRequest } from '../../types/review.types';
import { isPage } from '../catalogValidation';
import type { ReviewService } from '../reviewService';
import { isReview } from '../reviewValidation';
import { httpRequest } from './httpClient';

function path(id: string) {
  return '/products/' + encodeURIComponent(id) + '/reviews';
}

function save(
  productId: string,
  { rating, comment }: ReviewRequest,
  token: string,
  reviewId?: string,
) {
  return httpRequest(
    path(productId) + (reviewId !== undefined ? '/' + encodeURIComponent(reviewId) : ''),
    {
      method: reviewId !== undefined ? 'PATCH' : 'POST',
      token,
      body: { rating, comment },
      validate: (value): value is ProductReview =>
        isReview(value, productId) &&
        value.isOwn &&
        (reviewId === undefined || value.id === reviewId),
    },
  );
}

export const restReviews: ReviewService = {
  getAll: (id, { page = 0, size = DEFAULT_PAGE_SIZE } = {}, token, signal) =>
    httpRequest(path(id), {
      signal,
      token,
      query: new URLSearchParams({ page: String(page), size: String(size) }),
      validate: (value): value is Page<ProductReview> =>
        isPage(value) &&
        value.content.every((review) => isReview(review, id) && (!!token || !review.isOwn)),
    }),
  create: (id, data, token) => save(id, data, token),
  update: (id, reviewId, data, token) => save(id, data, token, reviewId),
};
