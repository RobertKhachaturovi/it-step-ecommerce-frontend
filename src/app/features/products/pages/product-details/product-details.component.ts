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
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { ProductService } from '../../../../core/services/product.service';
import { CartService } from '../../../../core/services/cart.service';
import { WishlistService } from '../../../../core/services/wishlist.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { Product } from '../../../../core/models/product.models';
import { resolveProductImage } from '../../../../core/utils/product-image.util';
import { ReviewsComponent } from '../../components/reviews/reviews.component';

@Component({
  selector: 'app-product-details',
  standalone: true,
  imports: [ReviewsComponent],
  templateUrl: './product-details.component.html',
  styleUrl: './product-details.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  // ── State ──────────────────────────────────────────────────────────────────
  readonly loading = signal(true);
  readonly adding = signal(false);
  readonly addedSuccess = signal(false);
  readonly wishlistBusy = signal(false);
  readonly inWishlist = signal(false);
  readonly product = signal<Product | null>(null);
  readonly error = signal<string | null>(null);

  readonly activeIndex = signal(0);
  readonly imgFading = signal(false);

  readonly selectedColor = signal<string | undefined>(undefined);
  readonly selectedSize = signal<string | undefined>(undefined);

  // ── Derived ────────────────────────────────────────────────────────────────

  /**
   * All image URLs. Uses existing resolveProductImage util.
   * If product.images is an array, maps each; otherwise wraps single result.
   */
  readonly images = computed<string[]>(() => {
    const p = this.product();
    if (!p) return ['assets/images/placeholder.jpg'];

    const raw = p.images;

    // Array of image objects / strings
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map(
        (img: any) =>
          resolveProductImage(Array.isArray(img) ? img : [img]) ?? 'assets/images/placeholder.jpg'
      );
    }

    // Single image via existing util
    const single = resolveProductImage(raw as any);
    return single ? [single] : ['assets/images/placeholder.jpg'];
  });

  readonly activeImageUrl = computed(() => this.images()[this.activeIndex()]);

  /**
   * Build a 5-element array of star values:
   * 1 = full, 0.5 = half, 0 = empty.
   * Reads rating safely via cast since Product model may not type it.
   */
  readonly starArray = computed<number[]>(() => {
    const rating = this.product()?.averageRating ?? 0;
    return Array.from({ length: 5 }, (_, i) => {
      const pos = i + 1;
      if (rating >= pos) return 1;
      if (rating >= pos - 0.5) return 0.5;
      return 0;
    });
  });

  readonly productRating = computed(() => this.product()?.averageRating);

  readonly productReviewsCount = computed(() => this.product()?.reviewsCount);

  readonly discountPercent = computed(() => {
    const p = this.product();
    if (!p?.discountPrice || !p.price) return 0;
    return Math.round(((p.price - p.discountPrice) / p.price) * 100);
  });

  readonly isInStock = computed(() => {
    const p = this.product();
    return Boolean(p?.isInStock && (p.stockQuantity ?? 0) > 0);
  });

  readonly stockInfo = computed(() => {
    const p = this.product();
    if (!p) {
      return { label: '', tone: 'out' as const };
    }

    if (!p.isInStock || p.stockQuantity <= 0) {
      return { label: 'Out of Stock', tone: 'out' as const };
    }

    if (p.stockQuantity <= 5) {
      return { label: `Only ${p.stockQuantity} item${p.stockQuantity !== 1 ? 's' : ''} left`, tone: 'low' as const };
    }

    return {
      label: `In Stock: ${p.stockQuantity} item${p.stockQuantity !== 1 ? 's' : ''}`,
      tone: 'in' as const
    };
  });

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.error.set('Invalid product.');
      this.loading.set(false);
      return;
    }

    this.productService
      .getProductById(id)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          const product = response.value;
          this.product.set(product);
          this.selectedColor.set(product.colors?.[0]);
          this.selectedSize.set(product.sizes?.[0]);
          this.syncWishlistState(product.id);
        },
        error: (err) => this.error.set(typeof err === 'string' ? err : 'Failed to load product.'),
      });
  }

  // ── Carousel ───────────────────────────────────────────────────────────────
  goTo(index: number): void {
    if (index === this.activeIndex()) return;
    this.imgFading.set(true);
    setTimeout(() => {
      this.activeIndex.set(index);
      this.imgFading.set(false);
    }, 200);
  }

  prevImage(): void {
    const prev = this.activeIndex() - 1;
    if (prev >= 0) this.goTo(prev);
  }

  nextImage(): void {
    const next = this.activeIndex() + 1;
    if (next < this.images().length) this.goTo(next);
  }

  // ── Cart ───────────────────────────────────────────────────────────────────
  addToCart(): void {
    const current = this.product();
    if (!current || !this.isInStock()) return;

    this.adding.set(true);
    this.cartService
      .addToCart({
        productId: current.id,
        quantity: 1,
        selectedColor: this.selectedColor(),
        selectedSize: this.selectedSize(),
      })
      .pipe(
        finalize(() => this.adding.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.addedSuccess.set(true);
          this.toast.success('Added to cart');
          setTimeout(() => this.addedSuccess.set(false), 2500);
        },
        error: (err) => this.toast.error(typeof err === 'string' ? err : 'Failed to add to cart'),
      });
  }

  toggleWishlist(): void {
    const current = this.product();
    if (!current || this.wishlistBusy()) {
      return;
    }

    this.wishlistBusy.set(true);
    const request$ = this.inWishlist()
      ? this.wishlistService.removeFromWishlist(current.id)
      : this.wishlistService.addToWishlist(current.id);

    request$
      .pipe(
        finalize(() => this.wishlistBusy.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          if (response.isSuccess) {
            this.inWishlist.update((value) => !value);
            this.wishlistService.invalidateWishlistCache();
            this.toast.success(this.inWishlist() ? 'Added to wishlist' : 'Removed from wishlist');
            return;
          }

          this.toast.error(response.message || 'Wishlist action failed');
        },
        error: (err) => this.toast.error(typeof err === 'string' ? err : 'Wishlist action failed'),
      });
  }

  private syncWishlistState(productId: number): void {
    if (this.wishlistService.isInWishlist(productId)) {
      this.inWishlist.set(true);
      return;
    }

    this.wishlistService
      .getWishlist()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.inWishlist.set(this.wishlistService.isInWishlist(productId)),
        error: () => this.inWishlist.set(false),
      });
  }
}
