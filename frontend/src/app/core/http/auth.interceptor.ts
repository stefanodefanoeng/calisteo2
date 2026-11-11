import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Auth } from '../auth/auth';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  const isApi = request.url.startsWith('/api/');
  const isPublic = request.url === '/api/auth/login' || request.url === '/api/auth/register';
  const token = isApi && !isPublic ? auth.token() : null;
  const outgoing = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;
  return next(outgoing).pipe(
    catchError((error: unknown) => {
      if (token && error instanceof HttpErrorResponse && error.status === 401) auth.expire(token);
      return throwError(() => error);
    }),
  );
};
