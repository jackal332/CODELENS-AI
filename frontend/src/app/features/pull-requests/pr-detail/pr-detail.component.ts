import { AsyncPipe, DatePipe, SlicePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ReviewService } from '../../../core/services/review.service';
import { AuthService } from '../../../core/services/auth.service';
import { ScoreDisplayComponent } from '../../../shared/components/score-display/score-display.component';
import { GateBadgeComponent } from '../../../shared/components/gate-badge/gate-badge.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { SeverityBadgeComponent } from '../../../shared/components/severity-badge/severity-badge.component';
import { PrReviewActions } from '../store/pr-review.actions';
import { prReviewFeature } from '../store/pr-review.reducer';
import { Review } from '../../../core/models';

@Component({
  selector: 'app-pr-detail',
  standalone: true,
  imports: [
    RouterLink,
    AsyncPipe,
    DatePipe,
    SlicePipe,
    MatButtonModule,
    MatProgressSpinnerModule,
    ScoreDisplayComponent,
    GateBadgeComponent,
    SkeletonLoaderComponent,
    SeverityBadgeComponent,
  ],
  templateUrl: './pr-detail.component.html',
  styleUrl: './pr-detail.component.scss',
})
export class PrDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly reviews = inject(ReviewService);
  private readonly store = inject(Store);
  readonly auth = inject(AuthService);

  prId = '';
  history: Review[] = [];
  loading = true;
  private pollSub?: Subscription;
  private started = Date.now();
  private lastPoll = 0;

  readonly review$ = this.store.select(prReviewFeature.selectReview);
  readonly refreshing$ = this.store.select(prReviewFeature.selectRefreshing);

  ngOnInit(): void {
    this.prId = this.route.snapshot.paramMap.get('id')!;
    this.reviews.getPrReviews(this.prId).subscribe({
      next: (list) => {
        this.history = list;
        this.loading = false;
        const latest = list[0];
        if (latest) {
          this.store.dispatch(PrReviewActions.loadReview({ reviewId: latest.id }));
          this.startPolling(latest.id, latest.status);
        }
      },
      error: () => (this.loading = false),
    });
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
  }

  rerun(reviewId: string): void {
    this.store.dispatch(PrReviewActions.rerunReview({ reviewId }));
    this.started = Date.now();
    this.startPolling(reviewId, 'QUEUED');
  }

  severityBreakdown(review: Review): { severity: string; count: number; points: number }[] {
    const weights: Record<string, number> = {
      CRITICAL: 25,
      HIGH: 15,
      MEDIUM: 8,
      LOW: 3,
      INFO: 0,
    };
    const map = new Map<string, number>();
    for (const f of review.findings || []) {
      if (f.excludedFromScore) continue;
      map.set(f.severity, (map.get(f.severity) || 0) + 1);
    }
    return [...map.entries()].map(([severity, count]) => ({
      severity,
      count,
      points: count * (weights[severity] || 0),
    }));
  }

  private startPolling(reviewId: string, status: string): void {
    this.pollSub?.unsubscribe();
    if (['COMPLETED', 'FAILED'].includes(String(status).toUpperCase())) return;

    const tick = () => {
      const elapsed = Date.now() - this.started;
      const interval = elapsed > 120_000 ? 15_000 : 5_000;
      if (Date.now() - this.lastPoll < interval && this.lastPoll !== 0) {
        return;
      }
      this.lastPoll = Date.now();
      this.store.dispatch(PrReviewActions.pollReview({ reviewId }));
      this.reviews.getReview(reviewId).subscribe((review) => {
        this.store.dispatch(PrReviewActions.loadReviewSuccess({ review }));
        if (['COMPLETED', 'FAILED'].includes(String(review.status).toUpperCase())) {
          clearInterval(handle);
        }
      });
    };

    tick();
    const handle = setInterval(tick, 1000);
    this.pollSub = new Subscription(() => clearInterval(handle));
  }
}
