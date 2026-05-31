import { Observable, finalize, shareReplay } from 'rxjs';

/** In-flight + result cache for idempotent GET-style observables. */
export class HttpRequestCache<T> {
  private cache = new Map<string, Observable<T>>();

  get(key: string, factory: () => Observable<T>): Observable<T> {
    const existing = this.cache.get(key);
    if (existing) {
      return existing;
    }

    const request$ = factory().pipe(
      shareReplay({ bufferSize: 1, refCount: true }),
      finalize(() => {
        if (this.cache.get(key) === request$) {
          this.cache.delete(key);
        }
      })
    );

    this.cache.set(key, request$);
    return request$;
  }

  invalidate(key?: string): void {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
  }
}

/** Long-lived cache for rarely changing reference data (categories, brands). */
export class HttpSharedCache<T> {
  private store = new Map<string, Observable<T>>();

  get(key: string, factory: () => Observable<T>): Observable<T> {
    let cached = this.store.get(key);
    if (!cached) {
      cached = factory().pipe(shareReplay({ bufferSize: 1, refCount: false }));
      this.store.set(key, cached);
    }
    return cached;
  }

  invalidate(key?: string): void {
    if (key) {
      this.store.delete(key);
    } else {
      this.store.clear();
    }
  }
}
