import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, finalize, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AddToCartPayload,
  Cart,
  CartActionResponse,
  CartApiResponse,
  CartItem,
  UpdateCartItemPayload
} from '../models/cart.models';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Cart`;
  private readonly _cart = signal<Cart | null>(null);
  private inFlightCart$?: Observable<CartApiResponse>;

  readonly cart = this._cart.asReadonly();

  getCart(): Observable<CartApiResponse> {
    if (!this.inFlightCart$) {
      this.inFlightCart$ = this.http.get<CartApiResponse>(this.apiUrl).pipe(
        tap((response) => {
          const mapped = this.toCart(response.value);
          this._cart.set(mapped);
        }),
        shareReplay({ bufferSize: 1, refCount: true }),
        finalize(() => {
          this.inFlightCart$ = undefined;
        })
      );
    }

    return this.inFlightCart$;
  }

  addToCart(payload: AddToCartPayload): Observable<CartActionResponse> {
    return this.http.post<CartActionResponse>(`${this.apiUrl}/add`, payload).pipe(
      tap(() => this.invalidateCartCache())
    );
  }

  updateCartItem(payload: UpdateCartItemPayload): Observable<CartActionResponse> {
    return this.http.put<CartActionResponse>(`${this.apiUrl}/update`, payload);
  }

  removeCartItem(cartItemId: number): Observable<CartActionResponse> {
    return this.http.delete<CartActionResponse>(`${this.apiUrl}/${cartItemId}`);
  }

  clearCart(): Observable<CartActionResponse> {
    return this.http.delete<CartActionResponse>(`${this.apiUrl}/clear`);
  }

  setCart(cart: Cart | null): void {
    this._cart.set(cart);
  }

  invalidateCartCache(): void {
    this.inFlightCart$ = undefined;
  }

  toCart(value: unknown): Cart {
    const root = (value as Record<string, unknown>) ?? {};
    const rawItems = Array.isArray(root['items'])
      ? root['items']
      : Array.isArray(root['cartItems'])
        ? root['cartItems']
        : Array.isArray((root['value'] as Record<string, unknown> | undefined)?.['items'])
          ? (root['value'] as Record<string, unknown>)['items']
          : Array.isArray((root['value'] as Record<string, unknown> | undefined)?.['cartItems'])
            ? (root['value'] as Record<string, unknown>)['cartItems']
            : Array.isArray(value)
              ? value
              : [];

    const items: CartItem[] = (rawItems as Record<string, unknown>[]).map((raw, index) => {
      const qty = Number(raw['quantity'] ?? 1) || 1;
      const unitPrice = Number(raw['price'] ?? raw['unitPrice'] ?? raw['discountPrice'] ?? 0) || 0;
      const product = raw['product'] as Record<string, unknown> | undefined;

      return {
        id: Number(raw['id'] ?? raw['cartItemId'] ?? index),
        productId: Number(raw['productId'] ?? product?.['id'] ?? raw['id'] ?? 0),
        productName: String(raw['productName'] ?? product?.['name'] ?? raw['name'] ?? 'Product'),
        productImage:
          (raw['productImage'] as string | null) ??
          (product?.['imageUrl'] as string | null) ??
          (raw['imageUrl'] as string | null) ??
          (Array.isArray(raw['images']) ? (raw['images'] as string[])[0] : null) ??
          null,
        price: unitPrice,
        quantity: qty,
        selectedSize: (raw['selectedSize'] as string | null) ?? null,
        selectedColor: (raw['selectedColor'] as string | null) ?? null,
        totalPrice: unitPrice * qty
      };
    });

    const totalItems = Number(root['totalItems']) || items.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = Number(root['totalPrice']) || items.reduce((sum, item) => sum + item.totalPrice, 0);

    return { items, totalItems, totalPrice };
  }
}
