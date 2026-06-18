import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product, ProductApiResponse, ProductCategoriesApiResponse, ProductsApiResponse } from '../models/product.models';
import { ApiResponse } from '../models/auth.models';
import { HttpRequestCache, HttpSharedCache } from '../http/http-cache.util';

export interface ProductQueryParams {
  categoryId?: number;
  categoryIds?: string;
  brandId?: number;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  sizes?: string;
  color?: string;
  colors?: string;
  gender?: string;
  material?: string;
  country?: string;
  minRating?: number;
  inStock?: boolean;
  discountOnly?: boolean;
  isFeatured?: boolean;
  isOnSale?: boolean;
  searchQuery?: string;
  sortBy?: string;
  page?: number;
  pageSize?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Products`;
  private readonly productCache = new HttpRequestCache<ProductsApiResponse>();
  private readonly productByIdCache = new HttpRequestCache<ProductApiResponse>();
  private readonly sharedCache = new HttpSharedCache<ProductCategoriesApiResponse>();

  getProducts(query: ProductQueryParams = {}): Observable<ProductsApiResponse> {
    const params = this.buildParams(query);
    const cacheKey = params.toString();

    return this.productCache.get(cacheKey, () =>
      this.http.get<ProductsApiResponse>(this.apiUrl, { params })
    );
  }

  getProductById(id: number): Observable<ProductApiResponse> {
    return this.productByIdCache.get(String(id), () =>
      this.http.get<ProductApiResponse>(`${this.apiUrl}/${id}`)
    );
  }

  getCategories(): Observable<ProductCategoriesApiResponse> {
    return this.sharedCache.get('categories', () =>
      this.http.get<ProductCategoriesApiResponse>(`${this.apiUrl}/categories`)
    );
  }

  invalidateProductLists(): void {
    this.productCache.invalidate();
  }

  invalidateProduct(id: number): void {
    this.productByIdCache.invalidate(String(id));
  }

  // Admin CRUD operations
  createProduct(product: Partial<Product>): Observable<ProductApiResponse> {
    this.invalidateProductLists();
    return this.http.post<ProductApiResponse>(this.apiUrl, product);
  }

  updateProduct(id: number, product: Partial<Product>): Observable<ProductApiResponse> {
    this.invalidateProduct(id);
    this.invalidateProductLists();
    return this.http.put<ProductApiResponse>(`${this.apiUrl}/${id}`, product);
  }

  deleteProduct(id: number): Observable<ApiResponse<boolean>> {
    this.invalidateProduct(id);
    this.invalidateProductLists();
    return this.http.delete<ApiResponse<boolean>>(`${this.apiUrl}/${id}`);
  }

  private buildParams(query: ProductQueryParams): HttpParams {
    let params = new HttpParams();
    const safeQuery: ProductQueryParams = {
      page: 1,
      pageSize: 12,
      ...query
    };

    Object.entries(safeQuery).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') {
        return;
      }
      params = params.set(key, String(value));
    });

    return params;
  }
}
