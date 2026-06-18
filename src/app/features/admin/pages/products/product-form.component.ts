import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProductService } from '../../../../core/services/product.service';
import { AdminService } from '../../services/admin.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './product-form.component.html',
  styleUrl: './product-form.component.scss'
})
export class ProductFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private productService = inject(ProductService);
  private adminService = inject(AdminService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  productForm: FormGroup;
  categories = signal<any[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  error = signal<string | null>(null);
  isEditMode = signal(false);

  constructor() {
    this.productForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      price: ['', [Validators.required, Validators.min(0.01)]],
      discountPrice: [null],
      categoryId: ['', [Validators.required]],
      brandId: ['', [Validators.required]],
      gender: ['', [Validators.required]],
      sizes: [[]],
      colors: [[]],
      stockQuantity: ['', [Validators.required, Validators.min(0)]],
      material: [''],
      country: [''],
      isFeatured: [false],
      isOnSale: [false],
      isInStock: [true],
      images: [[]]
    });
  }

  ngOnInit(): void {
    this.loadCategories();
    
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode.set(true);
      this.loadProduct(parseInt(id));
    }
  }

  loadCategories(): void {
    this.adminService.getCategories().subscribe({
      next: (response) => {
        if (response.isSuccess && response.value) {
          this.categories.set(response.value);
        }
      },
      error: (err) => {
        this.error.set('Failed to load categories');
      }
    });
  }

  loadProduct(id: number): void {
    this.isLoading.set(true);
    this.productService.getProductById(id).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess && response.value) {
          const product = response.value;
          this.productForm.patchValue({
            name: product.name,
            description: product.description,
            price: product.price,
            discountPrice: product.discountPrice,
            categoryId: product.categoryId,
            brandId: product.brandId,
            gender: product.gender,
            sizes: product.sizes,
            colors: product.colors,
            stockQuantity: product.stockQuantity,
            material: product.material,
            country: product.country,
            isFeatured: product.isFeatured,
            isOnSale: product.isOnSale,
            isInStock: product.isInStock,
            images: product.images
          });
        } else {
          this.error.set('Failed to load product');
        }
      },
      error: (err) => {
        this.error.set('An error occurred while loading product');
      }
    });
  }

  onSubmit(): void {
    if (this.productForm.invalid) {
      this.markFormGroupTouched(this.productForm);
      return;
    }

    this.isSaving.set(true);
    this.error.set(null);

    const formData = this.productForm.value;
    const id = this.route.snapshot.paramMap.get('id');

    const request = id 
      ? this.productService.updateProduct(parseInt(id), formData)
      : this.productService.createProduct(formData);

    request.pipe(
      finalize(() => this.isSaving.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess) {
          this.router.navigate(['/admin/products']);
        } else {
          this.error.set(response.message || 'Failed to save product');
        }
      },
      error: (err) => {
        this.error.set(err.message || 'An error occurred while saving product');
      }
    });
  }

  addSize(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.trim();
    if (value) {
      const currentSizes = this.productForm.get('sizes')?.value || [];
      if (!currentSizes.includes(value)) {
        this.productForm.patchValue({ sizes: [...currentSizes, value] });
      }
      input.value = '';
    }
  }

  removeSize(size: string): void {
    const currentSizes = this.productForm.get('sizes')?.value || [];
    this.productForm.patchValue({ sizes: currentSizes.filter((s: string) => s !== size) });
  }

  addColor(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.trim();
    if (value) {
      const currentColors = this.productForm.get('colors')?.value || [];
      if (!currentColors.includes(value)) {
        this.productForm.patchValue({ colors: [...currentColors, value] });
      }
      input.value = '';
    }
  }

  removeColor(color: string): void {
    const currentColors = this.productForm.get('colors')?.value || [];
    this.productForm.patchValue({ colors: currentColors.filter((c: string) => c !== color) });
  }

  addImageUrl(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = input.value.trim();
    if (value) {
      const currentImages = this.productForm.get('images')?.value || [];
      this.productForm.patchValue({ images: [...currentImages, value] });
      input.value = '';
    }
  }

  removeImageUrl(index: number): void {
    const currentImages = this.productForm.get('images')?.value || [];
    this.productForm.patchValue({ images: currentImages.filter((_: string, i: number) => i !== index) });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  get name() { return this.productForm.get('name'); }
  get description() { return this.productForm.get('description'); }
  get price() { return this.productForm.get('price'); }
  get categoryId() { return this.productForm.get('categoryId'); }
  get brandId() { return this.productForm.get('brandId'); }
  get gender() { return this.productForm.get('gender'); }
  get stockQuantity() { return this.productForm.get('stockQuantity'); }
}
