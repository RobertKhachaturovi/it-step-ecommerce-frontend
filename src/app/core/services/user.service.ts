import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  ChangePasswordRequest,
  EditProfileRequest,
  UserActionResponse,
  UserProfile
} from '../models/user.models';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/Users`;

  getProfile() {
    return this.http.get<UserProfile>(this.apiUrl);
  }

  updateProfile(data: EditProfileRequest) {
    return this.http.put<UserActionResponse>(this.apiUrl, data);
  }

  changePassword(data: ChangePasswordRequest) {
    return this.http.put<UserActionResponse>(`${this.apiUrl}/change-password`, data);
  }

  deleteProfile() {
    return this.http.delete<UserActionResponse>(this.apiUrl);
  }
}
