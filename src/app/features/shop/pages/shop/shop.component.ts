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
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, finalize } from 'rxjs';
import { Product, ProductCategory } from '../../../../core/models/product.models';
import { Brand } from '../../../../core/models/brand.models';
import { ProductQueryParams, ProductService } from '../../../../core/services/product.service';
import { BrandService } from '../../../../core/services/brand.service';
import { CartService } from '../../../../core/services/cart.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { ProductImagePipe } from '../../../../shared/pipes/product-image.pipe';

@Component({
  selector: 'app-shop',
  standalone: true,
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink, ProductImagePipe],
  templateUrl: './shop.component.html',
  styleUrl: './shop.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShopComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly brandService = inject(BrandService);
  private readonly cartService = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  // ── Price range constants ──────────────────────────────────────────────────
  readonly PRICE_MIN = 0;
  readonly PRICE_MAX = 1000;
  readonly PRICE_STEP = 10; // minimum gap between min and max

  // ── Signals ───────────────────────────────────────────────────────────────
  readonly loading = signal(true);
  readonly categoriesLoading = signal(true);
  readonly brandsLoading = signal(true);
  readonly products = signal<Product[]>([]);
  readonly categories = signal<ProductCategory[]>([]);
  readonly brands = signal<Brand[]>([]);
  readonly error = signal<string | null>(null);
  readonly page = signal(1);
  readonly pageSize = signal(12);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);
  readonly filtersOpen = signal(false);
  readonly addingProductIds = signal<ReadonlySet<number>>(new Set());

  // Price range signals (separate from the form so they drive the dual slider)
  readonly priceMin = signal(this.PRICE_MIN);
  readonly priceMax = signal(this.PRICE_MAX);

  // ── Computed ──────────────────────────────────────────────────────────────
  readonly addingIds = computed(() => this.addingProductIds());

  /** Left offset % for the range fill bar */
  readonly priceMinPercent = computed(
    () => ((this.priceMin() - this.PRICE_MIN) / (this.PRICE_MAX - this.PRICE_MIN)) * 100
  );

  /** Width % for the range fill bar */
  readonly priceRangeWidth = computed(
    () => ((this.priceMax() - this.priceMin()) / (this.PRICE_MAX - this.PRICE_MIN)) * 100
  );

  // ── Static options ────────────────────────────────────────────────────────
  readonly genderOptions = ['Men', 'Women', 'Unisex'] as const;

  readonly sortOptions = [
    { value: 'newest', label: 'Newest Arrivals' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
    { value: 'rating_desc', label: 'Top Rated' },
    { value: 'bestselling', label: 'Best Selling' },
  ] as const;

  readonly availabilityOptions = [
    { value: '', label: 'All Products' },
    { value: 'inStock', label: 'In Stock' },
    { value: 'outOfStock', label: 'Out of Stock' },
  ] as const;

  // ── Form ──────────────────────────────────────────────────────────────────
  readonly filtersForm = this.fb.group({
    searchQuery: [''],
    categoryId: [''],
    brandId: [''],
    gender: [''],
    sortBy: ['newest'],
    availability: [''],
    discountOnly: [false],
    isFeatured: [false],
    isOnSale: [false],
    inStock: [false],
  });

  readonly hasActiveFilters = computed(() => {
    const raw = this.filtersForm.getRawValue();
    const priceChanged = this.priceMin() > this.PRICE_MIN || this.priceMax() < this.PRICE_MAX;

    return Boolean(
      raw.searchQuery?.trim() ||
        raw.categoryId ||
        raw.brandId ||
        raw.gender ||
        raw.availability ||
        raw.discountOnly ||
        raw.isFeatured ||
        raw.isOnSale ||
        raw.inStock ||
        priceChanged ||
        (raw.sortBy && raw.sortBy !== 'newest')
    );
  });

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.loadCategories();
    this.loadBrands();
    this.loadProducts();

    this.filtersForm.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.page.set(1);
        this.loadProducts();
      });
  }

  // ── Price range handlers ──────────────────────────────────────────────────

  onMinRangeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = Number(input.value);
    const maxVal = this.priceMax();

    if (value > maxVal - this.PRICE_STEP) {
      value = maxVal - this.PRICE_STEP;
      input.value = String(value);
    }

    this.priceMin.set(value);
    this.page.set(1);
    this.loadProducts();
  }

  onMaxRangeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = Number(input.value);
    const minVal = this.priceMin();

    if (value < minVal + this.PRICE_STEP) {
      value = minVal + this.PRICE_STEP;
      input.value = String(value);
    }

    this.priceMax.set(value);
    this.page.set(1);
    this.loadProducts();
  }

  onMinInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = Math.max(
      this.PRICE_MIN,
      Math.min(Number(input.value) || this.PRICE_MIN, this.PRICE_MAX)
    );

    if (value > this.priceMax() - this.PRICE_STEP) {
      value = this.priceMax() - this.PRICE_STEP;
    }

    input.value = String(value);
    this.priceMin.set(value);
    this.page.set(1);
    this.loadProducts();
  }

  onMaxInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = Math.max(
      this.PRICE_MIN,
      Math.min(Number(input.value) || this.PRICE_MAX, this.PRICE_MAX)
    );

    if (value < this.priceMin() + this.PRICE_STEP) {
      value = this.priceMin() + this.PRICE_STEP;
    }

    input.value = String(value);
    this.priceMax.set(value);
    this.page.set(1);
    this.loadProducts();
  }

  // ── Product loading ───────────────────────────────────────────────────────

  loadProducts(): void {
    this.loading.set(true);
    this.error.set(null);
    const raw = this.filtersForm.getRawValue();

    // Do NOT send minPrice/maxPrice to the backend — the backend filters by
    // product.price (original), which would exclude discounted items that fall
    // within the user's selected range. Instead we fetch without price bounds
    // and apply the price filter client-side using the effective price
    // (discountPrice ?? price) after the response arrives.
    const query: ProductQueryParams = {
      page: this.page(),
      pageSize: this.pageSize(),
      searchQuery: raw.searchQuery?.trim() || undefined,
      categoryId: raw.categoryId ? Number(raw.categoryId) : undefined,
      brandId: raw.brandId ? Number(raw.brandId) : undefined,
      gender: raw.gender?.trim() || undefined,
      inStock:
        raw.availability === 'inStock'
          ? true
          : raw.availability === 'outOfStock'
          ? false
          : raw.inStock
          ? true
          : undefined,
      discountOnly: raw.discountOnly || undefined,
      isFeatured: raw.isFeatured || undefined,
      isOnSale: raw.isOnSale || undefined,
      sortBy: raw.sortBy || undefined,
    };

    this.productService
      .getProducts(query)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          const allItems: Product[] = response.value.items ?? [];

          // Client-side price filter using effective price (discount-aware)
          const filtered = this.filterByEffectivePrice(allItems);

          this.products.set(filtered);
          this.totalPages.set(response.value.totalPages || 1);
          // Update count to reflect client-side filtering
          this.totalCount.set(filtered.length);
        },
        error: (err) => {
          this.error.set(typeof err === 'string' ? err : 'Failed to load products.');
        },
      });
  }

  /**
   * Filters products by effective price (discountPrice if present, else price).
   * Only applies when the user has moved the price sliders from their defaults.
   */
  private filterByEffectivePrice(items: Product[]): Product[] {
    const min = this.priceMin();
    const max = this.priceMax();
    const priceFilterActive = min > this.PRICE_MIN || max < this.PRICE_MAX;

    if (!priceFilterActive) {
      return items;
    }

    return items.filter((product) => {
      const effectivePrice =
        product.discountPrice != null && product.discountPrice < product.price
          ? product.discountPrice
          : product.price;
      return effectivePrice >= min && effectivePrice <= max;
    });
  }

  loadCategories(): void {
    this.categoriesLoading.set(true);
    this.productService
      .getCategories()
      .pipe(
        finalize(() => this.categoriesLoading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => this.categories.set(response.value ?? []),
        error: () => this.categories.set([]),
      });
  }

  loadBrands(): void {
    this.brandsLoading.set(true);
    this.brandService
      .getBrands()
      .pipe(
        finalize(() => this.brandsLoading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (brands) => this.brands.set(brands),
        error: () => this.brands.set([]),
      });
  }

  // ── Pagination ────────────────────────────────────────────────────────────

  nextPage(): void {
    if (this.page() >= this.totalPages()) return;
    this.page.update((v) => v + 1);
    this.loadProducts();
    this.scrollToTop();
  }

  prevPage(): void {
    if (this.page() <= 1) return;
    this.page.update((v) => v - 1);
    this.loadProducts();
    this.scrollToTop();
  }

  // ── Filter controls ───────────────────────────────────────────────────────

  resetFilters(): void {
    this.filtersForm.reset({
      searchQuery: '',
      categoryId: '',
      brandId: '',
      gender: '',
      sortBy: 'newest',
      availability: '',
      discountOnly: false,
      isFeatured: false,
      isOnSale: false,
      inStock: false,
    });
    this.priceMin.set(this.PRICE_MIN);
    this.priceMax.set(this.PRICE_MAX);
    this.applyFilters();
  }

  applyFilters(): void {
    this.page.set(1);
    this.productService.invalidateProductLists();
    this.loadProducts();
    this.filtersOpen.set(false);
  }

  toggleFilters(): void {
    this.filtersOpen.update((open) => !open);
  }

  // ── Product helpers ───────────────────────────────────────────────────────

  isInStock(product: Product): boolean {
    return product.isInStock && product.stockQuantity > 0;
  }

  displayPrice(product: Product): number {
    return product.discountPrice ?? product.price;
  }

  hasDiscount(product: Product): boolean {
    return Boolean(product.discountPrice && product.discountPrice < product.price);
  }

  addToCart(product: Product, event: Event): void {
    event.preventDefault();
    event.stopPropagation();

    if (!this.isInStock(product) || this.addingIds().has(product.id)) return;

    this.addingProductIds.update((ids) => new Set([...ids, product.id]));

    this.cartService
      .addToCart({
        productId: product.id,
        quantity: 1,
        selectedColor: product.colors?.[0] || undefined,
        selectedSize: product.sizes?.[0] || undefined,
      })
      .pipe(
        finalize(() => {
          this.addingProductIds.update((ids) => {
            const next = new Set(ids);
            next.delete(product.id);
            return next;
          });
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => this.toast.success('Added to cart'),
        error: (err) => this.toast.error(typeof err === 'string' ? err : 'Failed to add to cart'),
      });
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
