import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuditEvent, Page } from '../models';

@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  query(options: {
    userId?: string;
    action?: string;
    from?: string;
    to?: string;
    page?: number;
    size?: number;
  }): Observable<Page<AuditEvent>> {
    let params = new HttpParams()
      .set('page', String(options.page ?? 0))
      .set('size', String(options.size ?? 25));
    if (options.userId) {
      params = params.set('userId', options.userId);
    }
    if (options.action) {
      params = params.set('action', options.action);
    }
    if (options.from) {
      params = params.set('from', options.from);
    }
    if (options.to) {
      params = params.set('to', options.to);
    }
    return this.http.get<Page<AuditEvent>>(`${this.api}/api/audit-log`, { params });
  }
}
