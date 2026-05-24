import { HttpInterceptorFn, HttpClient, HttpBackend } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { ApiResponse } from '../models/api.model';
import { AuthResponse } from '../models/user.model';
import { environment } from '../../../../environments/environment';

const REFRESH_URL = `${environment.apiUrl}/api/auth/refresh`;

function logout(router: Router) {
  localStorage.clear();
  router.navigate(['/login']);
}

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const router  = inject(Router);
  const backend = inject(HttpBackend);   // bypasses interceptors → no circular dependency
  const token   = localStorage.getItem('access_token');

  if (token && req.url.startsWith(environment.apiUrl)) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req).pipe(
    catchError(err => {
      // Only attempt refresh for 401s that are NOT already an auth endpoint
      if (err.status === 401 && !req.url.includes('/api/auth/')) {
        const refreshToken = localStorage.getItem('refresh_token');

        if (refreshToken) {
          // Use HttpBackend (no interceptors) to avoid triggering this same logic
          const bareHttp = new HttpClient(backend);
          return bareHttp
            .post<ApiResponse<AuthResponse>>(REFRESH_URL, { refreshToken })
            .pipe(
              switchMap(r => {
                localStorage.setItem('access_token', r.data.accessToken);
                localStorage.setItem('refresh_token', r.data.refreshToken);
                // Retry the original request with the new token
                const retried = req.clone({
                  setHeaders: { Authorization: `Bearer ${r.data.accessToken}` }
                });
                return next(retried);
              }),
              catchError(() => {
                logout(router);
                return throwError(() => err);
              })
            );
        }
      }

      if (err.status === 401) {
        logout(router);
      }
      return throwError(() => err);
    })
  );
};
