import { ApiResponse } from './auth.models';

export interface WishlistItem {
  productId: number;
  productName: string;
  productImage: string | null;
  price: number;
  discountPrice: number | null;
  brandName: string | null;
}

export interface AddToWishlistPayload {
  productId: number;
}

export type WishlistApiResponse = ApiResponse<unknown>;
export type WishlistActionResponse = ApiResponse<boolean>;
