import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../../features/catalog/productQuery';
import type { ProductReview, ReviewRequest } from '../../types/review.types';
import { ApiError } from '../api/ApiError';
import type { ReviewService } from '../reviewService';
import { isRating } from '../reviewValidation';
import { sessionUser } from './mockAuth';
import { requireActiveProduct } from './mockCatalog';
import { tokenDigest } from './mockCredentials';
import { mockStore } from './mockStore';
import type { MockState, StoredReview } from './seed';

function publicReview(review: StoredReview, state: MockState, viewerId?: string): ProductReview {
  const { userId, id, productId, rating, comment, createdAt, updatedAt } = review;
  const author = state.users.find((user) => user.id === userId);
  if (!author) throw new Error('Не удалось определить автора отзыва.');
  return {
    id,
    productId,
    rating,
    comment,
    createdAt,
    updatedAt,
    isOwn: userId === viewerId,
    authorName: author.firstName + ' ' + author.lastName.slice(0, 1) + '.',
  };
}

function reviewError(
  productId: string,
  status: number,
  code: string,
  message: string,
  reviewId?: string,
  cause?: unknown,
) {
  return new ApiError(
    {
      status,
      code,
      message,
      path: '/api/products/' + productId + '/reviews' + (reviewId ? '/' + reviewId : ''),
    },
    cause,
  );
}

function requestFailure(cause: unknown, productId: string, reviewId?: string) {
  if (cause instanceof ApiError) {
    if (cause.path.includes('/reviews')) return cause;
    return reviewError(productId, cause.status, cause.code, cause.message, reviewId, cause);
  }
  return reviewError(
    productId,
    500,
    'INTERNAL_ERROR',
    'Не удалось обработать отзывы.',
    reviewId,
    cause,
  );
}

async function save(productId: string, data: ReviewRequest, token: string, reviewId?: string) {
  const digest = await tokenDigest(token);
  return mockStore
    .update((state) => {
      const user = sessionUser(state, digest);
      if (user.role !== 'USER')
        throw reviewError(
          productId,
          403,
          'ACCESS_DENIED',
          'Оставлять отзывы могут только покупатели.',
          reviewId,
        );
      const userId = user.id;
      requireActiveProduct(state, productId);
      if (!isRating(data.rating) || (data.comment != null && typeof data.comment !== 'string')) {
        throw reviewError(
          productId,
          400,
          'VALIDATION_ERROR',
          'Проверьте текст отзыва и выберите оценку от 1 до 5.',
          reviewId,
        );
      }
      const now = new Date().toISOString();
      const values = { rating: data.rating, comment: data.comment?.trim() || null, updatedAt: now };
      if (reviewId !== undefined) {
        const review = state.reviews.find(
          (entry) => entry.id === reviewId && entry.productId === productId,
        );
        if (!review)
          throw reviewError(productId, 404, 'RESOURCE_NOT_FOUND', 'Отзыв не найден.', reviewId);
        if (review.userId !== userId)
          throw reviewError(
            productId,
            403,
            'ACCESS_DENIED',
            'Можно изменить только свой отзыв.',
            reviewId,
          );
        Object.assign(review, values);
        return publicReview(review, state, userId);
      }
      if (state.reviews.some((entry) => entry.productId === productId && entry.userId === userId)) {
        throw reviewError(
          productId,
          409,
          'REVIEW_ALREADY_EXISTS',
          'Вы уже оставили отзыв об этом изделии.',
        );
      }
      const lastId = state.reviews.reduce(
        (max, entry) => (BigInt(entry.id) > max ? BigInt(entry.id) : max),
        0n,
      );
      const review = { id: String(lastId + 1n), productId, userId, ...values, createdAt: now };
      state.reviews.unshift(review);
      return publicReview(review, state, userId);
    })
    .catch((cause: unknown) => {
      throw requestFailure(cause, productId, reviewId);
    });
}

export const mockReviews: ReviewService = {
  async getAll(productId, { page = 0, size = DEFAULT_PAGE_SIZE } = {}, token, signal) {
    const digest = token ? await tokenDigest(token) : undefined;
    return mockStore
      .read((state) => {
        const viewerId = digest ? sessionUser(state, digest).id : undefined;
        requireActiveProduct(state, productId);
        if (
          !Number.isSafeInteger(page) ||
          page < 0 ||
          !Number.isInteger(size) ||
          size <= 0 ||
          size > MAX_PAGE_SIZE
        )
          throw reviewError(productId, 400, 'VALIDATION_ERROR', 'Некорректная страница отзывов.');
        const entries = state.reviews.filter((review) => review.productId === productId);
        return {
          page,
          size,
          totalElements: entries.length,
          totalPages: Math.ceil(entries.length / size),
          content: entries
            .slice(page * size, (page + 1) * size)
            .map((entry) => publicReview(entry, state, viewerId)),
        };
      }, signal)
      .catch((cause: unknown) => {
        if (signal?.aborted) throw cause;
        throw requestFailure(cause, productId);
      });
  },
  create: (productId, data, token) => save(productId, data, token),
  update: (productId, reviewId, data, token) => save(productId, data, token, reviewId),
};
