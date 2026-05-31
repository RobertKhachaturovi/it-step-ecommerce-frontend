import { ApiResponse } from './auth.models';

export interface CartItem {
  id: number;
  productId: number;
  productName: string;
  productImage: string | null;
  price: number;
  quantity: number;
  selectedSize: string | null;
  selectedColor: string | null;
  totalPrice: number;
}

export interface Cart {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
}

export interface AddToCartPayload {
  productId: number;
  quantity: number;
  selectedSize?: string | null;
  selectedColor?: string | null;
}

export interface UpdateCartItemPayload {
  cartItemId: number;
  quantity: number;
}

export type CartApiResponse = ApiResponse<unknown>;
export type CartActionResponse = ApiResponse<unknown>;
