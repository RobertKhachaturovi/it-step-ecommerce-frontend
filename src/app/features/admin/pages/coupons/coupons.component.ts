import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService, Coupon } from '../../services/admin.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-admin-coupons',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './coupons.component.html',
  styleUrl: './coupons.component.scss'
})
export class AdminCouponsComponent implements OnInit {
  private adminService = inject(AdminService);
  private fb = inject(FormBuilder);

  coupons = signal<Coupon[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  error = signal<string | null>(null);
  showForm = signal(false);

  couponForm: FormGroup;

  constructor() {
    this.couponForm = this.fb.group({
      code: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
      discountPercentage: ['', [Validators.required, Validators.min(1), Validators.max(100)]],
      expiryDate: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.loadCoupons();
  }

  loadCoupons(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.adminService.getCoupons().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response: any) => {
        if (response.isSuccess && response.value) {
          this.coupons.set(response.value);
        } else {
          this.error.set('Failed to load coupons');
        }
      },
      error: (err: any) => {
        this.error.set('An error occurred while loading coupons');
      }
    });
  }

  showAddForm(): void {
    this.couponForm.reset();
    this.showForm.set(true);
  }

  hideForm(): void {
    this.showForm.set(false);
    this.couponForm.reset();
  }

  onSubmit(): void {
    if (this.couponForm.invalid) {
      this.markFormGroupTouched(this.couponForm);
      return;
    }

    this.isSaving.set(true);
    this.error.set(null);

    const formData = this.couponForm.value;

    this.adminService.createCoupon(formData).pipe(
      finalize(() => this.isSaving.set(false))
    ).subscribe({
      next: (response: any) => {
        if (response.isSuccess) {
          this.hideForm();
          this.loadCoupons();
        } else {
          this.error.set(response.message || 'Failed to save coupon');
        }
      },
      error: (err: any) => {
        this.error.set(err.message || 'An error occurred while saving coupon');
      }
    });
  }

  deleteCoupon(id: number): void {
    if (!confirm('Are you sure you want to delete this coupon?')) {
      return;
    }

    this.isLoading.set(true);
    this.adminService.deleteCoupon(id).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response: any) => {
        if (response.isSuccess) {
          this.loadCoupons();
        } else {
          this.error.set(response.message || 'Failed to delete coupon');
        }
      },
      error: (err: any) => {
        this.error.set(err.message || 'An error occurred while deleting coupon');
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

  get code() { return this.couponForm.get('code'); }
  get discountPercentage() { return this.couponForm.get('discountPercentage'); }
  get expiryDate() { return this.couponForm.get('expiryDate'); }
}
