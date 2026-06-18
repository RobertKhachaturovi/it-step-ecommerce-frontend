import { Injectable } from '@angular/core';
import { signal, computed } from '@angular/core';
import { getJwtExpiration, isJwtFormat } from '../utils/auth-response.util';
import { JwtPayload, UserRole } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class TokenStorageService {
  private static readonly EXPIRY_LEEWAY_MS = 60_000;

  private readonly TOKEN_KEY = 'auth_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private readonly EXPIRATION_KEY = 'token_expiration';
  private readonly USER_ROLE_KEY = 'user_role';

  private _token = signal<string | null>(null);
  private _refreshToken = signal<string | null>(null);
  private _expiration = signal<string | null>(null);
  private _userRole = signal<UserRole | null>(null);
  private _initialized = false;

  token = computed(() => this._token());
  refreshToken = computed(() => this._refreshToken());
  expiration = computed(() => this._expiration());
  userRole = computed(() => this._userRole());
  isAuthenticated = computed(() => this.hasValidSession());
  isAdmin = computed(() => this._userRole() === UserRole.Admin);

  constructor() {
    this.restoreSession();
  }

  restoreSession(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    const storedToken = localStorage.getItem(this.TOKEN_KEY);

    if (!isJwtFormat(storedToken)) {
      this.clear();
      this._initialized = true;
      return;
    }

    this._token.set(storedToken);
    this._refreshToken.set(localStorage.getItem(this.REFRESH_TOKEN_KEY));

    const storedExpiration = localStorage.getItem(this.EXPIRATION_KEY);
    if (this.isValidExpirationString(storedExpiration)) {
      this._expiration.set(storedExpiration);
    } else {
      const jwtExpiration = getJwtExpiration(storedToken!);
      if (jwtExpiration) {
        localStorage.setItem(this.EXPIRATION_KEY, jwtExpiration);
        this._expiration.set(jwtExpiration);
      } else {
        localStorage.removeItem(this.EXPIRATION_KEY);
        this._expiration.set(null);
      }
    }

    // Decode and store user role from JWT
    const role = this.decodeRoleFromToken(storedToken!);
    if (role) {
      this._userRole.set(role);
      localStorage.setItem(this.USER_ROLE_KEY, role);
    } else {
      const storedRole = localStorage.getItem(this.USER_ROLE_KEY);
      if (storedRole && Object.values(UserRole).includes(storedRole as UserRole)) {
        this._userRole.set(storedRole as UserRole);
      }
    }

    if (this.isTokenExpired()) {
      this.clear();
    }

    this._initialized = true;
  }

  hasValidSession(): boolean {
    if (!this._initialized) {
      this.restoreSession();
    }

    const token = this._token();
    return isJwtFormat(token) && !this.isTokenExpired();
  }

  saveToken(token: string): void {
    const normalized = token.trim().replace(/^Bearer\s+/i, '');
    if (!isJwtFormat(normalized)) {
      return;
    }

    localStorage.setItem(this.TOKEN_KEY, normalized);
    this._token.set(normalized);
    this._initialized = true;

    const expiration = getJwtExpiration(normalized);
    if (expiration) {
      this.saveExpiration(expiration);
    }
  }

  saveRefreshToken(refreshToken: string): void {
    localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
    this._refreshToken.set(refreshToken);
  }

  saveExpiration(expiration: string): void {
    localStorage.setItem(this.EXPIRATION_KEY, expiration);
    this._expiration.set(expiration);
  }

  saveAuthData(token: string, refreshToken?: string | null, expiration?: string | null): boolean {
    this.saveToken(token);
    if (!isJwtFormat(this._token())) {
      return false;
    }

    if (refreshToken) {
      this.saveRefreshToken(refreshToken);
    }
    if (expiration) {
      this.saveExpiration(expiration);
    }

    // Decode and store user role from the new token
    const role = this.decodeRoleFromToken(this._token()!);
    if (role) {
      this._userRole.set(role);
      localStorage.setItem(this.USER_ROLE_KEY, role);
    }

    return true;
  }

  getToken(): string | null {
    return this.hasValidSession() ? this._token() : null;
  }

  /** Resolves bearer token for HTTP requests (signal + localStorage fallback). */
  getBearerToken(): string | null {
    const fromSignal = this._token();
    if (isJwtFormat(fromSignal) && !this.isTokenExpired()) {
      return fromSignal!;
    }

    if (typeof localStorage === 'undefined') {
      return null;
    }

    const stored = localStorage.getItem(this.TOKEN_KEY);
    if (!isJwtFormat(stored)) {
      return null;
    }

    if (this.isTokenExpiredFor(stored)) {
      return null;
    }

    this._token.set(stored);
    return stored;
  }

  getRefreshToken(): string | null {
    return this._refreshToken();
  }

  clear(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.REFRESH_TOKEN_KEY);
      localStorage.removeItem(this.EXPIRATION_KEY);
      localStorage.removeItem(this.USER_ROLE_KEY);
    }

    this._token.set(null);
    this._refreshToken.set(null);
    this._expiration.set(null);
    this._userRole.set(null);
  }

  isTokenExpired(): boolean {
    const token = this._token();
    if (!isJwtFormat(token)) {
      return true;
    }

    return this.isTokenExpiredFor(token!);
  }

  private isTokenExpiredFor(token: string): boolean {
    const expiration = this.getEffectiveExpiration(token);
    if (!expiration) {
      return false;
    }

    const expirationDate = new Date(expiration);
    if (Number.isNaN(expirationDate.getTime())) {
      return true;
    }

    return expirationDate.getTime() <= Date.now() - TokenStorageService.EXPIRY_LEEWAY_MS;
  }

  private getEffectiveExpiration(token: string): string | null {
    const stored = this._expiration();
    if (this.isValidExpirationString(stored)) {
      return stored;
    }

    return getJwtExpiration(token);
  }

  private isValidExpirationString(expiration: string | null): boolean {
    if (!expiration || expiration === 'undefined' || expiration === 'null') {
      return false;
    }

    return !Number.isNaN(new Date(expiration).getTime());
  }

  private decodeRoleFromToken(token: string): UserRole | null {
    try {
      const payload = token.split('.')[1];
      if (!payload) {
        return null;
      }

      const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
      const jwtPayload = decoded as JwtPayload;
      
      console.log('Decoded JWT payload:', jwtPayload);
      
      // Check for role in different possible claim keys
      const roleValue = jwtPayload.role || 
                       jwtPayload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
      
      console.log('Role value found:', roleValue);
      
      if (roleValue) {
        const role = roleValue.charAt(0).toUpperCase() + roleValue.slice(1).toLowerCase();
        console.log('Normalized role:', role);
        if (role === UserRole.Admin || role === UserRole.User) {
          console.log('Returning role:', role);
          return role as UserRole;
        }
      }
      
      // Default to User if no role is specified
      console.log('Defaulting to User role');
      return UserRole.User;
    } catch (error) {
      console.error('Error decoding role from token:', error);
      return null;
    }
  }

}
