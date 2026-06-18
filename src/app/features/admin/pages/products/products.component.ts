import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ProductService } from '../../../../core/services/product.service';
import { ApiResponse } from '../../../../core/models/auth.models';
import { ProductImagePipe } from '../../../../shared/pipes/product-image.pipe';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, RouterLink, ProductImagePipe],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss'
})
export class AdminProductsComponent implements OnInit {
  private productService = inject(ProductService);
  private router = inject(Router);

  products = signal<any[]>([]);
  isLoading = signal(false);
  error = signal<string | null>(null);
  currentPage = signal(1);
  pageSize = signal(10);
  totalCount = signal(0);

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.productService.getProducts({ page: this.currentPage(), pageSize: this.pageSize() }).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess && response.value) {
          this.products.set(response.value.items || []);
          this.totalCount.set(response.value.totalCount || 0);
        } else {
          this.error.set(response.message || 'Failed to load products');
        }
      },
      error: (err) => {
        this.error.set(err.message || 'An error occurred while loading products');
      }
    });
  }

  deleteProduct(id: number): void {
    if (!confirm('Are you sure you want to delete this product?')) {
      return;
    }

    this.isLoading.set(true);
    this.productService.deleteProduct(id).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess) {
          this.loadProducts();
        } else {
          this.error.set(response.message || 'Failed to delete product');
        }
      },
      error: (err) => {
        this.error.set(err.message || 'An error occurred while deleting product');
      }
    });
  }

  editProduct(id: number): void {
    this.router.navigate(['/admin/products/edit', id]);
  }

  nextPage(): void {
    if (this.currentPage() * this.pageSize() < this.totalCount()) {
      this.currentPage.set(this.currentPage() + 1);
      this.loadProducts();
    }
  }

  previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.set(this.currentPage() - 1);
      this.loadProducts();
    }
  }

  get totalPages(): number {
    return Math.ceil(this.totalCount() / this.pageSize());
  }
}
