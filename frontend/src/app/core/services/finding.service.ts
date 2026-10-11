import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FeedbackKind, Finding, Page } from '../models';

@Injectable({ providedIn: 'root' })
export class FindingService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  list(options: {
    reviewId?: string;
    category?: string;
    severity?: string;
    page?: number;
    size?: number;
  }): Observable<Page<Finding>> {
    let params = new HttpParams()
      .set('page', String(options.page ?? 0))
      .set('size', String(options.size ?? 25));
    if (options.reviewId) {
      params = params.set('reviewId', options.reviewId);
    }
    if (options.category) {
      params = params.set('category', options.category);
    }
    if (options.severity) {
      params = params.set('severity', options.severity);
    }
    return this.http.get<Page<Finding>>(`${this.api}/api/findings`, { params });
  }

  feedback(id: string, action: FeedbackKind): Observable<Finding> {
    return this.http.post<Finding>(`${this.api}/api/findings/${id}/feedback`, { action });
  }
}
