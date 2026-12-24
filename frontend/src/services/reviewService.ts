import { USE_MOCK_API } from '../config/env';
import type { Page, PageQuery } from '../types/api.types';
import type { ProductReview, ReviewRequest } from '../types/review.types';
import { restReviews } from './api/restReviews';
import { mockReviews } from './mock/mockReviews';

export interface ReviewService {
  getAll(
    productId: string,
    query?: PageQuery,
    token?: string,
    signal?: AbortSignal,
  ): Promise<Page<ProductReview>>;
  create(productId: string, data: ReviewRequest, token: string): Promise<ProductReview>;
  update(
    productId: string,
    reviewId: string,
    data: ReviewRequest,
    token: string,
  ): Promise<ProductReview>;
}
export const reviewService: ReviewService = USE_MOCK_API ? mockReviews : restReviews;
