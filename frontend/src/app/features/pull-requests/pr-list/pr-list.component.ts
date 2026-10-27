import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ReviewService } from '../../../core/services/review.service';
import { PaginatedTableComponent } from '../../../shared/components/paginated-table/paginated-table.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { GateBadgeComponent } from '../../../shared/components/gate-badge/gate-badge.component';
import { PullRequest } from '../../../core/models';
import { combineLatest, startWith } from 'rxjs';

@Component({
  selector: 'app-pr-list',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatTableModule, MatProgressSpinnerModule, PaginatedTableComponent, SkeletonLoaderComponent,
    EmptyStateComponent, GateBadgeComponent,
  ],
  templateUrl: './pr-list.component.html',
  styleUrl: './pr-list.component.scss',
})
export class PrListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly reviews = inject(ReviewService);

  loading = true;
  refreshing = false;
  repositoryId = '';
  all: PullRequest[] = [];
  pageRows: PullRequest[] = [];
  pageIndex = 0;
  pageSize = 25;
  columns = ['title', 'authorLogin', 'state', 'qualityScore', 'gateResult'];

  search = new FormControl('', { nonNullable: true });
  status = new FormControl('all', { nonNullable: true });
  sort = new FormControl('newest', { nonNullable: true });

  ngOnInit(): void {
    this.repositoryId = this.route.snapshot.paramMap.get('id')!;
    this.load();
    combineLatest([
      this.search.valueChanges.pipe(startWith('')),
      this.status.valueChanges.pipe(startWith('all')),
      this.sort.valueChanges.pipe(startWith('newest')),
    ]).subscribe(() => this.apply());
  }

  load(): void {
    this.loading = !this.all.length;
    this.refreshing = !!this.all.length;
    this.reviews.listPullRequests(this.repositoryId).subscribe({
      next: (prs) => {
        this.all = prs;
        this.loading = false;
        this.refreshing = false;
        this.apply();
      },
      error: () => {
        this.loading = false;
        this.refreshing = false;
      },
    });
  }

  apply(): void {
    let rows = [...this.all];
    const q = this.search.value.toLowerCase();
    if (q) {
      rows = rows.filter(
        (p) => p.title.toLowerCase().includes(q) || String(p.number).includes(q)
      );
    }
    if (this.status.value !== 'all') {
      rows = rows.filter((p) => String(p.state).toLowerCase() === this.status.value);
    }
    switch (this.sort.value) {
      case 'oldest':
        rows.reverse();
        break;
      case 'highest-risk':
        rows.sort((a, b) => (a.qualityScore ?? 999) - (b.qualityScore ?? 999));
        break;
      case 'lowest-score':
        rows.sort((a, b) => (a.qualityScore ?? 999) - (b.qualityScore ?? 999));
        break;
      default:
        break;
    }
    this.filtered = rows;
    this.slicePage();
  }

  filtered: PullRequest[] = [];

  slicePage(): void {
    const start = this.pageIndex * this.pageSize;
    this.pageRows = this.filtered.slice(start, start + this.pageSize);
  }

  onPage(e: { pageIndex: number; pageSize: number }): void {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
    this.slicePage();
  }
}
