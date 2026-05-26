import { Injectable } from '@angular/core';
import { signal, computed } from '@angular/core';
import { getJwtExpiration } from '../utils/auth-response.util';

@Injectable({
  providedIn: 'root'
})
export class TokenStorageService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private readonly EXPIRATION_KEY = 'token_expiration';

  private _token = signal<string | null>(this.getTokenFromStorage());
  private _refreshToken = signal<string | null>(this.getRefreshTokenFromStorage());
  private _expiration = signal<string | null>(this.getExpirationFromStorage());

  token = computed(() => this._token());
  refreshToken = computed(() => this._refreshToken());
  expiration = computed(() => this._expiration());
  isAuthenticated = computed(() => !!this._token() && !this.isTokenExpired());

  constructor() {
    this.checkTokenExpiration();
  }

  private getTokenFromStorage(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  private getRefreshTokenFromStorage(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  private getExpirationFromStorage(): string | null {
    return localStorage.getItem(this.EXPIRATION_KEY);
  }

  saveToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    this._token.set(token);

    const expiration = getJwtExpiration(token);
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

  saveAuthData(token: string, refreshToken?: string | null, expiration?: string | null): void {
    this.saveToken(token);
    if (refreshToken) {
      this.saveRefreshToken(refreshToken);
    }
    if (expiration) {
      this.saveExpiration(expiration);
    }
  }

  getToken(): string | null {
    return this._token();
  }

  getRefreshToken(): string | null {
    return this._refreshToken();
  }

  clear(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.EXPIRATION_KEY);
    this._token.set(null);
    this._refreshToken.set(null);
    this._expiration.set(null);
  }

  isTokenExpired(): boolean {
    const expiration = this._expiration();
    if (!expiration) {
      return !this._token();
    }
    const expirationDate = new Date(expiration);
    if (Number.isNaN(expirationDate.getTime())) {
      return true;
    }
    return expirationDate <= new Date();
  }

  private checkTokenExpiration(): void {
    setInterval(() => {
      if (this.isTokenExpired()) {
        this.clear();
      }
    }, 60000); // Check every minute
  }
}
