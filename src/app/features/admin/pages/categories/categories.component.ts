import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService, Category } from '../../services/admin.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss'
})
export class AdminCategoriesComponent implements OnInit {
  private adminService = inject(AdminService);
  private fb = inject(FormBuilder);

  categories = signal<Category[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  error = signal<string | null>(null);
  showForm = signal(false);
  editingCategory = signal<Category | null>(null);

  categoryForm: FormGroup;

  constructor() {
    this.categoryForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: ['', [Validators.maxLength(500)]],
      parentCategoryId: [null]
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.adminService.getCategories().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response) => {
        if (response.isSuccess && response.value) {
          this.categories.set(response.value);
        } else {
          this.error.set('Failed to load categories');
        }
      },
      error: (err: any) => {
        this.error.set('An error occurred while loading categories');
      }
    });
  }

  showAddForm(): void {
    this.editingCategory.set(null);
    this.categoryForm.reset();
    this.showForm.set(true);
  }

  showEditForm(category: Category): void {
    this.editingCategory.set(category);
    this.categoryForm.patchValue({
      name: category.name,
      description: category.description,
      parentCategoryId: category.parentCategoryId
    });
    this.showForm.set(true);
  }

  hideForm(): void {
    this.showForm.set(false);
    this.editingCategory.set(null);
    this.categoryForm.reset();
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.markFormGroupTouched(this.categoryForm);
      return;
    }

    this.isSaving.set(true);
    this.error.set(null);

    const formData = this.categoryForm.value;
    const editing = this.editingCategory();

    if (editing) {
      // Note: Update endpoint not available in current API, skipping for now
      this.error.set('Update not available in current API version');
      this.isSaving.set(false);
    } else {
      this.adminService.createCategory(formData).pipe(
        finalize(() => this.isSaving.set(false))
      ).subscribe({
        next: (response: any) => {
          if (response.isSuccess) {
            this.hideForm();
            this.loadCategories();
          } else {
            this.error.set(response.message || 'Failed to save category');
          }
        },
        error: (err: any) => {
          this.error.set(err.message || 'An error occurred while saving category');
        }
      });
    }
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsDirty();
      control?.markAsTouched();
    });
  }

  get name() { return this.categoryForm.get('name'); }
}
