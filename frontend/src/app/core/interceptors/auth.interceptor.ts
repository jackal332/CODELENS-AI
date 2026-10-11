import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.getAccessToken();

  if (environment.useHttpOnlyCookies) {
    return next(req.clone({ withCredentials: true }));
  }

  if (token && !req.url.includes('/api/auth/login') && !req.url.includes('/api/auth/refresh')) {
    return next(
      req.clone({
        setHeaders: { Authorization: `Bearer ${token}` },
      })
    );
  }
  return next(req);
};
