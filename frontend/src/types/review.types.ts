import type { Timestamps } from './api.types';

export type Rating = 1 | 2 | 3 | 4 | 5;

export interface ReviewRequest {
  rating: Rating;
  comment?: string | null;
}

export interface ProductReview extends ReviewRequest, Timestamps {
  id: string;
  productId: string;
  authorName: string;
  isOwn: boolean;
  comment: string | null;
}
