import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Brand, BrandsApiResponse } from '../models/brand.models';
import { ApiResponse } from '../models/auth.models';
import { HttpSharedCache } from '../http/http-cache.util';

@Injectable({
  providedIn: 'root'
})
export class BrandService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Brands`;
  private readonly sharedCache = new HttpSharedCache<Brand[]>();

  private readonly _brands = signal<Brand[]>([]);
  readonly brands = this._brands.asReadonly();

  getBrands(force = false): Observable<Brand[]> {
    if (force) {
      this.sharedCache.invalidate('brands');
    }

    return this.sharedCache.get('brands', () =>
      this.http.get<BrandsApiResponse>(this.apiUrl).pipe(
        map((response) => response.value ?? []),
        tap((brands) => this._brands.set(brands))
      )
    );
  }

  // Admin CRUD operations
  createBrand(brand: Partial<Brand>): Observable<ApiResponse<number>> {
    this.sharedCache.invalidate('brands');
    return this.http.post<ApiResponse<number>>(this.apiUrl, brand);
  }

  updateBrand(id: number, brand: Partial<Brand>): Observable<ApiResponse<boolean>> {
    this.sharedCache.invalidate('brands');
    return this.http.put<ApiResponse<boolean>>(`${this.apiUrl}/${id}`, brand);
  }

  deleteBrand(id: number): Observable<ApiResponse<boolean>> {
    this.sharedCache.invalidate('brands');
    return this.http.delete<ApiResponse<boolean>>(`${this.apiUrl}/${id}`);
  }

  getBrand(id: number): Observable<ApiResponse<Brand>> {
    return this.http.get<ApiResponse<Brand>>(`${this.apiUrl}/${id}`);
  }
}
