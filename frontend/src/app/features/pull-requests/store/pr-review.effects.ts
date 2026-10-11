import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { ReviewService } from '../../../core/services/review.service';
import { FindingService } from '../../../core/services/finding.service';
import { PrReviewActions } from './pr-review.actions';

@Injectable()
export class PrReviewEffects {
  private readonly actions$ = inject(Actions);
  private readonly reviews = inject(ReviewService);
  private readonly findings = inject(FindingService);
  private readonly toastr = inject(ToastrService);

  loadReview$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PrReviewActions.loadReview, PrReviewActions.pollReview),
      switchMap(({ reviewId }) =>
        this.reviews.getReview(reviewId).pipe(
          map((review) => PrReviewActions.loadReviewSuccess({ review })),
          catchError((err) =>
            of(
              PrReviewActions.loadReviewFailure({
                error: err?.message || 'Failed to load review',
              })
            )
          )
        )
      )
    )
  );

  feedback$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PrReviewActions.feedbackFinding),
      switchMap(({ findingId, action }) =>
        this.findings.feedback(findingId, action).pipe(
          map((finding) => PrReviewActions.feedbackFindingSuccess({ finding })),
          catchError(() => of(PrReviewActions.loadReviewFailure({ error: 'Feedback failed' })))
        )
      )
    )
  );

  bulkFeedback$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PrReviewActions.bulkFeedback),
      switchMap(({ findingIds, action }) =>
        forkJoin(findingIds.map((id) => this.findings.feedback(id, action))).pipe(
          map((findings) => {
            this.toastr.success(
              `${action} applied to ${findings.length} findings`,
              'Bulk action',
              { timeOut: 8000 }
            );
            return PrReviewActions.bulkFeedbackSuccess({ findings, action });
          }),
          catchError(() => of(PrReviewActions.loadReviewFailure({ error: 'Bulk action failed' })))
        )
      )
    )
  );

  rerun$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PrReviewActions.rerunReview),
      switchMap(({ reviewId }) =>
        this.reviews.rerun(reviewId).pipe(
          map((review) => PrReviewActions.rerunReviewSuccess({ review })),
          catchError(() => of(PrReviewActions.loadReviewFailure({ error: 'Re-run failed' })))
        )
      )
    )
  );
}

export const prReviewEffects = [PrReviewEffects];
