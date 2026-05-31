import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { CreateOrderDto, OrderApiResponse, OrdersApiResponse } from '../models/order.models';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Orders`;

  createOrder(payload: CreateOrderDto) {
    return this.http.post<OrderApiResponse>(this.apiUrl, payload);
  }

  getOrders() {
    return this.http.get<OrdersApiResponse>(this.apiUrl);
  }

  getOrderById(orderId: number) {
    return this.http.get<OrderApiResponse>(`${this.apiUrl}/${orderId}`);
  }
}
