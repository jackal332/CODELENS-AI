import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import * as Diff2Html from 'diff2html';
import { FeatureFlagService } from '../../../core/services/feature-flag.service';
import { ReviewService } from '../../../core/services/review.service';
import { SeverityBadgeComponent } from '../../../shared/components/severity-badge/severity-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { prReviewFeature } from '../store/pr-review.reducer';
import { PrReviewActions } from '../store/pr-review.actions';
import { Finding, Review } from '../../../core/models';
import { AsyncPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-pr-diff',
  standalone: true,
  imports: [
    RouterLink,
    AsyncPipe,
    FormsModule,
    MatButtonToggleModule,
    MatButtonModule,
    MatCheckboxModule,
    SeverityBadgeComponent,
    EmptyStateComponent,
  ],
  templateUrl: './pr-diff.component.html',
  styleUrl: './pr-diff.component.scss',
})
export class PrDiffComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(Store);
  private readonly reviews = inject(ReviewService);
  private readonly sanitizer = inject(DomSanitizer);
  readonly flags = inject(FeatureFlagService);

  prId = '';
  viewMode: 'line-by-line' | 'side-by-side' = 'line-by-line';
  collapseContext = true;
  selectedFile = '';
  html: SafeHtml = '';
  files: string[] = [];
  findings: Finding[] = [];

  readonly review$ = this.store.select(prReviewFeature.selectReview);

  ngOnInit(): void {
    this.prId = this.route.snapshot.paramMap.get('id')!;
    this.reviews.getPrReviews(this.prId).subscribe((list) => {
      const latest = list[0];
      if (latest) {
        this.store.dispatch(PrReviewActions.loadReview({ reviewId: latest.id }));
        this.applyReview(latest);
      }
    });
    this.review$.subscribe((review) => {
      if (review) this.applyReview(review);
    });
  }

  setMode(mode: 'line-by-line' | 'side-by-side'): void {
    this.viewMode = mode;
    this.render();
  }

  selectFile(file: string): void {
    this.selectedFile = file;
  }

  findingsForFile(file: string): Finding[] {
    return this.findings.filter((f) => f.filePath === file);
  }

  private applyReview(review: Review): void {
    this.findings = review.findings || [];
    this.files = [...new Set(this.findings.map((f) => f.filePath))];
    if (!this.selectedFile && this.files.length) {
      this.selectedFile = this.files[0];
    }
    this.render();
  }

  private render(): void {
    // MVP sample unified diff; real payload arrives from review coverage notes / backend later.
    const sample = [
      'diff --git a/src/App.ts b/src/App.ts',
      'index 111..222 100644',
      '--- a/src/App.ts',
      '+++ b/src/App.ts',
      '@@ -1,6 +1,9 @@',
      ' export function boot() {',
      '-  console.log("start");',
      '+  const token = process.env.SECRET;',
      '+  fetch("/api", { headers: { Authorization: token } });',
      '+  console.log("start");',
      ' }',
    ].join('\n');

    const rendered = Diff2Html.html(sample, {
      drawFileList: false,
      matching: 'lines',
      outputFormat: this.viewMode,
      renderNothingWhenEmpty: false,
    });
    this.html = this.sanitizer.bypassSecurityTrustHtml(rendered);
  }
}
