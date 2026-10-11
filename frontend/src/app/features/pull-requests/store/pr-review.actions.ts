import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { FeedbackKind, Finding, Review } from '../../../core/models';

export const PrReviewActions = createActionGroup({
  source: 'PR Review',
  events: {
    'Load Review': props<{ reviewId: string }>(),
    'Load Review Success': props<{ review: Review }>(),
    'Load Review Failure': props<{ error: string }>(),
    'Poll Review': props<{ reviewId: string }>(),
    'Set Filter Category': props<{ category: string | null }>(),
    'Set Filter Severity': props<{ severity: string | null }>(),
    'Feedback Finding': props<{ findingId: string; action: FeedbackKind }>(),
    'Feedback Finding Success': props<{ finding: Finding }>(),
    'Bulk Feedback': props<{ findingIds: string[]; action: FeedbackKind; category?: string }>(),
    'Bulk Feedback Success': props<{ findings: Finding[]; action: FeedbackKind }>(),
    'Undo Bulk Feedback': emptyProps(),
    'Clear Bulk Guard': emptyProps(),
    'Rerun Review': props<{ reviewId: string }>(),
    'Rerun Review Success': props<{ review: Review }>(),
  },
});
