import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  private readonly _loading = signal(false);
  private requestCount = 0;

  readonly loading = this._loading.asReadonly();

  show(): void {
    this.requestCount++;
    if (this.requestCount === 1) {
      this._loading.set(true);
    }
  }

  hide(): void {
    this.requestCount = Math.max(0, this.requestCount - 1);
    if (this.requestCount === 0) {
      this._loading.set(false);
    }
  }

  reset(): void {
    this.requestCount = 0;
    this._loading.set(false);
  }
}