import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../services/auth.service';
import { ConnectivityService } from '../services/connectivity.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toastr = inject(ToastrService);
  const auth = inject(AuthService);
  const connectivity = inject(ConnectivityService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 0 || error.status >= 500) {
        connectivity.reportServerFailure();
      } else {
        connectivity.reportServerSuccess();
      }

      if (error.status === 401 && !req.url.includes('/api/auth/login')) {
        auth.logout('session_expired');
      } else if (error.status === 403) {
        toastr.error('You do not have permission for that action.', 'Forbidden');
      } else if (error.status === 0) {
        // Offline / unreachable — banner handles messaging
      } else if (error.status !== 401) {
        const message =
          error.error?.message || error.error?.error || error.message || 'Request failed';
        if (!req.url.includes('/api/auth/refresh')) {
          toastr.error(message, 'Error');
        }
      }

      return throwError(() => error);
    })
  );
};
