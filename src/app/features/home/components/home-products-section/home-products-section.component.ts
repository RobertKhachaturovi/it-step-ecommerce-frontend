import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product } from '../../../../core/models/product.models';
import { ProductQueryParams, ProductService } from '../../../../core/services/product.service';
import { CartService } from '../../../../core/services/cart.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { ProductImagePipe } from '../../../../shared/pipes/product-image.pipe';
import { RevealOnScrollDirective } from '../../../../shared/directives/reveal-on-scroll.directive';

@Component({
  selector: 'app-home-products-section',
  standalone: true,
  imports: [DecimalPipe, RouterLink, ProductImagePipe, RevealOnScrollDirective],
  templateUrl: './home-products-section.component.html',
  styleUrl: './home-products-section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeProductsSectionComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly eyebrow = input.required<string>();
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly sectionId = input('');
  readonly query = input<ProductQueryParams>({ page: 1, pageSize: 8, sortBy: 'newest' });
  readonly showAddToCart = input(true);
  readonly viewAllLink = input<string | null>('/shop');
  readonly variant = input<'default' | 'alt'>('default');

  readonly loading = signal(true);
  readonly products = signal<Product[]>([]);
  readonly addingIds = signal<ReadonlySet<number>>(new Set());
  readonly hasProducts = computed(() => this.products().length > 0);

  ngOnInit(): void {
    this.loading.set(true);

    this.productService
      .getProducts(this.query())
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (res) => this.products.set(res?.value?.items ?? []),
        error: () => this.products.set([])
      });
  }

  isInStock(product: Product): boolean {
    return product.isInStock && product.stockQuantity > 0;
  }

  displayPrice(product: Product): number {
    return product.discountPrice ?? product.price;
  }

  addToCart(product: Product, event: Event): void {
    event.preventDefault();
    event.stopPropagation();

    if (!this.isInStock(product) || this.addingIds().has(product.id)) {
      return;
    }

    this.addingIds.update((ids) => new Set([...ids, product.id]));

    this.cartService
      .addToCart({
        productId: product.id,
        quantity: 1,
        selectedColor: product.colors?.[0],
        selectedSize: product.sizes?.[0]
      })
      .pipe(
        finalize(() => {
          this.addingIds.update((ids) => {
            const next = new Set(ids);
            next.delete(product.id);
            return next;
          });
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => this.toast.success('Added to cart'),
        error: (err) => this.toast.error(typeof err === 'string' ? err : 'Failed to add to cart')
      });
  }
}
