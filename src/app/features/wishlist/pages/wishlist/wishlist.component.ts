import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { WishlistItem } from '../../../../core/models/wishlist.models';
import { WishlistService } from '../../../../core/services/wishlist.service';
import { CartService } from '../../../../core/services/cart.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { resolveCartItemImage } from '../../../../core/utils/product-image.util';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishlistComponent implements OnInit {
  private readonly wishlistService = inject(WishlistService);
  private readonly cartService = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly items = signal<WishlistItem[]>([]);
  readonly error = signal<string | null>(null);
  readonly removingIds = signal<Set<number>>(new Set());
  readonly addingToCartIds = signal<Set<number>>(new Set());
  readonly clearing = signal(false);

  readonly itemImages = computed(() => {
    const list = this.items();
    return new Map(
      list.map((item, index) => [item.productId, resolveCartItemImage(item.productImage, index)]),
    );
  });

  readonly totalItems = computed(() => this.items().length);

  ngOnInit(): void {
    this.loadWishlist();
  }

  loadWishlist(): void {
    this.loading.set(true);
    this.error.set(null);

    this.wishlistService
      .getWishlist()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          const mapped = this.wishlistService.toWishlistItems(response.value);
          this.items.set(mapped);
          this.wishlistService.setItems(mapped);
        },
        error: (err) => this.error.set(typeof err === 'string' ? err : 'Failed to load wishlist'),
      });
  }

  removeItem(productId: number): void {
    if (this.removingIds().has(productId)) {
      return;
    }

    this.removingIds.update((ids) => new Set([...ids, productId]));

    this.wishlistService
      .removeFromWishlist(productId)
      .pipe(
        finalize(() => {
          this.removingIds.update((ids) => {
            const next = new Set(ids);
            next.delete(productId);
            return next;
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          if (response.isSuccess) {
            this.items.update((list) => list.filter((item) => item.productId !== productId));
            this.wishlistService.setItems(this.items());
            this.toast.success('Removed from wishlist');
          } else {
            this.toast.error(response.message || 'Failed to remove item');
          }
        },
        error: (err) => this.toast.error(typeof err === 'string' ? err : 'Failed to remove item'),
      });
  }

  clearWishlist(): void {
    if (this.clearing() || !this.items().length) {
      return;
    }

    this.clearing.set(true);

    this.wishlistService
      .clearWishlist()
      .pipe(
        finalize(() => this.clearing.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          if (response.isSuccess) {
            this.items.set([]);
            this.toast.success('Wishlist cleared');
          } else {
            this.toast.error(response.message || 'Failed to clear wishlist');
          }
        },
        error: (err) =>
          this.toast.error(typeof err === 'string' ? err : 'Failed to clear wishlist'),
      });
  }

  addToCart(item: WishlistItem): void {
    if (this.addingToCartIds().has(item.productId)) {
      return;
    }

    this.addingToCartIds.update((ids) => new Set([...ids, item.productId]));

    this.cartService
      .addToCart({ productId: item.productId, quantity: 1 })
      .pipe(
        finalize(() => {
          this.addingToCartIds.update((ids) => {
            const next = new Set(ids);
            next.delete(item.productId);
            return next;
          });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.toast.success('Added to cart'),
        error: (err) => this.toast.error(typeof err === 'string' ? err : 'Failed to add to cart'),
      });
  }

  isRemoving(productId: number): boolean {
    return this.removingIds().has(productId);
  }

  isAddingToCart(productId: number): boolean {
    return this.addingToCartIds().has(productId);
  }
}
