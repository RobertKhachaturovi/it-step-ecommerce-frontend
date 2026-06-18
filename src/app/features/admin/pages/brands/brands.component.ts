import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrandService } from '../../../../core/services/brand.service';
import { ApiResponse } from '../../../../core/models/auth.models';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-admin-brands',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './brands.component.html',
  styleUrl: './brands.component.scss'
})
export class AdminBrandsComponent implements OnInit {
  private brandService = inject(BrandService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  brands = signal<any[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  error = signal<string | null>(null);
  showForm = signal(false);
  editingBrand = signal<any | null>(null);

  brandForm: FormGroup;

  constructor() {
    this.brandForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      logoUrl: ['', [Validators.pattern('https?://.+')]],
      description: ['', [Validators.maxLength(500)]]
    });
  }

  ngOnInit(): void {
    this.loadBrands();
  }

  loadBrands(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.brandService.getBrands().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (brands) => {
        this.brands.set(brands);
      },
      error: (err) => {
        this.error.set('Failed to load brands');
      }
    });
  }

  showAddForm(): void {
    this.editingBrand.set(null);
    this.brandForm.reset();
    this.showForm.set(true);
  }

  showEditForm(brand: any): void {
    this.editingBrand.set(brand);
    this.brandForm.patchValue({
      name: brand.name,
      logoUrl: brand.logoUrl,
      description: brand.description
    });
    this.showForm.set(true);
  }

  hideForm(): void {
    this.showForm.set(false);
    this.editingBrand.set(null);
    this.brandForm.reset();
  }

  onSubmit(): void {
    if (this.brandForm.invalid) {
      this.markFormGroupTouched(this.brandForm);
      return;
    }

    this.isSaving.set(true);
    this.error.set(null);

    const formData = this.brandForm.value;
    const editing = this.editingBrand();

    if (editing) {
      this.brandService.updateBrand(editing.id, formData).pipe(
        finalize(() => this.isSaving.set(false))
      ).subscribe({
        next: (response: ApiResponse<boolean>) => {
          if (response.isSuccess) {
            this.hideForm();
            this.loadBrands();
          } else {
            this.error.set(response.message || 'Failed to save brand');
          }
        },
        error: (err: any) => {
          this.error.set(err.message || 'An error occurred while saving brand');
        }
      });
    } else {
      this.brandService.createBrand(formData).pipe(
        finalize(() => this.isSaving.set(false))
      ).subscribe({
        next: (response: ApiResponse<number>) => {
          if (response.isSuccess) {
            this.hideForm();
            this.loadBrands();
          } else {
            this.error.set(response.message || 'Failed to save brand');
          }
        },
        error: (err: any) => {
          this.error.set(err.message || 'An error occurred while saving brand');
        }
      });
    }
  }

  deleteBrand(id: number): void {
    if (!confirm('Are you sure you want to delete this brand?')) {
      return;
    }

    this.isLoading.set(true);
    this.brandService.deleteBrand(id).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess) {
          this.loadBrands();
        } else {
          this.error.set(response.message || 'Failed to delete brand');
        }
      },
      error: (err) => {
        this.error.set(err.message || 'An error occurred while deleting brand');
      }
    });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsDirty();
      control?.markAsTouched();
    });
  }

  get name() { return this.brandForm.get('name'); }
  get logoUrl() { return this.brandForm.get('logoUrl'); }
}
