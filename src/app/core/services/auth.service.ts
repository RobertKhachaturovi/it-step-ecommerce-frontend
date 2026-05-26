import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { signal, computed } from '@angular/core';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { 
  RegisterDto, 
  LoginDto, 
  VerifyEmailDto, 
  ResetPasswordDto, 
  ApiResponse,
  AuthResponse 
} from '../models/auth.models';
import { TokenStorageService } from './token-storage.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private tokenStorage = inject(TokenStorageService);
  private router = inject(Router);

  private _isLoading = signal(false);
  private _currentUser = signal<any>(null);

  isLoading = computed(() => this._isLoading());
  currentUser = computed(() => this._currentUser());
  isAuthenticated = computed(() => this.tokenStorage.isAuthenticated());

  private apiUrl = environment.apiUrl;

  register(data: RegisterDto) {
    this._isLoading.set(true);
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/auth/register`, data);
  }

  login(data: LoginDto) {
    this._isLoading.set(true);
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/auth/login`, data);
  }

  verifyEmail(data: VerifyEmailDto) {
    this._isLoading.set(true);
    return this.http.put<ApiResponse<AuthResponse>>(`${this.apiUrl}/auth/verify-email`, data);
  }

  forgotPassword(email: string) {
    this._isLoading.set(true);
    return this.http.post<ApiResponse<number>>(`${this.apiUrl}/auth/forgot-password/${email}`, {});
  }

  resetPassword(data: ResetPasswordDto) {
    this._isLoading.set(true);
    return this.http.put<ApiResponse<any>>(`${this.apiUrl}/auth/reset-password`, data);
  }

  logout() {
    this.tokenStorage.clear();
    this._currentUser.set(null);
    this.router.navigate(['/login']);
  }

  setLoading(loading: boolean) {
    this._isLoading.set(loading);
  }

  setCurrentUser(user: any) {
    this._currentUser.set(user);
  }
}
