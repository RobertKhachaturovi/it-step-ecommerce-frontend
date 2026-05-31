import {
  HttpRequest,
  HttpHandlerFn,
  HttpEvent,
  HttpInterceptorFn
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { TokenStorageService } from '../services/token-storage.service';

const PUBLIC_AUTH_PATH =
  /\/auth\/(login|register|verify-email|forgot-password|reset-password)(\/|$|\?)/i;

export const authInterceptor: HttpInterceptorFn = (
  request: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const apiBase = environment.apiUrl.replace(/\/$/, '');
  const isApiRequest = request.url.startsWith(apiBase);

  if (!isApiRequest || PUBLIC_AUTH_PATH.test(request.url)) {
    return next(request);
  }

  const tokenStorage = inject(TokenStorageService);
  const token = tokenStorage.getBearerToken();

  if (token) {
    request = request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(request);
};
