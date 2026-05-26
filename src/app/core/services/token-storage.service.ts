import { Injectable } from '@angular/core';
import { signal, computed } from '@angular/core';
import { getJwtExpiration, isJwtFormat } from '../utils/auth-response.util';

@Injectable({
  providedIn: 'root'
})
export class TokenStorageService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private readonly EXPIRATION_KEY = 'token_expiration';

  private _token = signal<string | null>(null);
  private _refreshToken = signal<string | null>(null);
  private _expiration = signal<string | null>(null);
  private _initialized = false;

  token = computed(() => this._token());
  refreshToken = computed(() => this._refreshToken());
  expiration = computed(() => this._expiration());
  isAuthenticated = computed(() => this.hasValidSession());

  constructor() {
    this.restoreSession();
    this.checkTokenExpiration();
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
    if (!isJwtFormat(token)) {
      return;
    }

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
    return this.hasValidSession() ? this._token() : null;
  }

  getRefreshToken(): string | null {
    return this._refreshToken();
  }

  clear(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.REFRESH_TOKEN_KEY);
      localStorage.removeItem(this.EXPIRATION_KEY);
    }

    this._token.set(null);
    this._refreshToken.set(null);
    this._expiration.set(null);
  }

  isTokenExpired(): boolean {
    const token = this._token();
    if (!isJwtFormat(token)) {
      return true;
    }

    const expiration = this.getEffectiveExpiration(token!);
    if (!expiration) {
      return false;
    }

    const expirationDate = new Date(expiration);
    if (Number.isNaN(expirationDate.getTime())) {
      return true;
    }

    return expirationDate <= new Date();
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

  private checkTokenExpiration(): void {
    setInterval(() => {
      if (this._token() && this.isTokenExpired()) {
        this.clear();
      }
    }, 60000);
  }
}
