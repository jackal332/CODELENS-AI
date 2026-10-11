import { createFeature, createReducer, on } from '@ngrx/store';
import { Finding, Review } from '../../../core/models';
import { PrReviewActions } from './pr-review.actions';

export interface PrReviewState {
  review: Review | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  categoryFilter: string | null;
  severityFilter: string | null;
  lastBulk: { findings: Finding[]; action: string } | null;
  bulkProcessedKey: string | null;
}

const initialState: PrReviewState = {
  review: null,
  loading: false,
  refreshing: false,
  error: null,
  categoryFilter: null,
  severityFilter: null,
  lastBulk: null,
  bulkProcessedKey: null,
};

export const prReviewFeature = createFeature({
  name: 'prReview',
  reducer: createReducer(
    initialState,
    on(PrReviewActions.loadReview, (state) => ({
      ...state,
      loading: !state.review,
      refreshing: !!state.review,
      error: null,
    })),
    on(PrReviewActions.pollReview, (state) => ({ ...state, refreshing: true })),
    on(PrReviewActions.loadReviewSuccess, (state, { review }) => ({
      ...state,
      review,
      loading: false,
      refreshing: false,
    })),
    on(PrReviewActions.loadReviewFailure, (state, { error }) => ({
      ...state,
      loading: false,
      refreshing: false,
      error,
    })),
    on(PrReviewActions.setFilterCategory, (state, { category }) => ({
      ...state,
      categoryFilter: category,
    })),
    on(PrReviewActions.setFilterSeverity, (state, { severity }) => ({
      ...state,
      severityFilter: severity,
    })),
    on(PrReviewActions.feedbackFindingSuccess, (state, { finding }) => ({
      ...state,
      review: state.review
        ? {
            ...state.review,
            findings: state.review.findings.map((f) => (f.id === finding.id ? finding : f)),
          }
        : null,
    })),
    on(PrReviewActions.bulkFeedbackSuccess, (state, { findings, action }) => {
      const map = new Map(findings.map((f) => [f.id, f]));
      const key = findings
        .map((f) => f.id)
        .sort()
        .join(',') + ':' + action;
      return {
        ...state,
        review: state.review
          ? {
              ...state.review,
              findings: state.review.findings.map((f) => map.get(f.id) || f),
            }
          : null,
        lastBulk: { findings, action },
        bulkProcessedKey: key,
      };
    }),
    on(PrReviewActions.undoBulkFeedback, (state) => {
      if (!state.lastBulk || !state.review) return state;
      // Optimistic undo restores prior OPEN status locally until refresh.
      const ids = new Set(state.lastBulk.findings.map((f) => f.id));
      return {
        ...state,
        review: {
          ...state.review,
          findings: state.review.findings.map((f) =>
            ids.has(f.id) ? { ...f, status: 'OPEN' } : f
          ),
        },
        lastBulk: null,
        bulkProcessedKey: null,
      };
    }),
    on(PrReviewActions.clearBulkGuard, (state) => ({
      ...state,
      bulkProcessedKey: null,
    })),
    on(PrReviewActions.rerunReviewSuccess, (state, { review }) => ({
      ...state,
      review,
      loading: false,
    }))
  ),
});
