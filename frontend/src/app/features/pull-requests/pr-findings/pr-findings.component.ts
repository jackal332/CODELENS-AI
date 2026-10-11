import { AsyncPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { ToastrService } from 'ngx-toastr';
import { MarkdownComponent } from 'ngx-markdown';
import { ReviewService } from '../../../core/services/review.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { SeverityBadgeComponent } from '../../../shared/components/severity-badge/severity-badge.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { PaginatedTableComponent } from '../../../shared/components/paginated-table/paginated-table.component';
import { PrReviewActions } from '../store/pr-review.actions';
import { prReviewFeature } from '../store/pr-review.reducer';
import { FeedbackKind, Finding } from '../../../core/models';
import { map } from 'rxjs';

@Component({
  selector: 'app-pr-findings',
  standalone: true,
  imports: [
    AsyncPipe,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTableModule,
    MarkdownComponent,
    SeverityBadgeComponent,
    SkeletonLoaderComponent,
    EmptyStateComponent,
    PaginatedTableComponent,
  ],
  templateUrl: './pr-findings.component.html',
  styleUrl: './pr-findings.component.scss',
})
export class PrFindingsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(Store);
  private readonly reviews = inject(ReviewService);
  private readonly dialog = inject(MatDialog);
  private readonly toastr = inject(ToastrService);

  prId = '';
  pageIndex = 0;
  pageSize = 25;
  columns = ['select', 'severity', 'category', 'filePath', 'message', 'actions'];
  selected = new Set<string>();
  categories = ['SECURITY', 'BUG_RISK', 'PERFORMANCE', 'STYLE', 'MAINTAINABILITY'];

  readonly loading$ = this.store.select(prReviewFeature.selectLoading);
  readonly bulkKey$ = this.store.select(prReviewFeature.selectBulkProcessedKey);
  readonly findings$ = this.store.select(prReviewFeature.selectReview).pipe(
    map((review) => {
      const category = this.store.selectSignal(prReviewFeature.selectCategoryFilter)();
      const severity = this.store.selectSignal(prReviewFeature.selectSeverityFilter)();
      let items = (review?.findings || []).filter((f) => f.status === 'OPEN' || f.status === 'ACCEPTED');
      if (category) items = items.filter((f) => f.category === category);
      if (severity) items = items.filter((f) => f.severity === severity);
      return items;
    })
  );

  private allFiltered: Finding[] = [];

  ngOnInit(): void {
    this.prId = this.route.snapshot.paramMap.get('id')!;
    this.reviews.getPrReviews(this.prId).subscribe((list) => {
      if (list[0]) {
        this.store.dispatch(PrReviewActions.loadReview({ reviewId: list[0].id }));
      }
    });
    this.findings$.subscribe((items) => (this.allFiltered = items));
  }

  setCategory(category: string | null): void {
    this.store.dispatch(PrReviewActions.setFilterCategory({ category }));
  }

  setSeverity(severity: string | null): void {
    this.store.dispatch(PrReviewActions.setFilterSeverity({ severity }));
  }

  toggle(id: string, checked: boolean): void {
    if (checked) this.selected.add(id);
    else this.selected.delete(id);
  }

  act(finding: Finding, action: FeedbackKind): void {
    this.store.dispatch(PrReviewActions.feedbackFinding({ findingId: finding.id, action }));
  }

  pageRows(items: Finding[]): Finding[] {
    const start = this.pageIndex * this.pageSize;
    return items.slice(start, start + this.pageSize);
  }

  onPage(e: { pageIndex: number; pageSize: number }): void {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
  }

  bulk(action: FeedbackKind, category?: string): void {
    let targets = [...this.selected];
    if (category) {
      targets = this.allFiltered.filter((f) => f.category === category).map((f) => f.id);
    }
    if (!targets.length) return;

    const key = targets.sort().join(',') + ':' + action;
    const currentKey = this.store.selectSignal(prReviewFeature.selectBulkProcessedKey)();
    if (currentKey === key) {
      this.toastr.warning('This bulk action was already applied. Refresh to retry.');
      return;
    }

    const label =
      action === 'DISMISS'
        ? `Dismiss ${targets.length}${category ? ' ' + category : ''} findings?`
        : `Accept ${targets.length}${category ? ' ' + category : ''} findings?`;

    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Confirm bulk action',
        message: label,
        confirmLabel: 'Apply',
        danger: action === 'DISMISS',
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.store.dispatch(
        PrReviewActions.bulkFeedback({ findingIds: targets, action, category })
      );
      const toast = this.toastr.info('Bulk action applied', '', {
        disableTimeOut: false,
        timeOut: 8000,
      });
      // Undo affordance
      const sub = toast.onTap.subscribe(() => {
        this.store.dispatch(PrReviewActions.undoBulkFeedback());
        sub.unsubscribe();
      });
      this.toastr.show('Click this toast to Undo', 'Undo available', { timeOut: 8000 });
      this.selected.clear();
    });
  }

  falsePositive(finding: Finding): void {
    const comment = prompt('Optional comment for the AI feedback loop:') || '';
    this.store.dispatch(
      PrReviewActions.feedbackFinding({ findingId: finding.id, action: 'FALSE_POSITIVE' })
    );
    if (comment) {
      this.toastr.success('Marked false positive with feedback note');
    }
  }
}
