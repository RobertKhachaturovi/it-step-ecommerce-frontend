import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateReviewDto, Review, ReviewsApiResponse, ReviewApiResponse } from '../models/review.models';
import { ApiResponse } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Reviews`;

  getReviewsByProductId(productId: number): Observable<ReviewsApiResponse> {
    return this.http.get<ReviewsApiResponse>(`${this.apiUrl}/product/${productId}`);
  }

  getReviewById(id: number): Observable<ReviewApiResponse> {
    return this.http.get<ReviewApiResponse>(`${this.apiUrl}/${id}`);
  }

  createReview(review: CreateReviewDto): Observable<ReviewApiResponse> {
    return this.http.post<ReviewApiResponse>(this.apiUrl, review);
  }

  deleteReview(id: number): Observable<ReviewApiResponse> {
    return this.http.delete<ReviewApiResponse>(`${this.apiUrl}/${id}`);
  }

  // Admin operations
  getAllReviews(): Observable<ApiResponse<Review[]>> {
    return this.http.get<ApiResponse<Review[]>>(this.apiUrl);
  }
}
