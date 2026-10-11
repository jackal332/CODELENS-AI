import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap, catchError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FeatureFlags } from '../models';
import { RepositoryService } from './repository.service';

@Injectable({ providedIn: 'root' })
export class FeatureFlagService {
  private readonly http = inject(HttpClient);
  private readonly repos = inject(RepositoryService);
  private readonly api = environment.apiBaseUrl;

  readonly flags = signal<FeatureFlags>({
    csvExport: false,
    pdfExport: false,
    emailNotifications: false,
    websocketReviews: false,
  });

  readonly aiReviewEnabledForRepo = signal<boolean | null>(null);

  load(): Observable<FeatureFlags> {
    return this.http.get<FeatureFlags>(`${this.api}/api/config/feature-flags`).pipe(
      tap((flags) => this.flags.update((current) => ({ ...current, ...flags }))),
      catchError(() => of(this.flags()))
    );
  }

  refreshForRepository(repositoryId: string): void {
    this.repos.get(repositoryId).subscribe({
      next: (repo) => this.aiReviewEnabledForRepo.set(repo?.aiReviewEnabled ?? null),
      error: () => this.aiReviewEnabledForRepo.set(null),
    });
  }

  isEnabled(flag: string): boolean {
    return !!this.flags()[flag];
  }
}
