import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ChangePasswordRequest,
  EditProfileRequest,
  UserActionResponse,
  UserProfile
} from '../models/user.models';
import { ApiResponse } from '../models/auth.models';
import { HttpRequestCache } from '../http/http-cache.util';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Users`;
  private readonly profileCache = new HttpRequestCache<UserProfile>();

  getProfile(): Observable<UserProfile> {
    return this.profileCache.get('profile', () => this.http.get<UserProfile>(this.apiUrl));
  }

  updateProfile(data: EditProfileRequest): Observable<UserActionResponse> {
    return this.http.put<UserActionResponse>(this.apiUrl, data).pipe(
      tap(() => this.profileCache.invalidate('profile'))
    );
  }

  changePassword(data: ChangePasswordRequest): Observable<UserActionResponse> {
    return this.http.put<UserActionResponse>(`${this.apiUrl}/change-password`, data);
  }

  deleteProfile(): Observable<UserActionResponse> {
    return this.http.delete<UserActionResponse>(this.apiUrl).pipe(
      tap(() => this.profileCache.invalidate('profile'))
    );
  }

  invalidateProfileCache(): void {
    this.profileCache.invalidate('profile');
  }

  // Admin operations
  getAllUsers(): Observable<any> {
    // Try the dedicated admin endpoint for all users
    return this.http.get<any>(`${environment.apiUrl}/Admin/users`);
  }

  deleteUser(id: number): Observable<ApiResponse<boolean>> {
    return this.http.delete<ApiResponse<boolean>>(`${this.apiUrl}/${id}`);
  }
}
