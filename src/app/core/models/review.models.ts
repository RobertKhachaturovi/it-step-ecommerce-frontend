import { ApiResponse } from './auth.models';

export interface Review {
  id: number;
  rating: number;
  comment: string;
  productId: number;
  userId: number;
  userName: string;
  createdAt: string;
}

export interface CreateReviewDto {
  rating: number;
  comment: string;
  productId: number;
}

export type ReviewsApiResponse = ApiResponse<Review[]>;
export type ReviewApiResponse = ApiResponse<Review>;
