import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Repository } from '../models';

@Injectable({ providedIn: 'root' })
export class RepositoryService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  list(): Observable<Repository[]> {
    return this.http.get<Repository[]>(`${this.api}/api/repositories`).pipe(
      map((repos) =>
        repos.map((r) => ({
          ...r,
          webhookStatus: r.connected ? 'active' : 'pending',
        }))
      )
    );
  }

  get(id: string): Observable<Repository | undefined> {
    return this.http.get<Repository>(`${this.api}/api/repositories/${id}`).pipe(
      map((r) => ({ ...r, webhookStatus: r.connected ? 'active' : 'pending' })),
      catchError(() => this.list().pipe(map((repos) => repos.find((repo) => repo.id === id))))
    );
  }

  connect(payload: {
    fullName: string;
    htmlUrl?: string;
    githubRepoId?: number;
    teamId?: string;
    accessToken?: string;
  }): Observable<{ repository: Repository; webhookSecret: string; webhookUrl: string }> {
    return this.http.post<{ repository: Repository; webhookSecret: string; webhookUrl: string }>(
      `${this.api}/api/repositories`,
      payload
    );
  }

  update(
    id: string,
    payload: Partial<{
      passThreshold: number;
      blockThreshold: number;
      confidenceThreshold: number;
      aiReviewEnabled: boolean;
      staticAnalysisEnabled: boolean;
      excludedPaths: string[];
      analysisConfig: Record<string, unknown>;
      commentSeverityThreshold: string;
      accessToken: string;
    }>
  ): Observable<Repository> {
    return this.http.put<Repository>(`${this.api}/api/repositories/${id}`, payload);
  }

  disconnect(id: string): Observable<void> {
    return this.http.delete<void>(`${this.api}/api/repositories/${id}`);
  }

  getAnalysisConfig(id: string): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${this.api}/api/repositories/${id}/analysis-config`);
  }

  updateAnalysisConfig(
    id: string,
    payload: { excludedPaths?: string[]; analysisConfig?: Record<string, unknown> }
  ): Observable<Record<string, unknown>> {
    return this.http.put<Record<string, unknown>>(
      `${this.api}/api/repositories/${id}/analysis-config`,
      payload
    );
  }

  oauthAuthorizeUrl(provider: 'github' | 'gitlab', repo: string): string {
    return `${this.api}/api/auth/oauth/${provider}/authorize?repo=${encodeURIComponent(repo)}`;
  }
}
