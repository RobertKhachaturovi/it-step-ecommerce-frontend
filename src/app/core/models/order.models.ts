import { ApiResponse } from './auth.models';

export interface CreateOrderDto {
  shippingAddress: string;
  phoneNumber: string;
}

export type OrderApiResponse = ApiResponse<unknown>;
export type OrdersApiResponse = ApiResponse<unknown[]>;
