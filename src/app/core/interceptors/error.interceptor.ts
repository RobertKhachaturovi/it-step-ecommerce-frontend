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

const PUBLIC_AUTH_ROUTES = [
  '/login',
  '/register',
  '/verify-email',
  '/forgot-password',
  '/reset-password'
];

export const errorInterceptor: HttpInterceptorFn = (
  request: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const router = inject(Router);
  const tokenStorage = inject(TokenStorageService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && request.headers.has('Authorization')) {
        tokenStorage.clear();

        const isPublicAuthRoute = PUBLIC_AUTH_ROUTES.some((route) =>
          router.url.startsWith(route)
        );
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

function extractValidationMessages(errors: unknown): string | null {
  if (!errors) {
    return null;
  }

  if (Array.isArray(errors)) {
    const messages = errors.filter(
      (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0
    );
    return messages.length ? messages.join(' ') : null;
  }

  if (typeof errors === 'object') {
    const messages = Object.values(errors as Record<string, unknown>)
      .flatMap((entry) => (Array.isArray(entry) ? entry : [entry]))
      .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0);

    return messages.length ? messages.join(' ') : null;
  }

  return null;
}

function getErrorMessage(error: HttpErrorResponse): string {
  const body = error.error;

  if (typeof body === 'string' && body.trim()) {
    return body.trim();
  }

  if (body && typeof body === 'object') {
    const validationMessages = extractValidationMessages(body.errors);
    if (validationMessages) {
      return validationMessages;
    }

    if (typeof body.message === 'string' && body.message.trim()) {
      const genericValidation =
        body.message.trim() === 'One or more validation errors occurred.' ||
        body.message.trim() === 'Validation failed.';
      if (!genericValidation) {
        return body.message;
      }
    }

    if (typeof body.title === 'string' && body.title.trim()) {
      const genericValidation =
        body.title.trim() === 'One or more validation errors occurred.' ||
        body.title.trim() === 'Validation failed.';
      if (!genericValidation) {
        return body.title;
      }
    }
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
