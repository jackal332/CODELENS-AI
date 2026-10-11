import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DashboardStats, IssueFrequencyPoint, QualityTrendPoint } from '../models';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  dashboard(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.api}/api/analytics/dashboard`);
  }

  qualityTrend(repositoryId?: string): Observable<QualityTrendPoint[]> {
    let params = new HttpParams();
    if (repositoryId) {
      params = params.set('repositoryId', repositoryId);
    }
    return this.http.get<QualityTrendPoint[]>(`${this.api}/api/analytics/quality-trend`, {
      params,
    });
  }

  issueFrequency(): Observable<IssueFrequencyPoint[]> {
    return this.http.get<IssueFrequencyPoint[]>(`${this.api}/api/analytics/issue-frequency`);
  }
}
