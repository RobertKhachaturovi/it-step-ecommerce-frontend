import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Brand, BrandsApiResponse } from '../models/brand.models';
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
}
