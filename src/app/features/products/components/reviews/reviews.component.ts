import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReviewService } from '../../../../core/services/review.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { Review, CreateReviewDto } from '../../../../core/models/review.models';

const MIN_COMMENT_LENGTH = 10;
const MAX_COMMENT_LENGTH = 1000;

@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reviews.component.html',
  styleUrl: './reviews.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsComponent implements OnInit {
  private readonly reviewService = inject(ReviewService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly productId = input.required<number>();
  readonly minCommentLength = MIN_COMMENT_LENGTH;
  readonly maxCommentLength = MAX_COMMENT_LENGTH;

  // ── State ──────────────────────────────────────────────────────────────────
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly reviews = signal<Review[]>([]);
  readonly error = signal<string | null>(null);

  readonly newRating = signal(5);
  readonly newComment = signal('');
  readonly showForm = signal(false);

  // ── Derived ────────────────────────────────────────────────────────────────
  readonly averageRating = computed(() => {
    const reviews = this.reviews();
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((sum / reviews.length) * 10) / 10;
  });

  readonly reviewsCount = computed(() => this.reviews().length);

  readonly starArray = computed(() => {
    const rating = this.averageRating();
    return Array.from({ length: 5 }, (_, i) => {
      const pos = i + 1;
      if (rating >= pos) return 1;
      if (rating >= pos - 0.5) return 0.5;
      return 0;
    });
  });

  readonly commentLength = computed(() => this.newComment().trim().length);

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.loadReviews();
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  loadReviews(): void {
    this.loading.set(true);
    this.error.set(null);
    
    this.reviewService
      .getReviewsByProductId(this.productId())
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          if (response.isSuccess) {
            this.reviews.set(response.value || []);
          } else {
            this.error.set(response.message || 'Failed to load reviews');
          }
        },
        error: (err) => this.error.set(typeof err === 'string' ? err : 'Failed to load reviews'),
      });
  }

  toggleForm(): void {
    this.showForm.update(v => !v);
    if (!this.showForm()) {
      this.newRating.set(5);
      this.newComment.set('');
    }
  }

  setRating(rating: number): void {
    this.newRating.set(rating);
  }

  submitReview(): void {
    const comment = this.newComment().trim();
    if (!comment) {
      this.toast.error('Please enter a comment');
      return;
    }

    if (comment.length < MIN_COMMENT_LENGTH) {
      this.toast.error(`Review must be at least ${MIN_COMMENT_LENGTH} characters`);
      return;
    }

    if (comment.length > MAX_COMMENT_LENGTH) {
      this.toast.error(`Review must be at most ${MAX_COMMENT_LENGTH} characters`);
      return;
    }

    const review: CreateReviewDto = {
      rating: this.newRating(),
      comment,
      productId: this.productId(),
    };

    this.submitting.set(true);
    this.reviewService
      .createReview(review)
      .pipe(
        finalize(() => this.submitting.set(false)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (response) => {
          if (response.isSuccess) {
            this.toast.success('Review submitted successfully');
            this.newComment.set('');
            this.newRating.set(5);
            this.showForm.set(false);
            this.loadReviews();
          } else {
            this.toast.error(response.message || 'Failed to submit review');
          }
        },
        error: (err) => this.toast.error(typeof err === 'string' ? err : 'Failed to submit review'),
      });
  }

  deleteReview(id: number): void {
    this.reviewService
      .deleteReview(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (response.isSuccess) {
            this.toast.success('Review deleted');
            this.loadReviews();
          } else {
            this.toast.error(response.message || 'Failed to delete review');
          }
        },
        error: (err) => this.toast.error(typeof err === 'string' ? err : 'Failed to delete review'),
      });
  }

  getStarArrayForRating(rating: number): number[] {
    return Array.from({ length: 5 }, (_, i) => {
      const pos = i + 1;
      if (rating >= pos) return 1;
      if (rating >= pos - 0.5) return 0.5;
      return 0;
    });
  }
}
