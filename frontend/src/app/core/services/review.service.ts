import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {
  Observable,
  timer,
  switchMap,
  takeWhile,
  tap,
  BehaviorSubject,
  map,
  startWith,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { PullRequest, Review } from '../models';

const TERMINAL = new Set(['COMPLETED', 'FAILED']);

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiBaseUrl;

  listPullRequests(repositoryId: string): Observable<PullRequest[]> {
    const params = new HttpParams().set('repositoryId', repositoryId);
    return this.http.get<PullRequest[]>(`${this.api}/api/pull-requests`, { params });
  }

  getReview(id: string): Observable<Review> {
    return this.http.get<Review>(`${this.api}/api/reviews/${id}`);
  }

  getPrReviews(prId: string): Observable<Review[]> {
    return this.http.get<Review[]>(`${this.api}/api/pull-requests/${prId}/reviews`);
  }

  rerun(reviewId: string): Observable<Review> {
    return this.http.post<Review>(`${this.api}/api/reviews/${reviewId}/rerun`, {});
  }

  /**
   * Poll review status every 5s while non-terminal; back off to 15s after 2 minutes.
   */
  pollReview(id: string): Observable<Review> {
    const started = Date.now();
    const tick$ = new BehaviorSubject<number>(0);

    return tick$.pipe(
      switchMap((i) => {
        const elapsed = Date.now() - started;
        const interval = elapsed > 120_000 ? 15_000 : 5_000;
        return timer(i === 0 ? 0 : interval).pipe(
          switchMap(() => this.getReview(id)),
          tap((review) => {
            if (!TERMINAL.has(String(review.status).toUpperCase())) {
              tick$.next(i + 1);
            }
          })
        );
      }),
      takeWhile((review) => !TERMINAL.has(String(review.status).toUpperCase()), true)
    );
  }

  latestReviewForPr(prId: string): Observable<Review | null> {
    return this.getPrReviews(prId).pipe(map((list) => list[0] ?? null));
  }

  watchLatest(prId: string): Observable<Review | null> {
    return this.latestReviewForPr(prId).pipe(
      switchMap((review) => {
        if (!review || TERMINAL.has(String(review.status).toUpperCase())) {
          return [review];
        }
        return this.pollReview(review.id).pipe(startWith(review));
      })
    );
  }
}
