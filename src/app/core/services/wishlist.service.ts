import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, finalize, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AddToWishlistPayload,
  WishlistActionResponse,
  WishlistApiResponse,
  WishlistItem
} from '../models/wishlist.models';

@Injectable({
  providedIn: 'root'
})
export class WishlistService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Wishlist`;
  private readonly _items = signal<WishlistItem[]>([]);
  private inFlightWishlist$?: Observable<WishlistApiResponse>;

  readonly items = this._items.asReadonly();

  getWishlist(): Observable<WishlistApiResponse> {
    if (!this.inFlightWishlist$) {
      this.inFlightWishlist$ = this.http.get<WishlistApiResponse>(this.apiUrl).pipe(
        tap((response) => {
          const mapped = this.toWishlistItems(response.value);
          this._items.set(mapped);
        }),
        shareReplay({ bufferSize: 1, refCount: true }),
        finalize(() => {
          this.inFlightWishlist$ = undefined;
        })
      );
    }

    return this.inFlightWishlist$;
  }

  addToWishlist(productId: number): Observable<WishlistActionResponse> {
    const payload: AddToWishlistPayload = { productId };
    return this.http.post<WishlistActionResponse>(`${this.apiUrl}/add`, payload).pipe(
      tap(() => this.invalidateWishlistCache())
    );
  }

  removeFromWishlist(productId: number): Observable<WishlistActionResponse> {
    return this.http.delete<WishlistActionResponse>(`${this.apiUrl}/${productId}`).pipe(
      tap(() => this.invalidateWishlistCache())
    );
  }

  clearWishlist(): Observable<WishlistActionResponse> {
    return this.http.delete<WishlistActionResponse>(this.apiUrl).pipe(
      tap(() => {
        this.invalidateWishlistCache();
        this._items.set([]);
      })
    );
  }

  isInWishlist(productId: number): boolean {
    return this._items().some((item) => item.productId === productId);
  }

  setItems(items: WishlistItem[]): void {
    this._items.set(items);
  }

  invalidateWishlistCache(): void {
    this.inFlightWishlist$ = undefined;
  }

  toWishlistItems(value: unknown): WishlistItem[] {
    const rawItems = Array.isArray(value)
      ? value
      : Array.isArray((value as Record<string, unknown> | undefined)?.['items'])
        ? ((value as Record<string, unknown>)['items'] as unknown[])
        : [];

    return (rawItems as Record<string, unknown>[]).map((raw) => {
      const product = raw['product'] as Record<string, unknown> | undefined;
      const productId = Number(raw['productId'] ?? product?.['id'] ?? raw['id'] ?? 0);
      const images = raw['images'] ?? product?.['images'];
      const imageFromArray = Array.isArray(images) ? (images[0] as string) : null;

      return {
        productId,
        productName: String(raw['productName'] ?? product?.['name'] ?? raw['name'] ?? 'Product'),
        productImage:
          (raw['productImage'] as string | null) ??
          (product?.['imageUrl'] as string | null) ??
          (raw['imageUrl'] as string | null) ??
          imageFromArray,
        price: Number(raw['price'] ?? product?.['price'] ?? 0) || 0,
        discountPrice:
          (raw['discountPrice'] as number | null) ??
          (product?.['discountPrice'] as number | null) ??
          null,
        brandName: (raw['brandName'] as string | null) ?? (product?.['brandName'] as string | null) ?? null
      };
    });
  }
}
