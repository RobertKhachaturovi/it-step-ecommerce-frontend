import {
  HttpRequest,
  HttpHandlerFn,
  HttpEvent,
  HttpInterceptorFn,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { TokenStorageService } from '../services/token-storage.service';

const PUBLIC_AUTH_ROUTES = ['/login', '/register', '/verify-email', '/forgot-password', '/reset-password'];

export const errorInterceptor: HttpInterceptorFn = (request: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> => {
  const router = inject(Router);
  const tokenStorage = inject(TokenStorageService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        tokenStorage.clear();

        const isPublicAuthRoute = PUBLIC_AUTH_ROUTES.some((route) => router.url.startsWith(route));
        if (!isPublicAuthRoute) {
          router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        }
      }
      
      const errorMessage = getErrorMessage(error);
      console.error('API Error:', errorMessage);
      
      return throwError(() => errorMessage);
    })
  );
};

function getErrorMessage(error: HttpErrorResponse): string {
  if (error.error?.message) {
    return error.error.message;
  }
  
  if (error.error?.errors && Array.isArray(error.error.errors)) {
    return error.error.errors.join(', ');
  }
  
  switch (error.status) {
    case 400:
      return 'Bad Request. Please check your input.';
    case 401:
      return 'Unauthorized. Please login again.';
    case 403:
      return 'Access denied.';
    case 404:
      return 'Resource not found.';
    case 500:
      return 'Server error. Please try again later.';
    default:
      return 'An unexpected error occurred.';
  }
}
