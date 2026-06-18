import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { signal, computed } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/auth.models';

export interface AdminStatistics {
  totalProducts: number;
  totalOrders: number;
  totalUsers: number;
  totalRevenue: number;
  pendingOrders: number;
  lowStockProducts: number;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  parentCategoryId: number | null;
  parentCategoryName: string | null;
  subCategories: Category[];
}

export interface Coupon {
  id: number;
  code: string;
  discountPercentage: number;
  expiryDate: string;
  isActive: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  private _statistics = signal<AdminStatistics | null>(null);
  private _isLoading = signal(false);

  statistics = computed(() => this._statistics());
  isLoading = computed(() => this._isLoading());

  getStatistics() {
    this._isLoading.set(true);
    return this.http.get<ApiResponse<AdminStatistics>>(`${this.apiUrl}/Admin/statistics`);
  }

  // Category management
  getCategories() {
    return this.http.get<ApiResponse<Category[]>>(`${this.apiUrl}/Products/categories`);
  }

  createCategory(data: { name: string; description: string; parentCategoryId?: number }) {
    return this.http.post<ApiResponse<number>>(`${this.apiUrl}/Products/categories`, data);
  }

  getCategory(id: number) {
    return this.http.get<ApiResponse<Category>>(`${this.apiUrl}/Products/categories/${id}`);
  }

  // Coupon management
  getCoupons() {
    return this.http.get<ApiResponse<Coupon[]>>(`${this.apiUrl}/Coupons`);
  }

  createCoupon(data: { code: string; discountPercentage: number; expiryDate: string }) {
    return this.http.post<ApiResponse<number>>(`${this.apiUrl}/Coupons`, data);
  }

  validateCoupon(code: string) {
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/Coupons/validate`, { code });
  }

  deleteCoupon(id: number) {
    return this.http.delete<ApiResponse<boolean>>(`${this.apiUrl}/Coupons/${id}`);
  }

  setLoading(loading: boolean) {
    this._isLoading.set(loading);
  }
}
