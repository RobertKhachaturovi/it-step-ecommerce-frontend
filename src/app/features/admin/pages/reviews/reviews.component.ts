import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReviewService } from '../../../../core/services/review.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-admin-reviews',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reviews.component.html',
  styleUrl: './reviews.component.scss'
})
export class AdminReviewsComponent implements OnInit {
  private reviewService = inject(ReviewService);

  reviews = signal<any[]>([]);
  isLoading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.reviewService.getAllReviews().pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response: any) => {
        if (response.isSuccess && response.value) {
          this.reviews.set(response.value);
        } else {
          this.error.set('Failed to load reviews');
        }
      },
      error: (err: any) => {
        this.error.set('An error occurred while loading reviews');
      }
    });
  }

  deleteReview(id: number): void {
    if (!confirm('Are you sure you want to delete this review?')) {
      return;
    }

    this.isLoading.set(true);
    this.reviewService.deleteReview(id).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (response: any) => {
        if (response.isSuccess) {
          this.loadReviews();
        } else {
          this.error.set(response.message || 'Failed to delete review');
        }
      },
      error: (err: any) => {
        this.error.set(err.message || 'An error occurred while deleting review');
      }
    });
  }

  getRatingStars(rating: number): string {
    return '⭐'.repeat(Math.floor(rating));
  }
}
