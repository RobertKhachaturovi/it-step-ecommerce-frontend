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
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product } from '../../../../core/models/product.models';
import { ProductService } from '../../../../core/services/product.service';
import { ProductImagePipe } from '../../../../shared/pipes/product-image.pipe';
@Component({
  selector: 'app-top-rated-products',
  standalone: true,
  imports: [DecimalPipe, RouterLink, ProductImagePipe],
  templateUrl: './top-rated-products.component.html',
  styleUrl: './top-rated-products.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopRatedProductsComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly products = signal<Product[]>([]);
  readonly hasProducts = computed(() => this.products().length > 0);

  ngOnInit(): void {
    this.loading.set(true);

    this.productService
      .getProducts({
        page: 1,
        pageSize: 8,
        sortBy: 'ratingDesc',
        minRating: 4,
      })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (res) => {
          this.products.set(res?.value?.items ?? []);
        },
        error: () => {
          this.products.set([]);
        },
      });
  }2
}
