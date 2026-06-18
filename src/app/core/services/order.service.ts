import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateOrderDto, OrderApiResponse, OrdersApiResponse } from '../models/order.models';
import { ApiResponse } from '../models/auth.models';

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

  // Admin operations
  updateOrderStatus(orderId: number, status: string): Observable<ApiResponse<any>> {
    return this.http.put<ApiResponse<any>>(`${this.apiUrl}/${orderId}/status`, { status });
  }
}
